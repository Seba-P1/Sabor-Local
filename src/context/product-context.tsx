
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
import type { Product, Seller } from "@/types";

const PAGE_SIZE = 20;

// Definición del tipo de contexto para una mayor claridad
interface ProductContextType {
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
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};

/**
 * Función aislada y pura para obtener una página de productos.
 * No depende del estado del componente, lo que la hace estable.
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

    // Intenta con collectionGroup como la estrategia más robusta
    const productsCollection = collectionGroup(db, 'products');

    const queryConstraints: any[] = [limit(PAGE_SIZE)];
    
    // Aplicar filtros si existen
    if (category) {
        queryConstraints.push(where("category", "==", category));
    }
    if (searchQuery) {
        // Firestore no soporta búsqueda de texto nativa así.
        // El filtrado por texto se hará en el cliente tras obtener los resultados.
        console.warn("[fetchProductsPage] El filtro por 'searchQuery' se aplicará en el cliente.");
    } else {
        queryConstraints.push(where("isActive", "==", true));
    }
    
    // Aplicar paginación
    if (startAfterDoc) {
        queryConstraints.push(startAfter(startAfterDoc));
    }

    // Construir y ejecutar la consulta con fallbacks de ordenamiento
    const runQueryWithFallbacks = async () => {
        const orderTries = [
            orderBy("createdAt", "desc"),
            orderBy("__name__", "desc") // Fallback si createdAt no existe
        ];

        for (const orderConstraint of orderTries) {
            try {
                const finalQuery = query(productsCollection, ...queryConstraints, orderConstraint);
                console.log("[fetchProductsPage] Ejecutando query con orden:", orderConstraint);
                const snapshot = await getDocs(finalQuery);
                if (snapshot.docs.length > 0 || !startAfterDoc) { // Devuelve si encuentra o es la primera página
                    return snapshot;
                }
            } catch (error) {
                console.warn(`[fetchProductsPage] Falló el ordenamiento con ${JSON.stringify(orderConstraint)}. Intentando siguiente...`, error);
            }
        }
        return null; // Si todos los intentos fallan
    };

    const documentSnapshots = await runQueryWithFallbacks();

    if (!documentSnapshots) {
        console.error("[fetchProductsPage] Todas las variantes de consulta fallaron.");
        return { products: [], lastVisible: null, hasMore: false };
    }
    
    console.log(`[fetchProductsPage] Firestore devolvió ${documentSnapshots.docs.length} documentos.`);

    const sellerCache = new Map<string, Seller>();
    
    let productsWithSellers: Product[] = [];
    for (const productDoc of documentSnapshots.docs) {
        const productData = productDoc.data();
        const sellerId = productDoc.ref.parent.parent?.id;

        if (!sellerId) continue;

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
            productsWithSellers.push({
                id: productDoc.id,
                ...productData,
                seller: sellerData,
                createdAt: productData.createdAt instanceof Timestamp ? productData.createdAt : Timestamp.now()
            } as Product);
        }
    }
    
    // Filtrado por texto en el cliente (si es necesario)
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
            console.error("Error en fetchInitialProducts:", error);
            setHasMore(false);
        } finally {
            setLoadingInitial(false);
        }
    }, []);

    useEffect(() => {
        // Este efecto se ejecuta solo una vez al montar el componente.
        // No depende de ninguna función que se recree, rompiendo el bucle.
        console.log("[ProductProvider] Componente montado. Realizando carga inicial.");
        fetchInitialProducts();
    }, [fetchInitialProducts]);

    const fetchMoreProducts = useCallback(async () => {
        if (isLoadingMore || !hasMore || !lastVisible) {
            if (!hasMore) console.log("[fetchMoreProducts] No hay más productos que cargar.");
            return;
        }
        setIsLoadingMore(true);
        
        try {
            const { products: newProducts, lastVisible: newLastVisible, hasMore: newHasMore } = await fetchProductsPage({ startAfterDoc: lastVisible });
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
    }, [isLoadingMore, hasMore, lastVisible]);
    
    const getProductById = useCallback(async (id: string): Promise<Product | null> => {
        const found = products.find(p => p.id === id);
        if (found) return found;
        
        console.log(`[getProductById] Producto ${id} no encontrado en caché. Buscando en Firestore...`);

        try {
            // Se asume collectionGroup por robustez, ya que funciona para ambos casos.
            const productCollectionRef = collectionGroup(db, 'products');
            const q = query(productCollectionRef, where('__name__', 'endsWith', `/products/${id}`), limit(1));
            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                console.warn(`[getProductById] Producto ${id} no encontrado en Firestore.`);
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
                seller: {id: sellerId, ...(sellerSnap.data() as Omit<Seller, 'id'>)}
            } as Product;
            
        } catch (e) {
            console.error(`[getProductById] Error al buscar producto (${id}):`, e);
            return null;
        }
    }, [products]);

    // **Clave para la solución:**
    // Memoizamos el valor del contexto. Esto previene que el objeto `value` se
    // recree en cada render, lo que a su vez previene que todos los componentes
    // consumidores se re-rendericen innecesariamente, rompiendo así el bucle.
    const value = useMemo(() => ({
        products,
        loadingInitial,
        isLoadingMore,
        hasMore,
        fetchInitialProducts,
        fetchMoreProducts,
        getProductById,
    }), [products, loadingInitial, isLoadingMore, hasMore, fetchInitialProducts, fetchMoreProducts, getProductById]);

    return (
        <ProductContext.Provider value={value}>
            {children}
        </ProductContext.Provider>
    );
}
