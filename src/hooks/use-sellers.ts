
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

  const getSellerById = useCallback(async (id: string): Promise<Seller | null> => {
    if (!id) return null;
    // This function MUST NOT rely on the current user's sellerProfile.
    // It's a general utility to get any seller's data from anywhere in the app.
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

