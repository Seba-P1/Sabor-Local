
"use client";

import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from "react";
import {
  getFirestore,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  collectionGroup,
  query,
  where,
  getDocs,
  Timestamp,
  onSnapshot,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";
import { useAuth } from "@/hooks/use-auth";
import { useSellers } from "@/hooks/use-sellers";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { getSellerById } = useSellers();
  
  useEffect(() => {
    // This is intentionally left blank. Product loading is now on-demand.
    setIsLoaded(true);
  }, []);

  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller' | 'createdAt'>, seller: Seller) => {
    if (!user) {
      console.error("User not authenticated to add product");
      return;
    }
    const sellerProductCollection = collection(db, `sellers/${seller.id}/products`);
    await addDoc(sellerProductCollection, {
      ...productData,
      createdAt: Timestamp.now(),
    });
  }, [user]);

  const updateProduct = useCallback(async (sellerId: string, productId: string, productData: Partial<Product>) => {
    if (!user) {
      console.error("User not authenticated to update product");
      return;
    }
    const productRef = doc(db, `sellers/${sellerId}/products`, productId);
    await updateDoc(productRef, productData);
  }, [user]);

  const removeProduct = useCallback(async (sellerId: string, productId: string) => {
    if (!user) {
      console.error("User not authenticated to remove product");
      return;
    }
    const productRef = doc(db, `sellers/${sellerId}/products`, productId);
    await deleteDoc(productRef);
  }, [user]);
  
  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    const q = query(collectionGroup(db, 'products'), where('__name__', 'ends with', `/${productId}`));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
        console.warn(`getProductById: Product with ID ${productId} not found in any seller's subcollection.`);
        return null;
    }

    const productDoc = snapshot.docs[0];
    const sellerId = productDoc.ref.parent.parent?.id;

    if (!sellerId) return null;
    
    const seller = await getSellerById(sellerId);
    if (!seller) {
        console.warn(`getProductById: Seller with ID ${sellerId} not found for product ${productId}.`);
        return null;
    }

    return { id: productDoc.id, ...productDoc.data(), seller: seller } as Product;
  }, [getSellerById]);

  const value = useMemo(() => ({
    products,
    addProduct,
    updateProduct,
    removeProduct,
    getProductById,
    isLoaded
  }), [products, addProduct, updateProduct, removeProduct, getProductById, isLoaded]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
