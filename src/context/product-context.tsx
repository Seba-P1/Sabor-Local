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
  Timestamp,
  QueryConstraint
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";

const PAGE_SIZE = 20;

// =================================================================================
// LÓGICA DE FETCHING AISLADA
// Esta función es pura e independiente del componente. No usa hooks.
// Esto garantiza que su comportamiento es predecible y no causa re-renders.
// =================================================================================
const fetchProductsPage = async (
  opts: {
    startAfterDoc?: QueryDocumentSnapshot<DocumentData> | null,
    searchQuery?: string | null,
    category?: string | null
  } = {}
) => {
    console.log("[fetchProductsPage] Iniciando fetch. Filtros:", opts);

    const productsCollection = collectionGroup(db, 'products');
    
    // Construcción de la consulta de forma segura
    const queryConstraints: QueryConstraint[] = [
        where("isActive", "==", true),
        orderBy("createdAt", "desc"),
        limit(PAGE_SIZE)
    ];

    if (opts.startAfterDoc) {
        queryConstraints.push(startAfter(opts.startAfterDoc));
    }

    if (opts.category) {
        // Reemplaza una de las constraints existentes si es necesario
        const categoryConstraint = where("category", "==", opts.category);
        const existingCategoryIndex = queryConstraints.findIndex(c => (c as any)._field === 'category');
        if(existingCategoryIndex > -1) queryConstraints[existingCategoryIndex] = categoryConstraint;
        else queryConstraints.unshift(categoryConstraint);
    }

    const finalQuery = query(productsCollection, ...queryConstraints);
    const documentSnapshots = await getDocs(finalQuery);
    console.log(`[fetchProductsPage] Firestore devolvió ${documentSnapshots.docs.length} documentos.`);

    // Enriquecimiento con datos del vendedor (paso 2)
    const sellerCache = new Map<string, Seller>();
    const productsPromises = documentSnapshots.docs.map(async (productDoc) => {
        const productData = productDoc.data();
        const sellerId = productDoc.ref.parent.parent?.id;
        if (!sellerId) return null;

        let sellerData = sellerCache.get(sellerId);
        if (!sellerData) {
            const sellerSnap = await getDoc(doc(db, 'sellers', sellerId));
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

    // Filtro de búsqueda por texto se aplica en el cliente después de obtener los datos
    if (opts.searchQuery) {
        const lowercasedQuery = opts.searchQuery.toLowerCase();
        productsWithSellers = productsWithSellers.filter(p => 
            p.name.toLowerCase().includes(lowercasedQuery) ||
            p.seller.name.toLowerCase().includes(lowercasedQuery)
        );
    }
    
    const lastVisibleDoc = documentSnapshots.docs.length > 0 ? documentSnapshots.docs[documentSnapshots.docs.length - 1] : null;

    return {
        products: productsWithSellers,
        lastVisible: lastVisibleDoc,
        hasMore: documentSnapshots.docs.length === PAGE_SIZE
    };
};


// =================================================================================
// CONTEXTO Y PROVIDER
// =================================================================================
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

    const fetchInitialProducts = useCallback(async (filters: { searchQuery?: string | null; category?: string | null } = {}) => {
        setLoadingInitial(true);
        setProducts([]);
        setLastVisible(null);
        setHasMore(true);

        try {
            const { products, lastVisible, hasMore } = await fetchProductsPage(filters);
            setProducts(products);
            setLastVisible(lastVisible);
            setHasMore(hasMore);
        } catch (error) {
            console.error("[ProductProvider] Error en fetchInitialProducts:", error);
            setHasMore(false);
        } finally {
            setLoadingInitial(false);
        }
    }, []);

    // Carga inicial aislada que se ejecuta una sola vez.
    useEffect(() => {
        console.log("[ProductProvider] Componente montado. Realizando carga inicial.");
        fetchInitialProducts();
    }, [fetchInitialProducts]);

    const fetchMoreProducts = useCallback(async () => {
        if (isLoadingMore || !hasMore || !lastVisible) {
            console.log("[ProductProvider] fetchMoreProducts bloqueado:", { isLoadingMore, hasMore, lastVisible: !!lastVisible });
            return;
        }
        setIsLoadingMore(true);
        
        try {
            // Se asume que los filtros no cambian durante la paginación.
            // Para cambiar filtros, se debe llamar a fetchInitialProducts.
            const { products: newProducts, lastVisible: newLastVisible, hasMore: newHasMore } = await fetchProductsPage({ startAfterDoc: lastVisible });
            
            if (newProducts.length > 0) {
                setProducts(prev => [...prev, ...newProducts]);
                setLastVisible(newLastVisible);
            }
            setHasMore(newHasMore);

        } catch (error) {
            console.error("[ProductProvider] Error en fetchMoreProducts:", error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [isLoadingMore, hasMore, lastVisible]);
    
    // Memoización del valor del contexto para evitar re-renders innecesarios.
    // El objeto de contexto solo se recreará si una de estas dependencias cambia su valor.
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
