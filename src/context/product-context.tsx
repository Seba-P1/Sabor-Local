
"use client";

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

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const fetchSellersForProducts = async (productDocs: QueryDocumentSnapshot<DocumentData>[]) => {
      const productsWithSellers: Product[] = [];
      const sellerCache = new Map<string, Seller>();

      for (const productDoc of productDocs) {
          let sellerId = productDoc.data().sellerId;
          
          if (!sellerId && productDoc.ref.parent.parent) {
             sellerId = productDoc.ref.parent.parent.id;
          }
          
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
                  ...productDoc.data(),
                  seller: sellerData,
              } as Product);
          }
      }
      return productsWithSellers;
  }

  const fetchProductsPage = useCallback(async (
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
        where("isActive", "==", true),
        orderBy("createdAt", "desc"),
        limit(PAGE_SIZE)
    ];

    if (category) {
        // Since we are using collectionGroup, we can't add another inequality filter on a different field easily.
        // For simplicity, we will filter by category on the client side after fetching.
        // A more scalable solution would be to denormalize data or use a search service.
        console.warn("Category filtering is currently done client-side. For large datasets, consider a backend solution.");
    }
    
    if (startAfterDoc) {
        queryConstraints.push(startAfter(startAfterDoc));
    }
    
    try {
        const finalQuery = query(productsCollection, ...queryConstraints);
        console.log("[fetchProductsPage] Running query...");

        const documentSnapshots = await getDocs(finalQuery);
        console.log(`[fetchProductsPage] Firestore returned ${documentSnapshots.docs.length} documents.`);
        console.log("[fetchProductsPage] IDs:", documentSnapshots.docs.map(d => d.id));


        if (documentSnapshots.empty) {
            if (!startAfterDoc) setProducts([]);
            setHasMore(false);
            return;
        }
        
        let newProducts = await fetchSellersForProducts(documentSnapshots.docs);

        if (category) {
          newProducts = newProducts.filter(p => p.category === category);
        }

        const lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - 1];
        setLastVisible(lastDoc);
        setHasMore(documentSnapshots.docs.length === PAGE_SIZE);

        if (startAfterDoc) {
          setProducts(prev => [...prev, ...newProducts]);
        } else {
          setProducts(newProducts);
        }
    } catch (error: any) {
        console.error("Error fetching products:", error);
        if (error.code === 'failed-precondition') {
            console.error("Firestore Index Missing:", "Firestore requires a composite index for this query. Please create it using the link in the error message in your browser's console.", error.toString());
        }
        setHasMore(false);
    }
  }, []);

  const fetchInitialProducts = useCallback(async (opts: { searchQuery?: string | null; category?: string | null } = {}) => {
    setLoadingInitial(true);
    setProducts([]);
    setLastVisible(null);
    setHasMore(true); // Assume there is more until a query returns less than page size
    await fetchProductsPage(opts);
    setLoadingInitial(false);
  }, [fetchProductsPage]);

  useEffect(() => {
    console.log("[ProductProvider] Mount -> initial load");
    fetchInitialProducts();
  }, [fetchInitialProducts]);

  const fetchMoreProducts = useCallback(async (opts?: { searchQuery?: string | null; category?: string | null }) => {
    if (isLoadingMore || !hasMore || !lastVisible) {
      console.log("[fetchMoreProducts] Request blocked:", { isLoadingMore, hasMore, lastVisible: !!lastVisible });
      return;
    }
    console.log("[fetchMoreProducts] Fetching next page...");
    setIsLoadingMore(true);
    await fetchProductsPage({ ...opts, startAfterDoc: lastVisible });
    setIsLoadingMore(false);
  }, [isLoadingMore, hasMore, lastVisible, fetchProductsPage]);
  
  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    try {
      const groupQuery = query(collectionGroup(db, 'products'), where(document.Id, '==', id), limit(1));
      const groupSnap = await getDocs(groupQuery);
      if(groupSnap.empty) {
        console.log(`Product with id ${id} not found in collectionGroup 'products'`);
        return null;
      }

      const productDoc = groupSnap.docs[0];
      const sellerId = productDoc.ref.parent.parent?.id;

      if(!sellerId) {
        console.warn(`Could not determine sellerId for product ${productDoc.id}`);
        return null;
      }
      
      const sellerRef = doc(db, 'sellers', sellerId);
      const sellerSnap = await getDoc(sellerRef);
      
      if (sellerSnap.exists()) {
         return { id: productDoc.id, ...productDoc.data(), seller: { id: sellerId, ...sellerSnap.data() } } as Product;
      }

      return null;
    } catch (e) {
      console.error(`Error fetching product by ID ${id}:`, e);
      return null;
    }
  }, []);


  const value = {
    products,
    loadingInitial,
    isLoadingMore,
    hasMore,
    fetchMoreProducts,
    fetchInitialProducts,
    isLoaded: !loadingInitial,
    getProductById,
    sellersWithProducts: [],
  };

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}
