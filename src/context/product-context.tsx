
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
    
    const sellersMap = new Map(allSellers.map(s => [s.id, s]));

    // Base query on the 'products' subcollection group
    let q: Query<DocumentData> = collectionGroup(db, 'products');

    // Apply filters
    const filters = [where('isActive', '==', true)];
    if (category) {
      filters.push(where('category', '==', category));
    }
    if (searchQuery) {
        // This is a basic prefix search, for more complex scenarios a dedicated search service is recommended.
        const queryLower = searchQuery.toLowerCase();
        filters.push(where('name', '>=', queryLower));
        filters.push(where('name', '<=', queryLower + '\uf8ff'));
    }
    
    // @ts-ignore
    q = query(q, ...filters);
    
    // Apply ordering and pagination
    q = query(q, orderBy('createdAt', 'desc'), limit(PRODUCTS_PER_PAGE));
    
    if (startAfterDoc) {
        q = query(q, startAfter(startAfterDoc));
    }

    const documentSnapshots = await getDocs(q);
    const lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - 1] || null;
    const newHasMore = documentSnapshots.docs.length === PRODUCTS_PER_PAGE;
    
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
                    variants: docSnap.data().variants || [],
                    createdAt: docSnap.data().createdAt || Timestamp.now(),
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
    if(allSellersLoaded && !products.length) {
      fetchInitialProducts();
    }
  }, [allSellersLoaded, products.length, fetchInitialProducts]);


  const fetchMoreProducts = useCallback(async () => {
    if (!lastVisible || !hasMore || isLoadingMore) return;

    setIsLoadingMore(true);
    const { newProducts, lastDoc, newHasMore } = await fetchProductsPage(null, null, lastVisible);
    
    setProducts(prevProducts => {
      const existingIds = new Set(prevProducts.map(p => p.id));
      const filteredNewProducts = newProducts.filter(p => !existingIds.has(p.id));
      return [...prevProducts, ...filteredNewProducts];
    });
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
        const sellerDocRef = doc(db, "sellers", sellerId);
        const sellerDoc = await getDoc(sellerDocRef);
        if (sellerDoc.exists()) {
           const seller = { id: sellerDoc.id, ...sellerDoc.data() } as Seller;
           return {
            id: productDoc.id,
            ...(productDoc.data() as Omit<Product, 'id' | 'seller'>),
             seller: seller,
             createdAt: productDoc.data().createdAt || Timestamp.now(),
           }
        }
      }
    }
    return null;
  }, [products]);

  useEffect(() => {
    if (!allSellersLoaded) return;
    const sellersWithActiveProducts = allSellers.filter(seller =>
      products.some(p => p.seller.id === seller.id && p.isActive)
    );
    setSellersWithProducts(sellersWithActiveProducts);
  }, [products, allSellers, allSellersLoaded]);


  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    isLoadingMore,
    hasMore,
    fetchInitialProducts,
    fetchMoreProducts,
    getProductById,
    isLoaded: !loadingInitial,
  }), [
    products, 
    sellersWithProducts, 
    loadingInitial, 
    isLoadingMore, 
    hasMore, 
    fetchInitialProducts,
    fetchMoreProducts,
    getProductById
  ]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
