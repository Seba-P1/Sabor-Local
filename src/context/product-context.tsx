
"use client";

import React, { createContext, useContext, useState, useMemo, useCallback } from "react";
import {
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  Timestamp,
  serverTimestamp, // Importar serverTimestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, PublicUserProfile, ProductContextType } from "@/types";
import { useUser } from "@/hooks/use-user";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useUser();
  
  const addProduct = useCallback(async (sellerId: string, productData: Omit<Product, 'id' | 'seller' | 'createdAt' | 'sellerId' | 'isActive'>) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized to add product for this seller.");
    }
    const sellerProductCollection = collection(db, `users/${sellerId}/products`);
    
    // Lógica para asegurar que los nuevos productos tengan la estructura correcta.
    const newProductData = {
      ...productData,
      sellerId: sellerId,        // 🔑 Campo sellerId plano, nunca un objeto.
      createdAt: serverTimestamp(), // 🔑 Siempre se añade la fecha del servidor.
      isActive: true,            // 🔑 Por defecto, el producto está activo.
    };

    await addDoc(sellerProductCollection, newProductData);
  }, [user]);

  const updateProduct = useCallback(async (sellerId: string, productId: string, productData: Partial<Omit<Product, 'id' | 'seller'>>) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized to update product for this seller.");
    }
    const productRef = doc(db, `users/${sellerId}/products`, productId);
    // Eliminar el campo 'seller' si existe para no guardarlo.
    const { seller, ...restOfData } = productData as any;
    await updateDoc(productRef, restOfData);
  }, [user]);

  const removeProduct = useCallback(async (sellerId: string, productId: string) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized to remove product for this seller.");
    }
    const productRef = doc(db, `users/${sellerId}/products`, productId);
    await deleteDoc(productRef);
  }, [user]);
  
  const getProductById = useCallback(async (sellerId: string, productId: string): Promise<Product | null> => {
    if (!sellerId || !productId) {
        console.error("getProductById: sellerId y productId deben ser proporcionados.");
        return null;
    }
    try {
        const productRef = doc(db, `users/${sellerId}/products`, productId);
        const sellerRef = doc(db, "publicUsers", sellerId);

        const [productDoc, sellerDoc] = await Promise.all([
            getDoc(productRef),
            getDoc(sellerRef)
        ]);
        
        if (!productDoc.exists()) {
            console.warn(`getProductById: Producto con ID ${productId} no encontrado en la subcolección de users/${sellerId}.`);
            return null;
        }
        
        if (!sellerDoc.exists()) {
            console.warn(`getProductById: Perfil público del vendedor con ID ${sellerId} no encontrado.`);
            return null;
        }

        const sellerData = { id: sellerDoc.id, ...sellerDoc.data() } as PublicUserProfile;
        return { id: productDoc.id, ...productDoc.data(), seller: sellerData } as Product;

    } catch (error) {
        console.error(`Error en getProductById para el producto ${productId}:`, error);
        return null;
    }
  }, []);

  const value = useMemo(() => ({
    addProduct,
    updateProduct,
    removeProduct,
    getProductById,
    isLoaded: true 
  }), [addProduct, updateProduct, removeProduct, getProductById]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
