
// src/context/product-context.tsx
"use client";
import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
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
  doc,
  getDoc,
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
            productDataMap.set(doc.id, { id: doc.id, ...doc.data() });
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
        // Firestore 'in' queries are limited to 30 elements in the array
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

        const activeSellers = Array.from(sellersMap.values()).filter(s => uniqueSellerIds.includes(s.id));
        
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
  
  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    const cachedProduct = products.find(p => p.id === id);
    if (cachedProduct) return cachedProduct;
    
    // Fallback: Check if the product might exist under any known seller
    for (const seller of sellersWithProducts) {
        try {
            const productRef = doc(db, "sellers", seller.id, "products", id);
            const productSnap = await getDoc(productRef);
            if (productSnap.exists()) {
                const productData = {
                    id: productSnap.id,
                    ...productSnap.data(),
                    seller: seller
                } as Product;
                // Add to cache for next time
                setProducts(prev => [...prev, productData]);
                return productData;
            }
        } catch (e) {
             console.error(`Error fetching fallback product ${id} for seller ${seller.id}`, e);
        }
    }

    console.warn(`[getProductById] Product ${id} not found in cache or via fallback fetch.`);
    return null;
  }, [products, sellersWithProducts]);
  
  const value = useMemo(
    () => ({
      products,
      sellersWithProducts,
      loadingInitial,
      error,
      getProductById,
    }),
    [products, sellersWithProducts, loadingInitial, error, getProductById]
  );

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
