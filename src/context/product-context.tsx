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
  DocumentData,
} from "firebase/firestore";
import { app } from "@/lib/firebase"; 
import type { Product, Seller } from "@/types";

const db = getFirestore(app);

// The context will now provide fully enriched Product objects.
type ProductContextType = {
  products: Product[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: any;
  getProductById: (id: string) => Promise<Product | null>;
};

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = () => {
  const ctx = useContext(ProductContext);
  if (!ctx) throw new Error("useProducts must be used inside ProductProvider");
  return ctx;
};

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<any>(null);

  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    const cachedProduct = products.find(p => p.id === id);
    if (cachedProduct) return cachedProduct;
    
    console.warn(`[ProductProvider] getProductById cache miss for ID: ${id}. Falling back to direct fetch.`);
    try {
        const productQuery = query(collectionGroup(db, 'products'), where(documentId(), '==', id), limit(1));
        const snapshot = await getDocs(productQuery);

        if (snapshot.empty) {
          console.error(`[ProductProvider] Direct fetch failed for product ID: ${id}. Not found.`);
          return null;
        }

        const productDoc = snapshot.docs[0];
        const sellerId = productDoc.ref.parent.parent?.id;

        if (!sellerId) return null;

        const sellerDoc = await getDocs(query(collection(db, 'sellers'), where(documentId(), '==', sellerId)));
        const sellerData = !sellerDoc.empty ? { id: sellerDoc.docs[0].id, ...sellerDoc.docs[0].data() } as Seller : null;

        if (!sellerData) return null;

        return { id: productDoc.id, ...productDoc.data(), seller: sellerData } as Product;
    } catch(err: any) {
        console.error(`[ProductProvider] Error in getProductById direct fetch for ID ${id}:`, err);
        return null;
    }
  }, [products]);


  useEffect(() => {
    let unsub: (() => void) | null = null;
    let active = true;

    const startFetching = async () => {
      setLoadingInitial(true);
      setError(null);

      try {
        const q = query(
          collectionGroup(db, "products"),
          where("isActive", "==", true),
          orderBy("createdAt", "desc"),
          limit(50)
        );

        unsub = onSnapshot(
          q,
          async (snap) => {
            if (!active) return;
            try {
              console.info(`[Products] Snapshot received with size: ${snap.size}`);

              if (snap.empty) {
                  setProducts([]);
                  setSellersWithProducts([]);
                  setLoadingInitial(false);
                  console.warn("[Products] Snapshot is empty. No active products found.");
                  return;
              }
              
              const productDocs = snap.docs;
              const productSellerIdMap = new Map<string, string>();
              
              productDocs.forEach(doc => {
                  const sellerId = doc.ref.parent.parent?.id;
                  if (sellerId) {
                      productSellerIdMap.set(doc.id, sellerId);
                  }
              });

              const uniqueSellerIds = Array.from(new Set(productSellerIdMap.values()));
              console.info(`[Products] Unique seller IDs found: ${uniqueSellerIds.length}`, uniqueSellerIds);

              const sellersMap = new Map<string, Seller>();
              if (uniqueSellerIds.length > 0) {
                const BATCH_SIZE = 30;
                const sellerPromises = [];
                for (let i = 0; i < uniqueSellerIds.length; i += BATCH_SIZE) {
                    const batch = uniqueSellerIds.slice(i, i + BATCH_SIZE);
                    const sellersQuery = query(collection(db, "sellers"), where(documentId(), "in", batch));
                    sellerPromises.push(getDocs(sellersQuery));
                }
                
                const sellerSnapshots = await Promise.all(sellerPromises);
                sellerSnapshots.forEach(sSnap => {
                    sSnap.forEach(doc => {
                        sellersMap.set(doc.id, { id: doc.id, ...doc.data() } as Seller);
                    });
                });
              }
              console.info(`[Products] Sellers loaded: ${sellersMap.size}`);

              const enrichedProducts = productDocs.map(doc => {
                  const sellerId = productSellerIdMap.get(doc.id);
                  const seller = sellerId ? sellersMap.get(sellerId) : undefined;
                  // If seller is not found, we still include the product but with partial seller info.
                  // This prevents the entire page from breaking.
                  if (seller) {
                      return {
                          ...doc.data(),
                          id: doc.id,
                          seller: seller,
                      } as Product;
                  }
                  return null; // Filter out products whose sellers couldn't be loaded.
              }).filter((p): p is Product => p !== null && p.seller !== undefined);


              if (active) {
                setProducts(enrichedProducts);
                const uniqueSellers = Array.from(new Map(enrichedProducts.map(p => [p.seller.id, p.seller])).values());
                setSellersWithProducts(uniqueSellers);
                setLoadingInitial(false);
                console.info(`[Products] Enrichment complete. Final products count: ${enrichedProducts.length}`);
              }

            } catch (innerErr: any) {
              console.error("[Products] Error processing snapshot:", innerErr.message, innerErr.stack);
              if (active) {
                setError(innerErr);
                setLoadingInitial(false);
              }
            }
          },
          (err: any) => {
            console.error("[Products] onSnapshot error:", err.code, err.message);
             if (active) {
                setError(err);
                setLoadingInitial(false);
             }
          }
        );
      } catch (err: any) {
        console.error("[Products] Error setting up query:", err.message);
        if (active) {
            setError(err);
            setLoadingInitial(false);
        }
      }
    };

    startFetching();

    return () => {
      active = false;
      if (unsub) {
        unsub();
        console.info("[Products] Unsubscribed from Firestore listener.");
      }
    };
  }, []);

  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    error,
    getProductById
  }), [products, sellersWithProducts, loadingInitial, error, getProductById]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
