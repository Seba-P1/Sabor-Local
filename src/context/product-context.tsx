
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
  getDoc,
  Timestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";

const PAGE_SIZE = 20;

/**
 * Función aislada y pura para obtener una página de productos.
 * No depende del estado del componente, lo que la hace estable y predecible.
 */
const fetchProductsPage = async (
  opts: {
    startAfterDoc?: QueryDocumentSnapshot<DocumentData> | null,
    searchQuery?: string | null,
    category?: string | null
  } = {}
) => {
    const { startAfterDoc = null, searchQuery = null, category = null } = opts;
    console.log(`[fetchProductsPage] Iniciando fetch. Filtros:`, { startAfterDoc: startAfterDoc?.id, searchQuery, category });

    const productsCollection = collectionGroup(db, 'products');

    const queryConstraints: any[] = [limit(PAGE_SIZE)];
    
    if (category) {
        queryConstraints.push(where("category", "==", category));
    }
    
    if (!searchQuery) {
        queryConstraints.push(where("isActive", "==", true));
    }
    
    if (startAfterDoc) {
        queryConstraints.push(startAfter(startAfterDoc));
    }

    // El ordenamiento por `createdAt` es crucial. Si falla, es un problema de datos o índices.
    queryConstraints.push(orderBy("createdAt", "desc"));

    const finalQuery = query(productsCollection, ...queryConstraints);
    console.log("[fetchProductsPage] Ejecutando query.");
    const documentSnapshots = await getDocs(finalQuery);
    
    console.log(`[fetchProductsPage] Firestore devolvió ${documentSnapshots.docs.length} documentos.`);

    const sellerCache = new Map<string, Seller>();
    
    const productsPromises = documentSnapshots.docs.map(async (productDoc) => {
        const productData = productDoc.data();
        const sellerId = productDoc.ref.parent.parent?.id;

        if (!sellerId) return null;

        let sellerData: Seller | undefined = sellerCache.get(sellerId);
        if (!sellerData) {
            const sellerRef = doc(db, 'sellers', sellerId);
            const sellerSnap = await getDoc(sellerRef);
            if (sellerSnap.exists()) {
                sellerData = { id: sellerId, ...(sellerSnap.data() as Omit<Seller, 'id'>) };
                sellerCache.set(sellerId, sellerData);
            }
        }
        
        if (sellerData) {
            return {
                id: productDoc.id,
                ...productData,
                seller: sellerData,
                createdAt: productData.createdAt instanceof Timestamp ? productData.createdAt : Timestamp.now()
            } as Product;
        }
        return null;
    });

    let productsWithSellers = (await Promise.all(productsPromises)).filter((p): p is Product => p !== null);

    if (searchQuery) {
        const lowercasedQuery = searchQuery.toLowerCase();
        productsWithSellers = productsWithSellers.filter(p => 
            p.name.toLowerCase().includes(lowercasedQuery) ||
            p.seller.name.toLowerCase().includes(lowercasedQuery) ||
            p.category.toLowerCase().includes(lowercasedQuery)
        );
    }
    
    const lastVisibleDoc = documentSnapshots.docs.length > 0 ? documentSnapshots.docs[documentSnapshots.docs.length - 1] : null;

    return {
        products: productsWithSellers,
        lastVisible: lastVisibleDoc,
        hasMore: documentSnapshots.docs.length === PAGE_SIZE
    };
};

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};

export function ProductProvider({ children }: { children: React.ReactNode }) {
    const [products, setProducts] = useState<Product[]>([]);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
    const [hasMore, setHasMore] = useState(true);
    const [currentFilters, setCurrentFilters] = useState<{searchQuery?: string | null, category?: string | null}>({});

    const fetchInitialProducts = useCallback(async (filters: { searchQuery?: string | null; category?: string | null } = {}) => {
        setLoadingInitial(true);
        setProducts([]);
        setLastVisible(null);
        setHasMore(true);
        setCurrentFilters(filters);

        try {
            const { products, lastVisible, hasMore } = await fetchProductsPage(filters);
            setProducts(products);
            setLastVisible(lastVisible);
            setHasMore(hasMore);
        } catch (error) {
            console.error("Error en fetchInitialProducts:", error);
            setHasMore(false);
        } finally {
            setLoadingInitial(false);
        }
    }, []);

    useEffect(() => {
        console.log("[ProductProvider] Componente montado. Realizando carga inicial.");
        fetchInitialProducts();
    }, [fetchInitialProducts]);

    const fetchMoreProducts = useCallback(async () => {
        if (isLoadingMore || !hasMore || !lastVisible) {
            return;
        }
        setIsLoadingMore(true);
        
        try {
            const { products: newProducts, lastVisible: newLastVisible, hasMore: newHasMore } = await fetchProductsPage({ ...currentFilters, startAfterDoc: lastVisible });
            if (newProducts.length > 0) {
                setProducts(prev => [...prev, ...newProducts]);
                setLastVisible(newLastVisible);
                setHasMore(newHasMore);
            } else {
                setHasMore(false);
            }
        } catch (error) {
            console.error("Error en fetchMoreProducts:", error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [isLoadingMore, hasMore, lastVisible, currentFilters]);
    
    const value = useMemo(() => ({
        products,
        loadingInitial,
        isLoadingMore,
        hasMore,
        fetchInitialProducts,
        fetchMoreProducts,
    }), [products, loadingInitial, isLoadingMore, hasMore, fetchInitialProducts, fetchMoreProducts]);

    return (
        <ProductContext.Provider value={value}>
            {children}
        </ProductContext.Provider>
    );
}
