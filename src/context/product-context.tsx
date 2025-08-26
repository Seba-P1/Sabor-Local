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
  getDoc,
  doc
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
  fetchMoreProducts: () => void;
  fetchInitialProducts: () => void;
};

// Exportar el contexto para que otros módulos puedan usarlo (ej. CartContext)
export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts debe ser usado dentro de un ProductProvider");
  }
  return context;
};

// Función de fetching aislada para garantizar que no sea una dependencia inestable.
const fetchProductsPage = async (startAfterDoc: QueryDocumentSnapshot | null = null): Promise<{
  fetchedProducts: Omit<Product, 'seller'>[];
  lastVisible: QueryDocumentSnapshot | null;
  hasMore: boolean;
  error: string | null;
}> => {
  console.log("[fetchProductsPage] Iniciando fetch.", { startAfterId: startAfterDoc?.id });

  try {
    const productsCollection = collectionGroup(db, 'products');

    let q = query(
      productsCollection,
      where('isActive', '==', true),
      orderBy('createdAt', 'desc'),
      limit(PAGE_SIZE)
    );

    if (startAfterDoc) {
      q = query(q, startAfter(startAfterDoc));
    }
    
    console.log("[fetchProductsPage] Ejecutando query.");
    const documentSnapshots = await getDocs(q);
    console.log(`[fetchProductsPage] Firestore devolvió ${documentSnapshots.docs.length} documentos.`);

    const fetchedProducts = documentSnapshots.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        sellerId: doc.ref.parent.parent?.id,
      } as Omit<Product, 'seller'> & { sellerId: string };
    });

    const lastVisible = documentSnapshots.docs[documentSnapshots.docs.length - 1] || null;

    return {
      fetchedProducts,
      lastVisible,
      hasMore: documentSnapshots.docs.length === PAGE_SIZE,
      error: null,
    };
  } catch (err: any) {
    console.error("[fetchProductsPage] ERROR en la consulta a Firestore:", err);
    if (err.code === 'failed-precondition') {
      const msg = "Error de Firestore: La consulta requiere un índice compuesto que no existe. Por favor, revisa la consola de Firebase para ver el link de creación de índice.";
      console.error(msg);
      return { fetchedProducts: [], lastVisible: null, hasMore: false, error: msg };
    }
    return { fetchedProducts: [], lastVisible: null, hasMore: false, error: err.message };
  }
};

const fetchSellersForProducts = async (products: (Omit<Product, 'seller'> & { sellerId: string })[]): Promise<Map<string, Seller>> => {
  const sellerIds = [...new Set(products.map(p => p.sellerId).filter(Boolean))];
  const sellersMap = new Map<string, Seller>();

  if (sellerIds.length === 0) return sellersMap;

  // Firestore 'in' query supports up to 30 items. Batch if necessary.
  const MAX_IDS_PER_QUERY = 30;
  for (let i = 0; i < sellerIds.length; i += MAX_IDS_PER_QUERY) {
    const batchIds = sellerIds.slice(i, i + MAX_IDS_PER_QUERY);
    try {
      const sellerQuery = query(collection(db, 'sellers'), where('id', 'in', batchIds));
      const sellerSnapshots = await getDocs(sellerQuery);
      sellerSnapshots.forEach(doc => {
        sellersMap.set(doc.id, { id: doc.id, ...doc.data() } as Seller);
      });
    } catch (error) {
      console.error(`Error fetching sellers batch (from index ${i}):`, error);
    }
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
    if (fetchedProducts.length > 0) {
      const sellersMap = await fetchSellersForProducts(fetchedProducts);
      const productsWithSellers = fetchedProducts.map(p => {
        const seller = sellersMap.get(p.sellerId);
        if (!seller) {
          console.warn(`Vendedor con ID ${p.sellerId} no encontrado para el producto ${p.id}.`);
          return null; // O un objeto Seller placeholder
        }
        return { ...p, seller } as Product;
      }).filter((p): p is Product => p !== null);

      if (isInitialLoad) {
        setProducts(productsWithSellers);
      } else {
        setProducts(prev => [...prev, ...productsWithSellers]);
      }
    } else if (isInitialLoad) {
      setProducts([]);
    }
  }, []);

  const fetchInitialProducts = useCallback(async () => {
    setLoadingInitial(true);
    setError(null);
    setHasMore(true);

    const { fetchedProducts, lastVisible: newLastVisible, hasMore: newHasMore, error: fetchError } = await fetchProductsPage(null);
    
    await processAndSetProducts(fetchedProducts, true);
    
    setLastVisible(newLastVisible);
    setHasMore(newHasMore);
    setError(fetchError);
    setLoadingInitial(false);
  }, [processAndSetProducts]);

  const fetchMoreProducts = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    setError(null);

    const { fetchedProducts, lastVisible: newLastVisible, hasMore: newHasMore, error: fetchError } = await fetchProductsPage(lastVisible);

    await processAndSetProducts(fetchedProducts, false);

    setLastVisible(newLastVisible);
    setHasMore(newHasMore);
    setError(fetchError);
    setIsLoadingMore(false);
  }, [isLoadingMore, hasMore, lastVisible, processAndSetProducts]);

  useEffect(() => {
    console.log("[ProductProvider] Componente montado. Realizando carga inicial.");
    fetchInitialProducts();
  }, [fetchInitialProducts]);

  const value = useMemo(() => ({
    products,
    loadingInitial,
    isLoadingMore,
    hasMore,
    error,
    fetchMoreProducts,
    fetchInitialProducts,
  }), [products, loadingInitial, isLoadingMore, hasMore, error, fetchMoreProducts, fetchInitialProducts]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
}
