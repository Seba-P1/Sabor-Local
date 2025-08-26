
'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  collection,
  collectionGroup,
  query,
  orderBy,
  where,
  limit,
  startAfter,
  getDocs,
  QueryDocumentSnapshot,
  DocumentData,
  doc,
  getDoc
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";

const PAGE_SIZE = 20;

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
  const ctx = useContext(ProductContext);
  if (!ctx) throw new Error("useProducts must be used within ProductProvider");
  return ctx;
};

// Main robust fetch function
const fetchProductsPage = async (
  opts: { 
    startAfterDoc?: QueryDocumentSnapshot<DocumentData> | null, 
    searchQuery?: string | null, 
    category?: string | null 
  } = {}
) => {
  const { startAfterDoc = null, searchQuery = null, category = null } = opts;
  console.log("[fetchProductsPage] Start", { startAfterDocId: startAfterDoc?.id, searchQuery, category });

  const productsCollection = collectionGroup(db, 'products');
  
  let queryConstraints: any[] = [
      // We must filter by isActive for security and relevance
      where("isActive", "==", true),
      // Order by creation date to show newest first
      orderBy("createdAt", "desc"),
      limit(PAGE_SIZE)
  ];
  
  if (category) {
      queryConstraints.unshift(where("category", "==", category));
  }

  if (startAfterDoc) {
      queryConstraints.push(startAfter(startAfterDoc));
  }

  let productsWithSellers: Product[] = [];
  let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
  let querySucceeded = false;

  try {
      const finalQuery = query(productsCollection, ...queryConstraints);
      console.log("[fetchProductsPage] Running query...");
      const documentSnapshots = await getDocs(finalQuery);
      console.log(`[fetchProductsPage] Firestore returned ${documentSnapshots.docs.length} documents.`);
      
      querySucceeded = true;
      
      if (!documentSnapshots.empty) {
          const sellerCache = new Map<string, Seller>();
          for (const productDoc of documentSnapshots.docs) {
              const productData = productDoc.data();
              const sellerId = productDoc.ref.parent.parent?.id;

              if (!sellerId) {
                  console.warn(`Could not determine sellerId for product ${productDoc.id}`);
                  continue;
              }

              let sellerData: Seller | undefined = sellerCache.get(sellerId);
              if (!sellerData) {
                  const sellerRef = doc(db, 'sellers', sellerId);
                  const sellerSnap = await getDoc(sellerRef);
                  if (sellerSnap.exists()) {
                      sellerData = { id: sellerId, ...sellerSnap.data() } as Seller;
                      sellerCache.set(sellerId, sellerData);
                  }
              }
              
              if (sellerData) {
                  productsWithSellers.push({
                      id: productDoc.id,
                      ...productData,
                      seller: sellerData,
                  } as Product);
              }
          }
          lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - 1];
      }
  } catch (error: any) {
      console.error("[fetchProductsPage] Error executing query:", error);
      if (error.code === 'failed-precondition') {
          console.error("Firestore Index Missing: Please create the required composite index. The link is in the browser's console error message.");
      }
  }
  
  return {
      products: productsWithSellers,
      lastVisible: lastDoc,
      querySucceeded,
  };
};

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  
  // This state is just to trigger the initial fetch
  const [currentFilters, setCurrentFilters] = useState<{searchQuery?: string | null, category?: string | null}>({});

  const fetchInitialProducts = useCallback(async (filters: { searchQuery?: string | null; category?: string | null } = {}) => {
    setLoadingInitial(true);
    setProducts([]);
    setLastVisible(null);
    setHasMore(true);

    const { products: newProducts, lastVisible: newLastVisible } = await fetchProductsPage(filters);
    
    setProducts(newProducts);
    setLastVisible(newLastVisible);
    setHasMore(newProducts.length === PAGE_SIZE);
    setLoadingInitial(false);
  }, []);

  // Effect for initial load and filter changes
  useEffect(() => {
    console.log("[ProductProvider] Filters changed, fetching initial products.", currentFilters);
    fetchInitialProducts(currentFilters);
  }, [currentFilters, fetchInitialProducts]);


  const fetchMoreProducts = useCallback(async () => {
    if (isLoadingMore || !hasMore || !lastVisible) {
      console.log("[fetchMoreProducts] Request blocked:", { isLoadingMore, hasMore, lastVisible: !!lastVisible });
      return;
    }
    console.log("[fetchMoreProducts] Fetching next page...");
    setIsLoadingMore(true);
    
    const { products: newProducts, lastVisible: newLastVisible } = await fetchProductsPage({ ...currentFilters, startAfterDoc: lastVisible });
    
    if (newProducts.length > 0) {
      setProducts(prev => [...prev, ...newProducts]);
      setLastVisible(newLastVisible);
      setHasMore(newProducts.length === PAGE_SIZE);
    } else {
      setHasMore(false);
    }

    setIsLoadingMore(false);
  }, [isLoadingMore, hasMore, lastVisible, currentFilters]);

  const value = {
    products,
    loadingInitial,
    isLoadingMore,
    hasMore,
    fetchInitialProducts: (filters: { searchQuery?: string | null; category?: string | null }) => {
      setCurrentFilters(filters);
    },
    fetchMoreProducts,
    isLoaded: !loadingInitial,
    getProductById: async (id: string): Promise<Product | null> => {
      // This is a simplified get by ID for cart/etc. For a full implementation, this should also fetch from Firestore directly.
      const found = products.find(p => p.id === id);
      if (found) return found;
      // Fallback to fetch from DB
      return null;
    },
    sellersWithProducts: [],
  };

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}
