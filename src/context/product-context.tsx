
"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { collection, query, where, getDocs, limit, orderBy, onSnapshot, documentId, collectionGroup } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller } from "@/types";

type ProductContextType = {
  products: Product[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: string | null;
  getProductById: (id: string) => Promise<Product | null>;
};

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    // First, try to get from the cached list for performance
    const cachedProduct = products.find(p => p.id === id);
    if(cachedProduct) return cachedProduct;
    
    // If not in cache, try to fetch from Firestore (this is a fallback)
    try {
        const productDocRef = doc(db, `products/${id}`); // Assumes top-level for direct fetch
        const docSnap = await getDoc(productDocRef);
        if (docSnap.exists()) {
          return { id: docSnap.id, ...docSnap.data() } as Product;
        }
        return null;
    } catch(error) {
        console.error(`Error fetching product ${id}:`, error);
        return null;
    }
  }, [products]);


  useEffect(() => {
    console.log("[ProductProvider] mounted");
    
    const productsQuery = query(
      collectionGroup(db, 'products'),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(productsQuery, async (snapshot) => {
      console.log(`[Products] Snapshot received with ${snapshot.size} documents.`);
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
      
      console.log(`[Products] total=${productsData.length}, sellerIds=${sellerIds.size}`);

      const sellersMap = new Map<string, Seller>();
      if (sellerIds.size > 0) {
        const sellerIdChunks = Array.from(sellerIds).reduce((acc, item, i) => {
            const chunkIndex = Math.floor(i / 10);
            if (!acc[chunkIndex]) acc[chunkIndex] = [];
            acc[chunkIndex].push(item);
            return acc;
        }, [] as string[][]);

        try {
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
           console.log(`[Products] sellersLoaded=${sellersMap.size}`);
        } catch (err: any) {
            console.error("[Products] Error fetching sellers:", err);
            setError(`Error cargando datos de vendedores: ${err.message}`);
        }
      }

      const enrichedProducts = productsData.map(product => {
        const sellerId = product.seller?.id || product.ref?.parent?.parent?.id;
        return {
          ...product,
          seller: sellersMap.get(sellerId!) || product.seller,
        };
      }).filter(p => p.seller);

      setProducts(enrichedProducts);
      const uniqueSellers = Array.from(sellersMap.values());
      setSellersWithProducts(uniqueSellers);
      setLoadingInitial(false);

    }, (err) => {
      console.error("[Products] Firestore onSnapshot error:", { code: err.code, message: err.message });
      setError(`Error de base de datos: ${err.message}. Verifica los permisos y los índices de Firestore.`);
      setLoadingInitial(false);
    });

    return () => {
      console.log("[ProductProvider] Unsubscribing from Firestore snapshot.");
      unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    error,
    getProductById,
  }), [products, sellersWithProducts, loadingInitial, error, getProductById]);

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}
