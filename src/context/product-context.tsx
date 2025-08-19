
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
    serverTimestamp,
} from "firebase/firestore";
import { useSellers } from "@/hooks/use-sellers";
import { useAuth } from "@/hooks/use-auth";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const { sellers, isLoaded: sellersLoaded } = useSellers();
  const { user } = useAuth();
  
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  // Real-time listener for all active products for the main page
  useEffect(() => {
    // Wait until sellers are loaded to prevent race conditions
    if (!sellersLoaded) {
      console.log("ProductProvider: Waiting for sellers to load...");
      return;
    };
    
    console.log("ProductProvider: Sellers loaded. Setting up active products listener.");

    const q = query(
        collectionGroup(db, 'products'),
        where('isActive', '==', true),
        orderBy('createdAt', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        if (querySnapshot.empty) {
            console.warn("⚠️ No hay productos activos en Firestore.");
            setProducts([]);
            setLoadingInitial(false);
            setIsLoaded(true);
            return;
        }

        const sellersMap = new Map(sellers.map(s => [s.id, s]));
        console.log(`ProductProvider: Loaded ${querySnapshot.size} active products from Firestore.`);
        
        const productsData: Product[] = querySnapshot.docs.map(doc => {
            const sellerId = doc.ref.parent.parent?.id;
            const seller = sellerId ? sellersMap.get(sellerId) : undefined;
            
            if (seller) {
              const productData = {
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
              console.log(`  -> Loaded Product: {id: ${productData.id}, name: "${productData.name}", isActive: ${productData.isActive}, sellerId: "${seller.id}"}`);
              return productData;
            }
            console.warn(`ProductProvider: Product ${doc.id} is missing a valid seller (${sellerId}). It will be excluded.`);
            return null;
        }).filter((p): p is Product => p !== null && !!p.seller?.id);

        setProducts(productsData);
        setLoadingInitial(false);
        setIsLoaded(true);

    }, (error) => {
        console.error("ProductProvider: Error fetching active products:", error);
        setLoadingInitial(false);
        setIsLoaded(true);
    });

    return () => unsubscribe();
  }, [sellersLoaded, sellers]);


  // Real-time listener for the products of the currently logged-in seller for their dashboard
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
        console.error("ProductProvider: Error fetching seller-specific products:", error);
    });

    return () => unsubscribe();
  }, [user, sellersLoaded, sellers]);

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
    const q = query(
      collection(db, "sellers", sellerId, "products"),
      where('isActive', '==', true)
    );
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
    loadingInitial,
    addProduct,
    removeProduct,
    updateProduct,
    getProductById,
    getProductsBySeller,
    isLoaded
  }), [
      products, 
      sellerProducts,
      loadingInitial,
      addProduct, 
      removeProduct, 
      updateProduct, 
      getProductById, 
      getProductsBySeller,
      isLoaded
    ]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
