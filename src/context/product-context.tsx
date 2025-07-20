
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { db } from "@/lib/firebase";
import { collection, doc, addDoc, deleteDoc, updateDoc, getDoc, getDocs, onSnapshot } from "firebase/firestore";
import { SellerContext } from "./seller-context";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const sellerContext = useContext(SellerContext);

  useEffect(() => {
    if (!sellerContext || !sellerContext.isLoaded) return;
    
    // Listener for all products in the 'products' subcollections of all sellers
    const unsubscribe = onSnapshot(collection(db, "sellers"), (snapshot) => {
        const allProducts: Product[] = [];
        snapshot.forEach(sellerDoc => {
            const sellerId = sellerDoc.id;
            const productsCollectionRef = collection(db, "sellers", sellerId, "products");
            onSnapshot(productsCollectionRef, (productsSnapshot) => {
                productsSnapshot.forEach(productDoc => {
                     const productData = productDoc.data() as Omit<Product, 'id'>;
                     allProducts.push({
                         ...productData,
                         id: productDoc.id,
                     });
                });
                // This will cause re-renders, might need optimization for many sellers
                setProducts(currentProducts => {
                    const otherSellerProducts = currentProducts.filter(p => p.seller.id !== sellerId);
                    const newSellerProducts = allProducts.filter(p => p.seller.id === sellerId);
                    return [...otherSellerProducts, ...newSellerProducts];
                });
            });
        });
        setIsLoaded(true);
    });

    return () => unsubscribe();

  }, [sellerContext]);


  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => {
    const productsCollectionRef = collection(db, "sellers", seller.id, "products");
    await addDoc(productsCollectionRef, { ...productData, seller: { id: seller.id } });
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
      for(const p of products) {
        if(p.id === productId) {
          if (!p.seller.name && sellerContext) {
            const fullSeller = await sellerContext.getSellerById(p.seller.id);
            if(fullSeller) return { ...p, seller: fullSeller };
          }
          return p;
        }
      }
      // Fallback to query if not in local state (less likely with listener)
      // This part is complex because we don't know the sellerId.
      // A global products collection would simplify this lookup.
      // For now, rely on the populated `products` state.
      return null;
  }, [products, sellerContext]);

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
