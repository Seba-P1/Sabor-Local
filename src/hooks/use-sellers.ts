
"use client";

import { useContext, useCallback } from "react";
import { SellerContext } from "@/context/seller-context";
import type { SellerContextType, Seller } from "@/types";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export const useSellers = (): SellerContextType => {
  const context = useContext(SellerContext);
  if (context === undefined) {
    throw new Error("useSellers must be used within a SellerProvider");
  }

  // This function is now a simple, direct query to Firestore,
  // with no hidden dependencies on other contexts.
  const getSellerById = useCallback(async (id: string): Promise<Seller | null> => {
    if (!id) return null;
    try {
        const docRef = doc(db, "sellers", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return { id: docSnap.id, ...docSnap.data() } as Seller;
        }
        console.warn(`[getSellerById] Seller with ID ${id} not found.`);
        return null;
    } catch(error) {
        console.error(`Error fetching seller ${id}:`, error);
        return null;
    }
  }, []);

  return {
    ...context,
    getSellerById,
  };
};
