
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
import { useUser } from "@/hooks/use-user";
import { useSellers } from "@/hooks/use-sellers";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useUser();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { getSellerById } = useSellers();
  
  useEffect(() => {
    setIsLoaded(true);
  }, []);

  const addProduct = useCallback(async (sellerId: string, productData: Omit<Product, 'id' | 'seller' | 'createdAt'>) => {
    if (!user) {
      console.error("User not authenticated to add product");
      return;
    }
    const sellerProductCollection = collection(db, `sellers/${sellerId}/products`);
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
  
  const getProductById = useCallback(async (sellerId: string, productId: string): Promise<Product | null> => {
    const productRef = doc(db, `sellers/${sellerId}/products`, productId);
    const productDoc = await getDoc(productRef);
    
    if (!productDoc.exists()) {
        console.warn(`getProductById: Product with ID ${productId} not found in seller ${sellerId} subcollection.`);
        return null;
    }
    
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

    