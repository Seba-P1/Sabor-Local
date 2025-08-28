
"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { collectionGroup, query, where, getDocs, limit, orderBy, onSnapshot, documentId } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller } from "@/types";

// Tipos para el contexto
type ProductContextType = {
  products: Product[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: string | null;
};

// Se exporta el contexto para que otros componentes puedan usarlo.
export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};

// Componente Proveedor
export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInitialProducts = useCallback(async () => {
    console.log("[ProductProvider] Iniciando carga de productos...");
    setLoadingInitial(true);
    setError(null);

    const productsQuery = query(
      collectionGroup(db, 'products'),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(productsQuery, async (snapshot) => {
      console.log(`[ProductProvider] Firestore devolvió ${snapshot.size} productos activos.`);
      if (snapshot.empty) {
        setProducts([]);
        setSellersWithProducts([]);
        setLoadingInitial(false);
        return;
      }

      const productsData: Product[] = [];
      const sellerIds = new Set<string>();

      snapshot.docs.forEach(doc => {
        const sellerId = doc.ref.parent.parent?.id;
        if (sellerId) {
          productsData.push({ id: doc.id, ...doc.data() } as Product);
          sellerIds.add(sellerId);
        }
      });
      
      console.log(`[ProductProvider] Se encontraron ${sellerIds.size} vendedores únicos.`);

      const sellersMap = new Map<string, Seller>();
      if (sellerIds.size > 0) {
        // Firestore 'in' queries are limited to 30 items per query
        const sellerIdChunks = Array.from(sellerIds).reduce((acc, item, i) => {
            const chunkIndex = Math.floor(i / 30);
            if (!acc[chunkIndex]) {
                acc[chunkIndex] = [];
            }
            acc[chunkIndex].push(item);
            return acc;
        }, [] as string[][]);

        const sellerPromises = sellerIdChunks.map(chunk => 
            getDocs(query(collection(db, "sellers"), where(documentId(), "in", chunk)))
        );
        
        const sellerSnapshots = await Promise.all(sellerPromises);

        sellerSnapshots.forEach(snap => {
            snap.forEach(sellerDoc => {
                if (sellerDoc.exists()) {
                    sellersMap.set(sellerDoc.id, { id: sellerDoc.id, ...sellerDoc.data() } as Seller);
                }
            });
        });
      }
      console.log(`[ProductProvider] Se cargaron ${sellersMap.size} perfiles de vendedores.`);

      const enrichedProducts = productsData.map(product => {
        const sellerId = product.seller?.id || product.ref?.parent?.parent?.id;
        return {
          ...product,
          seller: sellersMap.get(sellerId!) || product.seller,
        };
      }).filter(p => p.seller); // Ensure product has a valid seller

      setProducts(enrichedProducts);
      setSellersWithProducts(Array.from(sellersMap.values()));
      setLoadingInitial(false);

    }, (err) => {
      console.error("[ProductProvider] Error en onSnapshot:", err);
      setError(`Error al cargar datos (${err.code}): ${err.message}.`);
      setLoadingInitial(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    fetchInitialProducts();
  }, [fetchInitialProducts]);

  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    error,
  }), [products, sellersWithProducts, loadingInitial, error]);

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}
