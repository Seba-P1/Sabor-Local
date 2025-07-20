
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { db } from "@/lib/firebase";
import { collection, doc, addDoc, deleteDoc, updateDoc, getDoc, getDocs, onSnapshot, collectionGroup, query } from "firebase/firestore";
import { SellerContext } from "./seller-context";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const sellerContext = useContext(SellerContext);

  useEffect(() => {
    if (!sellerContext) return;
    
    const q = query(collectionGroup(db, 'products'));
    const unsubscribe = onSnapshot(q, async (querySnapshot) => {
        const productsList: Product[] = [];
        const sellerPromises = new Map<string, Promise<Seller | null>>();

        for (const productDoc of querySnapshot.docs) {
            const productData = productDoc.data() as Omit<Product, 'id' | 'seller'>;
            const sellerId = productDoc.ref.parent.parent?.id;

            if (sellerId) {
                if (!sellerPromises.has(sellerId)) {
                    sellerPromises.set(sellerId, sellerContext.getSellerById(sellerId));
                }
                
                const sellerInfo = await sellerPromises.get(sellerId);
                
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
    const sellerRef = {
      id: seller.id,
      name: seller.name,
      avatar: seller.avatar,
    };
    const productsCollectionRef = collection(db, "sellers", seller.id, "products");
    await addDoc(productsCollectionRef, { ...productData, seller: sellerRef });
  }, []);

  const removeProduct = useCallback(async (sellerId: string, productId: string) => {
    const productDocRef = doc(db, "sellers", sellerId, "products", productId);
    await deleteDoc(productDocRef);
  }, []);

  const updateProduct = useCallback(async (sellerId: string, productId: string, updatedProductData: Partial<Product>) => {
    const productDocRef = doc(db, "sellers", sellerId, "products", productId);
    await updateDoc(productDocRef, updatedProductData);
  }, []);
  
  const decreaseStock = useCallback(async (sellerId: string, productId: string, quantity: number) => {
    const productDocRef = doc(db, "sellers", sellerId, "products", productId);
    const productSnap = await getDoc(productDocRef);
    if(productSnap.exists()) {
        const currentStock = productSnap.data().stock || 0;
        await updateDoc(productDocRef, { stock: Math.max(0, currentStock - quantity) });
    }
  }, []);
  
  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    const product = products.find(p => p.id === productId);
    if(product) return product;
    return null;
  }, [products]);

  const value = useMemo(() => ({
    products,
    addProduct,
    removeProduct,
    updateProduct,
    decreaseStock,
    getProductById,
    isLoaded
  }), [products, addProduct, removeProduct, updateProduct, decreaseStock, getProductById, isLoaded]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
