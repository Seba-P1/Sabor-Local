// src/context/product-context.tsx
"use client";
import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import {
  getFirestore,
  collectionGroup,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  getDocs,
  collection,
  documentId,
  Timestamp,
} from "firebase/firestore";
import { app } from "@/lib/firebase";
import type { Product, Seller } from "@/types";

const db = getFirestore(app);

type ProductContextType = {
  products: Product[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: any;
};

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = () => {
  const ctx = useContext(ProductContext);
  if (!ctx) {
    throw new Error("useProducts must be used inside a ProductProvider");
  }
  return ctx;
};

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<any>(null);

  useEffect(() => {
    console.info("[Products] Starting data stream...");

    const q = query(
      collectionGroup(db, "products"),
      where("isActive", "==", true),
      orderBy("createdAt", "desc"),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      async (querySnapshot) => {
        console.log(`[Products] Snapshot received, size: ${querySnapshot.size}`);
        if (querySnapshot.empty) {
          setProducts([]);
          setSellersWithProducts([]);
          setLoadingInitial(false);
          return;
        }

        const productDocs = querySnapshot.docs;
        const sellerIdMap = new Map<string, string>(); // productId -> sellerId
        const productDataMap = new Map<string, any>();

        productDocs.forEach((doc) => {
          const sellerId = doc.ref.parent.parent?.id;
          if (sellerId) {
            sellerIdMap.set(doc.id, sellerId);
            productDataMap.set(doc.id, { id: doc.id, ...doc.data() });
          }
        });

        const uniqueSellerIds = [...new Set(sellerIdMap.values())];
        if (uniqueSellerIds.length === 0) {
          setProducts([]);
          setSellersWithProducts([]);
          setLoadingInitial(false);
          return;
        }

        const sellersMap = new Map<string, Seller>();
        const sellerChunks: string[][] = [];
        for (let i = 0; i < uniqueSellerIds.length; i += 10) {
          sellerChunks.push(uniqueSellerIds.slice(i, i + 10));
        }

        for (const chunk of sellerChunks) {
          const sellersQuery = query(
            collection(db, "sellers"),
            where(documentId(), "in", chunk)
          );
          const sellersSnapshot = await getDocs(sellersQuery);
          sellersSnapshot.forEach((doc) => {
            sellersMap.set(doc.id, { id: doc.id, ...doc.data() } as Seller);
          });
        }
        
        const enrichedProducts: Product[] = [];
        productDataMap.forEach((productData, productId) => {
          const sellerId = sellerIdMap.get(productId);
          const seller = sellerId ? sellersMap.get(sellerId) : undefined;
          if (seller) {
            enrichedProducts.push({
              ...productData,
              seller,
            } as Product);
          }
        });

        const activeSellers = Array.from(sellersMap.values());
        
        console.log(`[Products] Enrichment complete. Products: ${enrichedProducts.length}, Sellers: ${activeSellers.length}`);

        setProducts(enrichedProducts);
        setSellersWithProducts(activeSellers);
        setError(null);
        setLoadingInitial(false);
      },
      (err) => {
        console.error("[Products] Snapshot error:", err);
        setError(err);
        setLoadingInitial(false);
      }
    );

    return () => {
      console.info("[Products] Unsubscribing from data stream.");
      unsubscribe();
    };
  }, []);
  
  const value = useMemo(
    () => ({
      products,
      sellersWithProducts,
      loadingInitial,
      error,
    }),
    [products, sellersWithProducts, loadingInitial, error]
  );

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
