
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { db } from "@/lib/firebase";
import { 
    collectionGroup, 
    query, 
    where, 
    getDocs,
    getDoc,
    doc,
    orderBy,
    limit,
    startAfter,
    Query,
    DocumentData,
    QueryDocumentSnapshot,
    Timestamp,
    and,
    or,
} from "firebase/firestore";
import { useSellers } from "@/hooks/use-sellers";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

const PRODUCTS_PER_PAGE = 20;

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const { sellers: allSellers, isLoaded: allSellersLoaded } = useSellers();

  const fetchProductsPage = useCallback(async (
    searchQuery: string | null = null,
    category: string | null = null,
    startAfterDoc: QueryDocumentSnapshot<DocumentData> | null = null
  ) => {
    if (!allSellersLoaded) return { newProducts: [], lastDoc: null, newHasMore: true };

    let baseQuery: Query<DocumentData> = query(
      collectionGroup(db, 'products'),
      orderBy('createdAt', 'desc'),
      limit(PRODUCTS_PER_PAGE)
    );

    // Build filter conditions
    const filters = [];
    if (category) {
      filters.push(where('category', '==', category));
    }
    if (searchQuery) {
        const queryLower = searchQuery.toLowerCase();
        // Firestore doesn't support full-text search, so we can only query for exact matches or prefixes.
        // This is a limitation. For a real app, a dedicated search service like Algolia or Typesense is needed.
        // Here, we'll search by category as a proxy.
        filters.push(where('category', '>=', queryLower), where('category', '<=', queryLower + '\uf8ff'));
    }

    if (filters.length > 0) {
        // @ts-ignore
        baseQuery = query(collectionGroup(db, 'products'), ...filters, orderBy('createdAt', 'desc'), limit(PRODUCTS_PER_PAGE));
    } else {
        baseQuery = query(collectionGroup(db, 'products'), where('isActive', '==', true), orderBy('createdAt', 'desc'), limit(PRODUCTS_PER_PAGE));
    }

    if (startAfterDoc) {
        baseQuery = query(baseQuery, startAfter(startAfterDoc));
    }

    const documentSnapshots = await getDocs(baseQuery);
    const lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - 1] || null;
    const newHasMore = documentSnapshots.docs.length === PRODUCTS_PER_PAGE;
    
    const sellersMap = new Map(allSellers.map(s => [s.id, s]));
    const newProducts: Product[] = [];

    documentSnapshots.forEach(docSnap => {
        const sellerId = docSnap.ref.parent.parent?.id;
        if (sellerId) {
            const seller = sellersMap.get(sellerId);
            if (seller) {
                newProducts.push({
                    id: docSnap.id,
                    ...(docSnap.data() as Omit<Product, 'id' | 'seller'>),
                    seller: seller,
                    variants: docSnap.data().variants || []
                });
            }
        }
    });

    return { newProducts, lastDoc, newHasMore };
  }, [allSellers, allSellersLoaded]);


  const fetchInitialProducts = useCallback(async (searchQuery: string | null = null, category: string | null = null) => {
    setLoadingInitial(true);
    setProducts([]);
    const { newProducts, lastDoc, newHasMore } = await fetchProductsPage(searchQuery, category, null);
    setProducts(newProducts);
    setLastVisible(lastDoc);
    setHasMore(newHasMore);
    setLoadingInitial(false);
  }, [fetchProductsPage]);
  
  useEffect(() => {
    // Load initial products when context is ready
    if(allSellersLoaded) {
      fetchInitialProducts();
    }
  }, [allSellersLoaded, fetchInitialProducts]);


  const fetchMoreProducts = useCallback(async () => {
    if (!lastVisible || !hasMore || isLoadingMore) return;

    setIsLoadingMore(true);
    const { newProducts, lastDoc, newHasMore } = await fetchProductsPage(null, null, lastVisible);
    
    setProducts(prevProducts => [...prevProducts, ...newProducts]);
    setLastVisible(lastDoc);
    setHasMore(newHasMore);
    setIsLoadingMore(false);
  }, [lastVisible, hasMore, isLoadingMore, fetchProductsPage]);
  
  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    const cachedProduct = products.find(p => p.id === productId);
    if(cachedProduct) return cachedProduct;
    
    const q = query(collectionGroup(db, 'products'), where('__name__', '==', `products/${productId}`));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const productDoc = snapshot.docs[0];
      const sellerId = productDoc.ref.parent.parent?.id;
      if (sellerId) {
        const sellerDoc = await getDoc(doc(db, "sellers", sellerId));
        if (sellerDoc.exists()) {
          const seller = sellerDoc.data() as Seller;
           return {
            id: productDoc.id,
            ...(productDoc.data() as Omit<Product, 'id' | 'seller'>),
             seller: seller
           }
        }
      }
    }
    return null;
  }, [products]);


  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    isLoadingMore,
    hasMore,
    fetchMoreProducts,
    fetchInitialProducts,
    getProductById,
    isLoaded: !loadingInitial,
  }), [
    products, 
    sellersWithProducts, 
    loadingInitial, 
    isLoadingMore, 
    hasMore, 
    fetchMoreProducts,
    fetchInitialProducts,
    getProductById
  ]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
