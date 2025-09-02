
// src/context/product-context.tsx
"use client";
import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";
import { useAuth } from "@/hooks/use-auth";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

// This provider is now simplified. It will primarily be used for CRUD operations
// from the seller's dashboard, NOT for fetching the main product list for the homepage.
// The homepage will fetch its own data to remain decoupled and robust.
export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => {
    if (!user) {
      console.error("User not authenticated to add product");
      return;
    }
    const sellerProductCollection = collection(db, `sellers/${seller.id}/products`);
    await addDoc(sellerProductCollection, {
      ...productData,
      sellerId: seller.id // Keep a denormalized sellerId for easier querying if needed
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
    // This function might need a sellerId to be efficient, otherwise it requires a collectionGroup query.
    // For now, it remains a placeholder as the main fetching logic is moved to the homepage.
    console.warn("getProductById from context is not optimized. Fetch data directly where needed.");
    return null;
  }, []);

  const value = useMemo(() => ({
    // The main lists are no longer provided here
    products: [],
    sellersWithProducts: [],
    loadingInitial: true,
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
