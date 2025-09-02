
"use client";

import React, { createContext, useContext, useState, useMemo, useCallback } from "react";
import {
  getFirestore,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";
import { useAuth } from "@/hooks/use-auth";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => {
    if (!user) {
      console.error("User not authenticated to add product");
      return;
    }
    const sellerProductCollection = collection(db, `sellers/${seller.id}/products`);
    const docRef = await addDoc(sellerProductCollection, {
      ...productData,
      sellerId: seller.id 
    });
    // This is a local update; a full re-fetch might be better for consistency.
    // For now, we assume the component will handle its own data refresh.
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
    // This function is problematic as it doesn't know the sellerId.
    // A collectionGroup query would be needed, which is inefficient for a single doc.
    // It's better for components to fetch the full product data if they need it.
    console.warn("getProductById from context is not optimized. Fetch data directly where needed.");
    return null;
  }, []);

  const value = useMemo(() => ({
    // The main list of products is no longer provided by this context.
    // Pages/components should fetch their own data.
    products: [], 
    sellersWithProducts: [],
    loadingInitial: false,
    error: null,
    addProduct,
    updateProduct,
    removeProduct,
    getProductById
  }), [addProduct, updateProduct, removeProduct, getProductById]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
