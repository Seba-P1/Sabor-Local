
"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { collectionGroup, query, where, getDocs, limit, orderBy, Query, DocumentData, getDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller } from "@/types";

// Tipos para el contexto
type ProductContextType = {
  products: Product[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: string | null;
  fetchProducts: () => Promise<void>;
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

  const fetchProducts = useCallback(async () => {
    console.log("[ProductProvider] Iniciando carga de productos...");
    setLoadingInitial(true);
    setError(null);

    try {
      // 1. Construir la consulta principal a la colección de grupo 'products'.
      const productsQuery = query(
        collectionGroup(db, 'products'),
        where('isActive', '==', true),
        orderBy('createdAt', 'desc'),
        limit(50)
      );

      // 2. Ejecutar la consulta para obtener los productos.
      const snapshot = await getDocs(productsQuery);
      console.log(`[ProductProvider] Firestore devolvió ${snapshot.size} productos activos.`);

      if (snapshot.empty) {
        setProducts([]);
        setSellersWithProducts([]);
        setLoadingInitial(false);
        return;
      }

      // 3. Mapear productos y extraer los IDs de los vendedores.
      const productsData: Product[] = [];
      const sellerIds = new Set<string>();

      snapshot.docs.forEach(doc => {
        const data = doc.data();
        // La referencia al documento padre del vendedor es `doc.ref.parent.parent`
        const sellerId = doc.ref.parent.parent?.id;

        if (sellerId) {
          productsData.push({ id: doc.id, ...data } as Product);
          sellerIds.add(sellerId);
        } else {
            console.warn(`[ProductProvider] Producto ${doc.id} no tiene un vendedor asociado. Omitido.`);
        }
      });
      
      console.log(`[ProductProvider] Se encontraron ${sellerIds.size} vendedores únicos.`);

      // 4. Obtener los datos de los vendedores en paralelo.
      const sellersMap = new Map<string, Seller>();
      if (sellerIds.size > 0) {
        const sellerDocsPromises = Array.from(sellerIds).map(id => getDoc(doc(db, "sellers", id)));
        const sellerDocs = await Promise.all(sellerDocsPromises);
        
        sellerDocs.forEach(sellerDoc => {
          if (sellerDoc.exists()) {
            sellersMap.set(sellerDoc.id, { id: sellerDoc.id, ...sellerDoc.data() } as Seller);
          }
        });
      }
      console.log(`[ProductProvider] Se cargaron ${sellersMap.size} perfiles de vendedores.`);

      // 5. Enriquecer cada producto con la información completa de su vendedor.
      const enrichedProducts = productsData.map(product => {
        const sellerId = product.seller?.id || product.ref?.parent?.parent?.id; // Fallback
        return {
          ...product,
          seller: sellersMap.get(sellerId!) || product.seller, // Usar vendedor enriquecido o el original
        };
      });

      // 6. Actualizar el estado con los datos finales.
      setProducts(enrichedProducts);
      setSellersWithProducts(Array.from(sellersMap.values()));
      
    } catch (err: any) {
      console.error("[ProductProvider] Error al cargar productos:", err);
      setError(`Error al cargar datos (${err.code}): ${err.message}. Verifica tus reglas de Firestore y los índices.`);
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  // Carga inicial al montar el componente.
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    error,
    fetchProducts,
  }), [products, sellersWithProducts, loadingInitial, error, fetchProducts]);

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}
