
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
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, PublicUserProfile, ProductContextType } from "@/types";
import { useUser } from "@/hooks/use-user";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useUser();
  
  const addProduct = useCallback(async (sellerId: string, productData: Omit<Product, 'id' | 'seller' | 'createdAt'>) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized to add product for this seller.");
    }
    // La subcolección de productos ahora vive dentro del documento del usuario.
    const sellerProductCollection = collection(db, `users/${sellerId}/products`);
    await addDoc(sellerProductCollection, {
      ...productData,
      createdAt: Timestamp.now(),
    });
  }, [user]);

  const updateProduct = useCallback(async (sellerId: string, productId: string, productData: Partial<Omit<Product, 'id' | 'seller'>>) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized to update product for this seller.");
    }
    const productRef = doc(db, `users/${sellerId}/products`, productId);
    await updateDoc(productRef, productData);
  }, [user]);

  const removeProduct = useCallback(async (sellerId: string, productId: string) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized to remove product for this seller.");
    }
    const productRef = doc(db, `users/${sellerId}/products`, productId);
    await deleteDoc(productRef);
  }, [user]);
  
  const getProductById = useCallback(async (sellerId: string, productId: string): Promise<Product | null> => {
    // Esta función es ahora "público-segura". Realiza lecturas directas
    // sin depender de otros contextos que podrían estar ligados al usuario.
    if (!sellerId || !productId) {
        console.error("getProductById: sellerId y productId deben ser proporcionados.");
        return null;
    }
    try {
        // La ruta del producto ahora es /users/{sellerId}/products/{productId}
        const productRef = doc(db, `users/${sellerId}/products`, productId);
        // El perfil público del vendedor se lee desde /publicUsers/{sellerId}
        const sellerRef = doc(db, "publicUsers", sellerId);

        // Se obtienen ambos documentos en paralelo para mayor eficiencia.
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
        // Se enriquece el producto con el perfil público del vendedor y se devuelve.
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
    isLoaded: true // Este contexto ya no carga datos, siempre está listo.
  }), [addProduct, updateProduct, removeProduct, getProductById]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
