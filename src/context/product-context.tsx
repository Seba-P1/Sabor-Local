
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
import { db } from "@/lib/firebase";
import type { Product, Seller } from "@/types";

interface ProductContextType {
  products: Product[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: any;
  getProductById: (id: string) => Promise<Product | null>;
}

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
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
            productDataMap.set(doc.id, { id: doc.id, ...doc.data(), ref: doc.ref });
          }
        });

        const uniqueSellerIds = [...new Set(sellerIdMap.values())];
        if (uniqueSellerIds.length === 0) {
          setProducts([]);
          setSellersWithProducts([]);
          setLoadingInitial(false);
          console.warn("[Products] No valid seller IDs found for products.");
          return;
        }
        
        console.log(`[Products] Found ${uniqueSellerIds.length} unique sellers. Fetching...`);

        const sellersMap = new Map<string, Seller>();
        const sellerChunks: string[][] = [];
        for (let i = 0; i < uniqueSellerIds.length; i += 30) {
          sellerChunks.push(uniqueSellerIds.slice(i, i + 30));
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
          } else {
             console.warn(`[Products] Seller with ID ${sellerId} not found for product ${productId}`);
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
  
  const getProductById = async (id: string): Promise<Product | null> => {
    // First, try to find it in the already loaded products
    const cachedProduct = products.find(p => p.id === id);
    if(cachedProduct) return cachedProduct;
    
    // If not found, we need to fetch it. This is tricky with a collectionGroup
    // query without knowing the sellerId. For simplicity and since this function
    // is mainly used for the cart (where sellerId is known or can be found),
    // this implementation assumes we'll enhance it later if needed.
    // For now, it will only find products already loaded.
    console.warn(`[getProductById] Product ${id} not found in cache. Direct fetch not implemented for collectionGroup without sellerId.`);
    return null;
  }
  
  const value = useMemo(
    () => ({
      products,
      sellersWithProducts,
      loadingInitial,
      error,
      getProductById,
    }),
    [products, sellersWithProducts, loadingInitial, error]
  );

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
