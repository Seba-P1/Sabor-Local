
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
  const { sellers, isLoaded: sellersLoaded } = useContext(SellerContext)!;
  const { user, loading: authLoading } = useAuth();

  const [lastVisible, setLastVisible] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!user || !sellersLoaded) {
      setSellerProducts([]);
      return;
    };
    
    const seller = sellers.find(s => s.id === user.uid);
    if (!seller) return;

    const q = query(collection(db, 'sellers', user.uid, 'products'), orderBy('name'));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const prods = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<Product, 'id'| 'seller'>),
            seller: { id: seller.id, name: seller.name, avatar: seller.avatar }
        }));
        setSellerProducts(prods);
    }, (error) => {
        console.error("Error fetching seller products:", error);
    });

    return () => unsubscribe();
  }, [user, sellersLoaded, sellers]);

  const fetchProductsWithPagination = useCallback(async (
    sellersMap: Map<string, Seller>,
    startAfterDoc: DocumentSnapshot | null = null
  ) => {
      const productsQuery = query(
          collectionGroup(db, 'products'),
          where('isActive', '==', true),
          orderBy('createdAt', 'desc'),
          ...(startAfterDoc ? [startAfter(startAfterDoc)] : []),
          limit(PAGE_SIZE)
      );

      const querySnapshot = await getDocs(productsQuery);
      const newLastVisible = querySnapshot.docs[querySnapshot.docs.length - 1] || null;

      const productsData: Product[] = querySnapshot.docs.map(doc => {
          const sellerId = doc.ref.parent.parent?.id;
          const seller = sellerId ? sellersMap.get(sellerId) : undefined;
          
          if (seller) {
              return {
                  id: doc.id,
                  ...(doc.data() as Omit<Product, 'id' | 'seller'>),
                  seller: {
                      id: seller.id,
                      name: seller.name,
                      avatar: seller.avatar,
                      sellerType: seller.sellerType,
                  },
                  variants: doc.data().variants || []
              };
          }
          console.warn(`Product ${doc.id} has no matching seller with ID: ${sellerId}. It will be excluded.`);
          return null;
      }).filter((p): p is Product => p !== null && !!p.seller?.id);
      
      return { docs: productsData, lastDoc: newLastVisible };
  }, []);

  const fetchInitialProducts = useCallback(async () => {
    if (authLoading || !sellersLoaded) return;
    
    setLoadingInitial(true);
    setHasMore(true);
    
    const sellersMap = new Map(sellers.map(s => [s.id, s]));
    const { docs, lastDoc } = await fetchProductsWithPagination(sellersMap, null);
    
    setProducts(docs);
    setLastVisible(lastDoc);
    setHasMore(docs.length === PAGE_SIZE);
    setLoadingInitial(false);
    setIsLoaded(true);
  }, [fetchProductsWithPagination, authLoading, sellersLoaded, sellers]);
  
  const fetchMoreProducts = useCallback(async () => {
    if (loadingMore || !hasMore || !lastVisible || !sellersLoaded) return;
    
    setLoadingMore(true);
    const sellersMap = new Map(sellers.map(s => [s.id, s]));
    const { docs, lastDoc } = await fetchProductsWithPagination(sellersMap, lastVisible);
    
    setProducts(prev => [...prev, ...docs]);
    setLastVisible(lastDoc);
    setHasMore(docs.length === PAGE_SIZE);
    setLoadingMore(false);
  }, [loadingMore, hasMore, lastVisible, fetchProductsWithPagination, sellersLoaded, sellers]);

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
    const allProducts = [...products, ...sellerProducts];
    const existingProduct = allProducts.find(p => p.id === productId);
    if(existingProduct) return existingProduct;

    const q = query(collectionGroup(db, 'products'), where(documentId(), '==', productId));
    
    try {
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
            const productDoc = snapshot.docs[0];
            const productData = productDoc.data() as Omit<Product, 'id' | 'seller'>;
            const sellerId = productDoc.ref.parent.parent?.id;

            if (sellersLoaded && sellerId) {
                const seller = sellers.find(s => s.id === sellerId);
                if (seller) {
                    const fullProduct = {
                        ...productData,
                        id: productDoc.id,
                        seller: {
                            id: seller.id,
                            name: seller.name,
                            avatar: seller.avatar,
                            sellerType: seller.sellerType,
                        },
                        variants: productData.variants || [],
                    };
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
  }, [products, sellerProducts, sellersLoaded, sellers]);

  const getProductsBySeller = useCallback(async (sellerId: string): Promise<Product[]> => {
    const q = query(collection(db, "sellers", sellerId, "products"));
    const snapshot = await getDocs(q);
    const seller = sellers.find(s => s.id === sellerId);
    if (!seller) return [];
    
    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as Omit<Product, 'id'| 'seller'>),
        seller: { 
            id: seller.id, 
            name: seller.name, 
            avatar: seller.avatar, 
            sellerType: seller.sellerType 
        }
    }));
  }, [sellers]);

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
