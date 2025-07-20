
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { db } from "@/lib/firebase";
import { collection, doc, addDoc, deleteDoc, updateDoc, getDoc, getDocs, onSnapshot, collectionGroup, query, where } from "firebase/firestore";
import { SellerContext } from "./seller-context";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const sellerContext = useContext(SellerContext);

  useEffect(() => {
    if (!sellerContext || !sellerContext.isLoaded) return;
    
    const q = query(collectionGroup(db, 'products'));
    const unsubscribe = onSnapshot(q, async (querySnapshot) => {
        const productsList: Product[] = [];
        const sellerMap = new Map<string, Seller>();

        for (const productDoc of querySnapshot.docs) {
            const productData = productDoc.data() as Omit<Product, 'id' | 'seller'>;
            const sellerId = productDoc.ref.parent.parent?.id;

            if (sellerId) {
                let sellerInfo = sellerMap.get(sellerId);
                if (!sellerInfo) {
                    sellerInfo = await sellerContext.getSellerById(sellerId);
                    if (sellerInfo) {
                        sellerMap.set(sellerId, sellerInfo);
                    }
                }
                
                if (sellerInfo) {
                    productsList.push({
                        ...productData,
                        id: productDoc.id,
                        seller: {
                            id: sellerInfo.id,
                            name: sellerInfo.name,
                            avatar: sellerInfo.avatar
                        }
                    });
                }
            }
        }
        setProducts(productsList);
        setIsLoaded(true);
    });

    return () => unsubscribe();
  }, [sellerContext]);

  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => {
    const productsCollectionRef = collection(db, "sellers", seller.id, "products");
    await addDoc(productsCollectionRef, productData);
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
    // This is inefficient and will be slow with many products.
    // A better approach would be to query Firestore directly if not found in local state.
    const product = products.find(p => p.id === productId);
    if(product) return product;

    // Fallback to a direct query if not in the list (might happen with stale data)
    const q = query(collectionGroup(db, 'products'), where('__name__', '==', productId));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
        const productDoc = snapshot.docs[0];
        const productData = productDoc.data() as Omit<Product, 'id' | 'seller'>;
        const sellerId = productDoc.ref.parent.parent?.id;
        if(sellerContext && sellerId){
             const sellerInfo = await sellerContext.getSellerById(sellerId);
              if (sellerInfo) {
                    return {
                        ...productData,
                        id: productDoc.id,
                        seller: {
                            id: sellerInfo.id,
                            name: sellerInfo.name,
                            avatar: sellerInfo.avatar
                        }
                    };
                }
        }
    }

    return null;
  }, [products, sellerContext]);

  const value = useMemo(() => ({
    products,
    addProduct,
    removeProduct,
    updateProduct,
    getProductById,
    isLoaded
  }), [products, addProduct, removeProduct, updateProduct, getProductById, isLoaded]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
