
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

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

const PRODUCTS_PER_PAGE = 20;

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const fetchProductsPage = useCallback(async (
    searchQuery: string | null = null,
    category: string | null = null,
    startAfterDoc: QueryDocumentSnapshot<DocumentData> | null = null
  ) => {
    console.log(`[fetchProductsPage] Fetching with filters: searchQuery=${searchQuery}, category=${category}, startAfterDoc=${!!startAfterDoc}`);

    try {
        let productQuery: Query<DocumentData> = collectionGroup(db, 'products');
        
        const filters = [where('isActive', '==', true)];
        if (category) {
            filters.push(where('category', '==', category));
        }
        if (searchQuery) {
            const queryLower = searchQuery.toLowerCase();
            filters.push(where('name', '>=', queryLower));
            filters.push(where('name', '<=', queryLower + '\uf8ff'));
        }
        
        // @ts-ignore
        productQuery = query(productQuery, ...filters, orderBy('createdAt', 'desc'), limit(PRODUCTS_PER_PAGE));
        
        if (startAfterDoc) {
            productQuery = query(productQuery, startAfter(startAfterDoc));
        }

        const documentSnapshots = await getDocs(productQuery);
        console.log(`[fetchProductsPage] Firestore returned ${documentSnapshots.docs.length} documents.`);

        const lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - 1] || null;
        const newHasMore = documentSnapshots.docs.length === PRODUCTS_PER_PAGE;
        
        const newProductsPromises = documentSnapshots.docs.map(async (productDoc) => {
            const sellerId = productDoc.ref.parent.parent?.id;
            if (!sellerId) return null;

            const sellerRef = doc(db, 'sellers', sellerId);
            const sellerSnap = await getDoc(sellerRef);

            if (sellerSnap.exists()) {
                const sellerData = sellerSnap.data() as Omit<Seller, 'id'>;
                return {
                    id: productDoc.id,
                    ...(productDoc.data() as Omit<Product, 'id' | 'seller'>),
                    seller: { id: sellerId, ...sellerData },
                    createdAt: productDoc.data().createdAt || Timestamp.now(),
                } as Product;
            }
            return null;
        });

        const newProducts = (await Promise.all(newProductsPromises)).filter((p): p is Product => p !== null);

        return { newProducts, lastDoc, newHasMore };

    } catch (error) {
        console.error("[fetchProductsPage] Error fetching products:", error);
        return { newProducts: [], lastDoc: null, newHasMore: false };
    }
  }, []);

  const fetchInitialProducts = useCallback(async (searchQuery: string | null = null, category: string | null = null) => {
    setLoadingInitial(true);
    setHasMore(true);
    setLastVisible(null);

    const { newProducts, lastDoc, newHasMore } = await fetchProductsPage(searchQuery, category, null);
    
    setProducts(newProducts);
    setLastVisible(lastDoc);
    setHasMore(newHasMore);
    setLoadingInitial(false);
  }, [fetchProductsPage]);
  
  useEffect(() => {
    // This effect runs only once on mount to fetch the very first page.
    fetchInitialProducts();
  }, []); // Empty dependency array ensures it runs only once.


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
    
    // This is a fallback query for when the product is not in the cached list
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
    // This logic creates the list of sellers to display based on the currently loaded products.
    const sellersMap = new Map<string, Seller>();
    products.forEach(p => {
        if (!sellersMap.has(p.seller.id)) {
            sellersMap.set(p.seller.id, p.seller);
        }
    });
    setSellersWithProducts(Array.from(sellersMap.values()));
  }, [products]);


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
