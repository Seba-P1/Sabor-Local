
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
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";
import { useUser } from "@/hooks/use-user";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useUser();
  const [isLoaded, setIsLoaded] = useState(false);
  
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
    // This function is now "public-safe". It performs direct reads without
    // relying on other contexts that might be user-specific.
    if (!sellerId || !productId) {
        console.error("getProductById: sellerId and productId must be provided.");
        return null;
    }
    try {
        const productRef = doc(db, `sellers/${sellerId}/products`, productId);
        const sellerRef = doc(db, "sellers", sellerId);

        // Fetch both documents in parallel for efficiency
        const [productDoc, sellerDoc] = await Promise.all([
            getDoc(productRef),
            getDoc(sellerRef)
        ]);
        
        if (!productDoc.exists()) {
            console.warn(`getProductById: Product with ID ${productId} not found in seller ${sellerId} subcollection.`);
            return null;
        }
        
        if (!sellerDoc.exists()) {
            console.warn(`getProductById: Seller with ID ${sellerId} not found for product ${productId}.`);
            // We can still return the product but the seller part will be incomplete.
            // For consistency, we'll return null as a valid product needs a valid seller.
            return null;
        }

        const sellerData = { id: sellerDoc.id, ...sellerDoc.data() } as Seller;
        return { id: productDoc.id, ...productDoc.data(), seller: sellerData } as Product;

    } catch (error) {
        console.error(`Error in getProductById for product ${productId}:`, error);
        return null;
    }
  }, []);

  const value = useMemo(() => ({
    addProduct,
    updateProduct,
    removeProduct,
    getProductById,
    isLoaded
  }), [addProduct, updateProduct, removeProduct, getProductById, isLoaded]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
