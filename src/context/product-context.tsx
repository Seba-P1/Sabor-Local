
'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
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
import type { Seller, Product } from "@/types";

const PAGE_SIZE = 20;

export interface ProductContextType {
  products: Product[];
  loadingInitial: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  fetchMoreProducts: () => Promise<void>;
  fetchInitialProducts: (filters?: { searchQuery?: string | null; category?: string | null }) => Promise<void>;
  getProductById: (id: string) => Promise<Product | null>;
}

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) throw new Error("useProducts must be used within a ProductProvider");
  return context;
};


// This function is now outside the component to keep its reference stable.
const fetchProductsPage = async (
  opts: {
    startAfterDoc?: QueryDocumentSnapshot<DocumentData> | null,
    searchQuery?: string | null,
    category?: string | null
  } = {}
) => {
  const { startAfterDoc = null, searchQuery = null, category = null } = opts;
  
  const productsCollection = collectionGroup(db, 'products');
  let queryConstraints: any[] = [
      where("isActive", "==", true),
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
  
  try {
    const finalQuery = query(productsCollection, ...queryConstraints);
    const documentSnapshots = await getDocs(finalQuery);
    
    const sellerCache = new Map<string, Seller>();
    for (const productDoc of documentSnapshots.docs) {
        const productData = productDoc.data();
        const sellerId = productDoc.ref.parent.parent?.id;

        if (!sellerId) continue;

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
    if (documentSnapshots.docs.length > 0) {
      lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - 1];
    }
  } catch (error: any) {
    console.error("[fetchProductsPage] Error executing query:", error);
    if (error.code === 'failed-precondition') {
      console.error("Firestore Index Missing: Please create the required composite index. The link is in the browser's console error message.");
    }
  }

  if (searchQuery) {
    const lowercasedQuery = searchQuery.toLowerCase();
    productsWithSellers = productsWithSellers.filter(p => 
        p.name.toLowerCase().includes(lowercasedQuery) ||
        p.seller.name.toLowerCase().includes(lowercasedQuery) ||
        p.category.toLowerCase().includes(lowercasedQuery)
    );
  }

  return {
    products: productsWithSellers,
    lastVisible: lastDoc,
  };
};


export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const fetchInitialProducts = useCallback(async (filters: { searchQuery?: string | null; category?: string | null } = {}) => {
    setLoadingInitial(true);
    setProducts([]);
    setLastVisible(null);
    setHasMore(true);

    try {
        const { products: newProducts, lastVisible: newLastVisible } = await fetchProductsPage(filters);
        setProducts(newProducts);
        setLastVisible(newLastVisible);
        setHasMore(newProducts.length === PAGE_SIZE);
    } catch(error) {
        console.error("Error in fetchInitialProducts:", error);
        setHasMore(false);
    } finally {
        setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    // This effect runs only once on mount, ensuring no loops.
    fetchInitialProducts();
  }, [fetchInitialProducts]);

  const fetchMoreProducts = useCallback(async () => {
    if (isLoadingMore || !hasMore || !lastVisible) {
      return;
    }
    setIsLoadingMore(true);
    
    try {
        const { products: newProducts, lastVisible: newLastVisible } = await fetchProductsPage({ startAfterDoc: lastVisible });
        
        if (newProducts.length > 0) {
          setProducts(prev => [...prev, ...newProducts]);
          setLastVisible(newLastVisible);
          setHasMore(newProducts.length === PAGE_SIZE);
        } else {
          setHasMore(false);
        }
    } catch (error) {
        console.error("Error in fetchMoreProducts:", error);
    } finally {
        setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, lastVisible]);
  
  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    const found = products.find(p => p.id === id);
    if (found) return found;

    try {
        const productCollectionRef = collectionGroup(db, 'products');
        const q = query(productCollectionRef, where('__name__', '==', `products/${id}`));
        const snapshot = await getDocs(q);
        
        if (snapshot.empty) {
             const probableSellerPaths = await getDocs(collection(db, 'sellers'));
             for(const sellerDoc of probableSellerPaths.docs) {
                const productRef = doc(db, `sellers/${sellerDoc.id}/products`, id);
                const productSnap = await getDoc(productRef);
                if (productSnap.exists()) {
                    const sellerData = sellerDoc.data() as Seller;
                     return {
                        id: productSnap.id,
                        ...productSnap.data(),
                        seller: {id: sellerDoc.id, ...sellerData}
                    } as Product;
                }
             }
             return null;
        }

        const productDoc = snapshot.docs[0];
        const productData = productDoc.data();
        const sellerId = productDoc.ref.parent.parent?.id;

        if (!sellerId) return null;
        
        const sellerRef = doc(db, 'sellers', sellerId);
        const sellerSnap = await getDoc(sellerRef);

        if (!sellerSnap.exists()) return null;

        return {
            id: productDoc.id,
            ...productData,
            seller: {id: sellerId, ...sellerSnap.data()}
        } as Product;
        
    } catch (e) {
        console.error(`Error fetching product by ID (${id}):`, e);
        return null;
    }
  }, [products]);
  
  const value = useMemo(() => ({
    products,
    loadingInitial,
    isLoadingMore,
    hasMore,
    fetchInitialProducts,
    fetchMoreProducts,
    getProductById,
  }), [products, loadingInitial, isLoadingMore, hasMore, fetchInitialProducts, fetchMoreProducts, getProductById]);

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}
