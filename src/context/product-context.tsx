
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { db } from "@/lib/firebase";
import { 
    collection, 
    doc, 
    addDoc, 
    deleteDoc, 
    updateDoc, 
    getDoc, 
    getDocs, 
    onSnapshot, 
    collectionGroup, 
    query, 
    where, 
    documentId,
    orderBy,
    limit,
    startAfter,
    serverTimestamp,
    type DocumentSnapshot
} from "firebase/firestore";
import { SellerContext } from "./seller-context";
import { useAuth } from "@/hooks/use-auth";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

const PAGE_SIZE = 20;

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const sellerContext = useContext(SellerContext);
  const { user, loading: authLoading } = useAuth(); // Depend on auth state

  // State for pagination
  const [lastVisible, setLastVisible] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Listener for seller's own products
  useEffect(() => {
    if (!user || !sellerContext || !sellerContext.isLoaded) {
      setSellerProducts([]);
      return;
    };
    
    const q = query(collection(db, 'sellers', user.uid, 'products'), orderBy('name'));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const prods = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<Product, 'id'| 'seller'>),
            seller: { id: user.uid } // Add seller stub
        }));
        setSellerProducts(prods);
    }, (error) => {
        console.error("Error fetching seller products:", error);
    });

    return () => unsubscribe();
  }, [user, sellerContext]);

  const fetchProductsWithPagination = useCallback(async (
    startAfterDoc: DocumentSnapshot | null = null
  ) => {
      // Do not fetch if seller context is not ready
      if (!sellerContext) return { docs: [], lastDoc: null };

      const productsQuery = query(
          collectionGroup(db, 'products'),
          where('isActive', '==', true),
          orderBy('createdAt', 'desc'),
          ...(startAfterDoc ? [startAfter(startAfterDoc)] : []),
          limit(PAGE_SIZE)
      );

      const querySnapshot = await getDocs(productsQuery);
      const lastDoc = querySnapshot.docs[querySnapshot.docs.length - 1] || null;
      
      const productsData: Product[] = [];
      const sellerPromises = querySnapshot.docs.map(async (doc) => {
          const sellerId = doc.ref.parent.parent?.id;
          if (sellerId) {
              const seller = await sellerContext.getSellerById(sellerId);
              if (seller) {
                  productsData.push({
                      id: doc.id,
                      ...(doc.data() as Omit<Product, 'id' | 'seller'>),
                      seller: {
                          id: seller.id,
                          name: seller.name,
                          avatar: seller.avatar
                      },
                      variants: doc.data().variants || []
                  });
              }
          }
      });
      
      await Promise.all(sellerPromises);
      return { docs: productsData, lastDoc: lastDoc };

  }, [sellerContext]);

  const fetchInitialProducts = useCallback(async () => {
    // This function must run for all users (logged in or not)
    // as soon as auth state is resolved.
    if (authLoading || !sellerContext) {
        return;
    };

    setLoadingInitial(true);
    setHasMore(true);
    setLastVisible(null);

    const { docs, lastDoc } = await fetchProductsWithPagination();
    
    setProducts(docs);
    setLastVisible(lastDoc);
    setHasMore(docs.length === PAGE_SIZE);
    setLoadingInitial(false);
    setIsLoaded(true); // Mark initial load as complete
  }, [fetchProductsWithPagination, authLoading, sellerContext]);
  
  const fetchMoreProducts = useCallback(async () => {
    if (loadingMore || !hasMore || !lastVisible) return;
    
    setLoadingMore(true);
    const { docs, lastDoc } = await fetchProductsWithPagination(lastVisible);
    
    setProducts(prev => [...prev, ...docs]);
    setLastVisible(lastDoc);
    setHasMore(docs.length === PAGE_SIZE);
    setLoadingMore(false);
  }, [loadingMore, hasMore, lastVisible, fetchProductsWithPagination]);

  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller' | 'createdAt'>, seller: Seller) => {
    const productsCollectionRef = collection(db, "sellers", seller.id, "products");
    await addDoc(productsCollectionRef, {
        ...productData,
        createdAt: serverTimestamp()
    });
  }, []);

  const removeProduct = useCallback(async (sellerId: string, productId: string) => {
    const productDocRef = doc(db, "sellers", sellerId, "products", productId);
    await deleteDoc(productDocRef);
  }, []);

  const updateProduct = useCallback(async (sellerId: string, productId: string, updatedProductData: Partial<Product>) => {
    const productDocRef = doc(db, "sellers", sellerId, "products", productId);
    await updateDoc(productDocRef, updatedProductData);
  }, []);
  
  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    const existingProduct = products.find(p => p.id === productId);
    if(existingProduct) return existingProduct;

    const q = query(collectionGroup(db, 'products'), where(documentId(), '==', productId));
    
    try {
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
            const productDoc = snapshot.docs[0];
            const productData = productDoc.data() as Omit<Product, 'id' | 'seller'>;
            const sellerId = productDoc.ref.parent.parent?.id;

            if (sellerContext && sellerId) {
                const sellerInfo = await sellerContext.getSellerById(sellerId);
                if (sellerInfo) {
                    const fullProduct = {
                        ...productData,
                        id: productDoc.id,
                        seller: {
                            id: sellerInfo.id,
                            name: sellerInfo.name,
                            avatar: sellerInfo.avatar
                        },
                        variants: productData.variants || [],
                    };
                    // Add to cache
                    setProducts(prev => {
                        if (prev.find(p => p.id === productId)) return prev;
                        return [...prev, fullProduct];
                    })
                    return fullProduct;
                }
            }
        }
    } catch(e) {
        console.error("Error fetching product by ID:", e)
    }

    return null;
  }, [products, sellerContext]);

  const getProductsBySeller = useCallback(async (sellerId: string): Promise<Product[]> => {
    const q = query(collection(db, "sellers", sellerId, "products"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as Omit<Product, 'id'| 'seller'>),
        seller: { id: sellerId }
    }));
  }, []);

  const value = useMemo(() => ({
    products,
    sellerProducts,
    lastVisible,
    hasMore,
    loadingInitial,
    loadingMore,
    addProduct,
    removeProduct,
    updateProduct,
    getProductById,
    getProductsBySeller,
    fetchInitialProducts,
    fetchMoreProducts,
    isLoaded
  }), [
      products, 
      sellerProducts,
      lastVisible,
      hasMore,
      loadingInitial,
      loadingMore,
      addProduct, 
      removeProduct, 
      updateProduct, 
      getProductById, 
      getProductsBySeller,
      fetchInitialProducts,
      fetchMoreProducts,
      isLoaded
    ]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
