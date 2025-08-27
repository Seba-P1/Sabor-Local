
"use client";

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
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller } from "@/types";

const PAGE_SIZE = 20;

type ProductContextType = {
  products: Product[];
  loadingInitial: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  lastVisible: QueryDocumentSnapshot | null;
  fetchMoreProducts: () => Promise<void>;
  fetchInitialProducts: () => Promise<void>;
};

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};

const fetchProductsPage = async (
  startAfterDoc: QueryDocumentSnapshot | null
): Promise<{
  fetchedProducts: Omit<Product, 'seller'>[];
  lastVisible: QueryDocumentSnapshot | null;
  error: string | null;
}> => {
  console.log("[fetchProductsPage] Iniciando fetch. StartAfter:", startAfterDoc?.id);
  try {
    const productsCollection = collectionGroup(db, 'products');
    const q = query(
      productsCollection,
      where('isActive', '==', true),
      orderBy('createdAt', 'desc'),
      limit(PAGE_SIZE),
      ...(startAfterDoc ? [startAfter(startAfterDoc)] : [])
    );
    
    const documentSnapshots = await getDocs(q);
    console.log(`[fetchProductsPage] Firestore devolvió ${documentSnapshots.docs.length} documentos.`);

    const fetchedProducts = documentSnapshots.docs.map(doc => ({
      id: doc.id,
      sellerId: doc.ref.parent.parent?.id,
      ...doc.data(),
    } as Omit<Product, 'seller'> & { sellerId: string }));

    return {
      fetchedProducts,
      lastVisible: documentSnapshots.docs[documentSnapshots.docs.length - 1] || null,
      error: null,
    };
  } catch (err: any) {
    console.error("[fetchProductsPage] Error en la consulta a Firestore:", err);
    if (err.code === 'failed-precondition') {
      return { fetchedProducts: [], lastVisible: null, error: "Índice de Firestore requerido. Revisa la consola para el link de creación." };
    }
    return { fetchedProducts: [], lastVisible: null, error: err.message };
  }
};

const fetchSellersForProducts = async (products: (Omit<Product, 'seller'> & { sellerId: string })[]): Promise<Map<string, Seller>> => {
  const sellerIds = [...new Set(products.map(p => p.sellerId).filter(Boolean))];
  const sellersMap = new Map<string, Seller>();

  if (sellerIds.length === 0) return sellersMap;
  
  try {
    const sellerDocs = await Promise.all(sellerIds.map(id => getDoc(doc(db, 'sellers', id))));
    sellerDocs.forEach(docSnap => {
      if (docSnap.exists()) {
        sellersMap.set(docSnap.id, { id: docSnap.id, ...docSnap.data() } as Seller);
      }
    });
  } catch (error) {
    console.error("Error obteniendo vendedores:", error);
  }
  return sellersMap;
};

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const processAndSetProducts = useCallback(async (
    fetchedProducts: Omit<Product, 'seller'>[], 
    isInitialLoad: boolean
  ) => {
    if (fetchedProducts.length === 0) {
      if (isInitialLoad) setProducts([]);
      return;
    }
    const sellersMap = await fetchSellersForProducts(fetchedProducts as any);
    const productsWithSellers = fetchedProducts
      .map(p => {
        const seller = sellersMap.get((p as any).sellerId);
        return seller ? ({ ...p, seller } as Product) : null;
      })
      .filter((p): p is Product => p !== null);

    if (isInitialLoad) {
      setProducts(productsWithSellers);
    } else {
      setProducts(prev => [...prev, ...productsWithSellers]);
    }
  }, []);
  
  const fetchInitialProducts = useCallback(async () => {
    console.log("[ProductProvider] Iniciando carga inicial de productos...");
    setLoadingInitial(true);
    setError(null);
    setHasMore(true);

    const { fetchedProducts, lastVisible: newLastVisible, error: fetchError } = await fetchProductsPage(null);
    
    await processAndSetProducts(fetchedProducts, true);
    
    setLastVisible(newLastVisible);
    setHasMore(fetchedProducts.length === PAGE_SIZE);
    setError(fetchError);
    setLoadingInitial(false);
    console.log("[ProductProvider] Carga inicial completa.");
  }, [processAndSetProducts]);

  const fetchMoreProducts = useCallback(async () => {
    if (isLoadingMore || !hasMore) {
         return;
    }
    console.log("[ProductProvider] Cargando más productos...");
    setIsLoadingMore(true);

    const { fetchedProducts, lastVisible: newLastVisible, error: fetchError } = await fetchProductsPage(lastVisible);
    
    await processAndSetProducts(fetchedProducts, false);
    
    setLastVisible(newLastVisible);
    setHasMore(fetchedProducts.length === PAGE_SIZE);
    setError(fetchError);
    setIsLoadingMore(false);
    console.log("[ProductProvider] Carga de más productos completa.");
  }, [isLoadingMore, hasMore, lastVisible, processAndSetProducts]);

  useEffect(() => {
    console.log("[ProductProvider] Componente montado. Realizando carga inicial automática.");
    fetchInitialProducts();
  }, [fetchInitialProducts]);

  const value = useMemo(() => ({
    products,
    loadingInitial,
    isLoadingMore,
    hasMore,
    error,
    lastVisible,
    fetchInitialProducts,
    fetchMoreProducts,
  }), [products, loadingInitial, isLoadingMore, hasMore, error, lastVisible, fetchInitialProducts, fetchMoreProducts]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
}
