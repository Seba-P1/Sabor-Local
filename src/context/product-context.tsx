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
  doc,
  documentId,
  DocumentData,
  Timestamp,
} from "firebase/firestore";
import { app } from "@/lib/firebase"; 
import type { Product, Seller } from "@/types";
import { addDoc, deleteDoc } from 'firebase/firestore';


const db = getFirestore(app);

type ProductContextType = {
  products: Product[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: any;
  getProductById: (id: string) => Promise<Product | null>;
  addProduct: (productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => Promise<string | null>;
  removeProduct: (sellerId: string, productId: string) => Promise<void>;
  updateProduct: (sellerId: string, productId: string, updatedData: Partial<Product>) => Promise<void>;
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

  useEffect(() => {
    let unsub: (() => void) | null = null;
    let active = true;

    const startFetching = async () => {
      if (!active) return;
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
            console.log(`[Products] Snapshot received with ${snap.size} documents.`);
            if (snap.empty) {
                setProducts([]);
                setSellersWithProducts([]);
                setLoadingInitial(false);
                return;
            }

            try {
              const productDocs = snap.docs;
              const productSellerIdMap = new Map<string, string>();
              
              productDocs.forEach(doc => {
                  const sellerId = doc.ref.parent.parent?.id;
                  if (sellerId) {
                      productSellerIdMap.set(doc.id, sellerId);
                  } else {
                       console.warn(`[Products] Product with ID ${doc.id} is missing a valid seller reference.`);
                  }
              });

              const uniqueSellerIds = Array.from(new Set(productSellerIdMap.values()));
              console.log(`[Products] Found ${uniqueSellerIds.length} unique seller(s).`);

              const sellersMap = new Map<string, Seller>();
              if (uniqueSellerIds.length > 0) {
                const BATCH_SIZE = 30;
                for (let i = 0; i < uniqueSellerIds.length; i += BATCH_SIZE) {
                    const batch = uniqueSellerIds.slice(i, i + BATCH_SIZE);
                    const sellersQuery = query(collection(db, "sellers"), where(documentId(), "in", batch));
                    const sSnap = await getDocs(sellersQuery);
                    sSnap.forEach(doc => {
                        sellersMap.set(doc.id, { id: doc.id, ...doc.data() } as Seller);
                    });
                }
                 console.log(`[Products] Loaded ${sellersMap.size} seller profiles.`);
              }

              const enrichedProducts = productDocs.map(doc => {
                  const sellerId = productSellerIdMap.get(doc.id);
                  const seller = sellerId ? sellersMap.get(sellerId) : undefined;
                  
                  if (seller) {
                      const productData = doc.data();
                       if (!productData.createdAt) {
                        console.warn(`[Products] Product ${doc.id} is missing 'createdAt' field.`);
                      }
                      return {
                          ...productData,
                          id: doc.id,
                          seller: seller,
                      } as Product;
                  }
                  return null; 
              }).filter((p): p is Product => p !== null);

              if (active) {
                setProducts(enrichedProducts);
                const uniqueSellers = Array.from(new Map(enrichedProducts.map(p => [p.seller.id, p.seller])).values());
                setSellersWithProducts(uniqueSellers);
                console.info(`[Products] Enrichment complete. Final products count: ${enrichedProducts.length}`);
              }

            } catch (innerErr: any) {
              console.error("[Products] Error processing snapshot:", innerErr);
              if (active) setError(innerErr);
            } finally {
                if (active) setLoadingInitial(false);
            }
          },
          (err: any) => {
            console.error("[Products] onSnapshot listener error:", err);
            if(err.code === 'permission-denied') {
                 console.error("Firestore Permission Denied. Check your firestore.rules file to ensure the query is allowed (e.g., must include `where('isActive', '==', true)`).");
            } else if (err.code === 'failed-precondition') {
                 console.error("Firestore query requires an index. Please ensure you have deployed the indexes in firestore.indexes.json.");
            }
             if (active) {
                setError(err);
                setLoadingInitial(false);
             }
          }
        );
      } catch (err: any) {
        console.error("[Products] Error setting up query:", err);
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
      }
    };
  }, []);
  
  const addProduct = async (productData: Omit<Product, 'id' | 'seller'>, seller: Seller): Promise<string | null> => {
    try {
      const sellerRef = doc(db, 'sellers', seller.id);
      const productsCollectionRef = collection(sellerRef, 'products');
      const docRef = await addDoc(productsCollectionRef, productData);
      return docRef.id;
    } catch (error) {
      console.error("Error adding product: ", error);
      return null;
    }
  };

  const removeProduct = async (sellerId: string, productId: string) => {
    try {
      const productRef = doc(db, 'sellers', sellerId, 'products', productId);
      await deleteDoc(productRef);
    } catch (error) {
      console.error("Error removing product: ", error);
    }
  };
  
   const updateProduct = async (sellerId: string, productId: string, updatedData: Partial<Product>) => {
    try {
      const productRef = doc(db, 'sellers', sellerId, 'products', productId);
      await doc(db, 'sellers', sellerId, 'products', productId).set(updatedData, { merge: true });
    } catch (error) {
      console.error("Error updating product: ", error);
    }
  };

  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    const cachedProduct = products.find(p => p.id === id);
    if (cachedProduct) return cachedProduct;
    
    try {
        const productQuery = query(collectionGroup(db, 'products'), where(documentId(), '==', id), limit(1));
        const snapshot = await getDocs(productQuery);

        if (snapshot.empty) return null;

        const productDoc = snapshot.docs[0];
        const sellerId = productDoc.ref.parent.parent?.id;

        if (!sellerId) return null;

        const sellerRef = doc(db, 'sellers', sellerId);
        const sellerDoc = await getDoc(sellerRef);
        const sellerData = sellerDoc.exists() ? { id: sellerDoc.id, ...sellerDoc.data() } as Seller : null;

        if (!sellerData) return null;

        return { id: productDoc.id, ...productDoc.data(), seller: sellerData } as Product;
    } catch(err: any) {
        console.error(`Error in getProductById direct fetch for ID ${id}:`, err);
        return null;
    }
  }, [products]);

  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    error,
    getProductById,
    addProduct,
    removeProduct,
    updateProduct
  }), [products, sellersWithProducts, loadingInitial, error, getProductById]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
