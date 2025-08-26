
'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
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
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Product, ProductContextType, Seller } from '@/types';

const PAGE_SIZE = 20;

// This function is now independent of the component's state and hooks.
const fetchProductsPage = async (
  startAfterDoc: QueryDocumentSnapshot<DocumentData> | null
): Promise<{
  products: Omit<Product, 'seller'>[];
  lastVisible: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> => {
  console.log(
    `[fetchProductsPage] Iniciando fetch. ${
      startAfterDoc ? `After: ${startAfterDoc.id}` : 'Initial Page'
    }`
  );

  const productsCollection = collectionGroup(db, 'products');

  let finalQuery: Query<DocumentData> = query(
    productsCollection,
    where('isActive', '==', true),
    orderBy('createdAt', 'desc'),
    limit(PAGE_SIZE)
  );

  if (startAfterDoc) {
    finalQuery = query(finalQuery, startAfter(startAfterDoc));
  }

  try {
    const documentSnapshots = await getDocs(finalQuery);
    console.log(
      `[fetchProductsPage] Firestore devolvió ${documentSnapshots.docs.length} documentos.`
    );

    const products = documentSnapshots.docs.map((doc) => {
      const data = doc.data();
      // Temporarily cast, seller will be added later
      return {
        ...data,
        id: doc.id,
        sellerId: doc.ref.parent.parent?.id, // Store sellerId for later lookup
      } as Omit<Product, 'seller'> & { sellerId: string };
    });

    const lastVisible =
      documentSnapshots.docs.length > 0
        ? documentSnapshots.docs[documentSnapshots.docs.length - 1]
        : null;

    return {
      products,
      lastVisible,
      hasMore: documentSnapshots.docs.length === PAGE_SIZE,
    };
  } catch (error: any) {
    console.error('[fetchProductsPage] ERROR en la consulta a Firestore:', error);
    // Provide a link to create the index if that's the error
    if (error.code === 'failed-precondition') {
      console.error(
        'Este error usualmente significa que necesitas un índice compuesto en Firestore. Revisa la consola de Firebase para ver el link de creación.'
      );
    }
    return { products: [], lastVisible: null, hasMore: false };
  }
};

const fetchSellersForProducts = async (
  products: (Omit<Product, 'seller'> & { sellerId: string })[]
): Promise<Map<string, Seller>> => {
  const sellerIds = [...new Set(products.map((p) => p.sellerId).filter(Boolean))];
  const sellersMap = new Map<string, Seller>();

  if (sellerIds.length === 0) return sellersMap;

  try {
    const sellerQuery = query(
      collection(db, 'sellers'),
      where('id', 'in', sellerIds)
    );
    const sellerSnapshots = await getDocs(sellerQuery);
    sellerSnapshots.forEach((doc) => {
      sellersMap.set(doc.id, { id: doc.id, ...doc.data() } as Seller);
    });
  } catch (error) {
    console.error('Error fetching sellers:', error);
  }

  return sellersMap;
};

// Exporting the context so other components can consume it.
export const ProductContext = createContext<ProductContextType | undefined>(
  undefined
);

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts debe ser usado dentro de un ProductProvider');
  }
  return context;
};

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] =
    useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAndSetProducts = useCallback(
    async (
      startDoc: QueryDocumentSnapshot<DocumentData> | null,
      isInitialLoad: boolean
    ) => {
      if (isInitialLoad) {
        setLoadingInitial(true);
        setProducts([]); // Clear old products on a fresh load
      } else {
        setIsLoadingMore(true);
      }
      setError(null);

      try {
        const {
          products: fetchedProducts,
          lastVisible: newLastVisible,
          hasMore: newHasMore,
        } = await fetchProductsPage(startDoc);

        if (fetchedProducts.length > 0) {
          const sellersMap = await fetchSellersForProducts(fetchedProducts);
          const productsWithSellers = fetchedProducts
            .map((p) => {
              const seller = sellersMap.get(p.sellerId);
              if (!seller) {
                console.warn(`Vendedor no encontrado para producto ${p.id}`);
                return null;
              }
              return { ...p, seller } as Product;
            })
            .filter((p): p is Product => p !== null);

          setProducts((prev) =>
            isInitialLoad ? productsWithSellers : [...prev, ...productsWithSellers]
          );
        } else if (isInitialLoad) {
            setProducts([]);
        }

        setLastVisible(newLastVisible);
        setHasMore(newHasMore);
      } catch (err: any) {
        setError(err.message);
        console.error('Error in fetchAndSetProducts:', err);
      } finally {
        if (isInitialLoad) {
          setLoadingInitial(false);
        } else {
          setIsLoadingMore(false);
        }
      }
    },
    []
  );

  const fetchInitialProducts = useCallback(() => {
    fetchAndSetProducts(null, true);
  }, [fetchAndSetProducts]);

  const fetchMoreProducts = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    await fetchAndSetProducts(lastVisible, false);
  }, [isLoadingMore, hasMore, lastVisible, fetchAndSetProducts]);

  useEffect(() => {
    console.log('[ProductProvider] Componente montado. Realizando carga inicial.');
    fetchInitialProducts();
  }, [fetchInitialProducts]);

  const value = useMemo(
    () => ({
      products,
      loadingInitial,
      isLoadingMore,
      hasMore,
      error,
      fetchMoreProducts,
      fetchInitialProducts,
    }),
    [
      products,
      loadingInitial,
      isLoadingMore,
      hasMore,
      error,
      fetchMoreProducts,
      fetchInitialProducts,
    ]
  );

  return (
    <ProductContext.Provider value={value}>{children}</ProductContext.Provider>
  );
}
