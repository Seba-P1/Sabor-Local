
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
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";
import { useAuth } from "@/hooks/use-auth";
import { useSellers } from "./use-sellers"; // Import useSellers hook

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller' | 'createdAt'>, seller: Seller) => {
    if (!user) {
      console.error("User not authenticated to add product");
      return;
    }
    // Firestore security rules should ensure only the seller can write to their own subcollection.
    const sellerProductCollection = collection(db, `sellers/${seller.id}/products`);
    const docRef = await addDoc(sellerProductCollection, {
      ...productData,
      createdAt: Timestamp.now(), // Use server-side timestamp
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
    
    // Fetch the seller document to enrich the product
    const sellerRef = doc(db, "sellers", sellerId);
    const sellerSnap = await getDoc(sellerRef);
    
    if (!sellerSnap.exists()) {
        console.warn(`getProductById: Seller with ID ${sellerId} not found for product ${productId}.`);
        return null;
    }

    const sellerData = { id: sellerSnap.id, ...sellerSnap.data() } as Seller;
    return { id: productDoc.id, ...productDoc.data(), seller: sellerData } as Product;

  }, []);

  const value = useMemo(() => ({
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
