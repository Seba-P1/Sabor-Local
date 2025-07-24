
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Seller, SellerContextType } from "@/types";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, getDocs, updateDoc, setDoc, onSnapshot } from "firebase/firestore";

export const SellerContext = createContext<SellerContextType | undefined>(undefined);

export const SellerProvider = ({ children }: { children: ReactNode }) => {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "sellers"), (snapshot) => {
      const sellersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Seller));
      setSellers(sellersData);
      setIsLoaded(true);
    }, (error) => {
      console.error("Error fetching sellers:", error);
      setIsLoaded(true);
    });

    return () => unsubscribe();
  }, []);

  const getSellerById = useCallback(async (id: string): Promise<Seller | null> => {
    // First, try to get from the cached list for performance
    const cachedSeller = sellers.find(s => s.id === id);
    if(cachedSeller) return cachedSeller;

    // If not found, fetch directly from Firestore
    try {
        const docRef = doc(db, "sellers", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return { id: docSnap.id, ...docSnap.data() } as Seller;
        }
        return null;
    } catch(error) {
        console.error(`Error fetching seller ${id}:`, error);
        return null;
    }
  }, [sellers]);

  const updateSeller = useCallback(async (sellerId: string, updatedData: Partial<Omit<Seller, 'id'>>) => {
    const sellerDocRef = doc(db, "sellers", sellerId);
    const docSnap = await getDoc(sellerDocRef);
    if(docSnap.exists()) {
        await updateDoc(sellerDocRef, updatedData);
    } else {
        await setDoc(sellerDocRef, updatedData);
    }
  }, []);

  const addSellerRating = useCallback(async (sellerId: string, newRating: number) => {
    const sellerDocRef = doc(db, "sellers", sellerId);
    const sellerSnap = await getDoc(sellerDocRef);
    if (sellerSnap.exists()) {
        const seller = sellerSnap.data() as Seller;
        const currentReputation = seller.reputation || { average: 0, count: 0 };
        const newCount = currentReputation.count + 1;
        const newAverage = ((currentReputation.average * currentReputation.count) + newRating) / newCount;
        await updateDoc(sellerDocRef, {
            reputation: { average: newAverage, count: newCount }
        });
    }
  }, []);

  const value = useMemo(() => ({
    sellers,
    getSellerById,
    updateSeller,
    addSellerRating,
    isLoaded
  }), [sellers, getSellerById, updateSeller, addSellerRating, isLoaded]);

  return (
    <SellerContext.Provider value={value}>
      {children}
    </SellerContext.Provider>
  );
};
