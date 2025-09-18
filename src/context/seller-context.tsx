
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Seller, SellerContextType } from "@/types";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, updateDoc, setDoc, onSnapshot } from "firebase/firestore";
import { useUser } from "@/hooks/use-user";

export const SellerContext = createContext<SellerContextType | undefined>(undefined);

export const SellerProvider = ({ children }: { children: ReactNode }) => {
  const [sellerProfile, setSellerProfile] = useState<Seller | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user, isLoading: authLoading } = useUser();
  
  useEffect(() => {
      let unsubscribe: () => void = () => {};
      if (user && !authLoading) {
          setIsLoaded(false);
          const docRef = doc(db, "sellers", user.uid);
          unsubscribe = onSnapshot(docRef, (docSnap) => {
              if (docSnap.exists()) {
                  setSellerProfile({ id: docSnap.id, ...docSnap.data() } as Seller);
              } else {
                  setSellerProfile(null);
              }
              setIsLoaded(true);
          }, (error) => {
              console.error("Error listening to seller profile:", error);
              setSellerProfile(null);
              setIsLoaded(true);
          });
      } else if (!authLoading) {
          setSellerProfile(null);
          setIsLoaded(true);
      }
      return () => unsubscribe();
  }, [user, authLoading]);
  
  const getSellerById = useCallback(async (id: string): Promise<Seller | null> => {
    if (!id) return null;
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
  }, []);

  const createSellerProfile = useCallback(async (sellerId: string, initialData: Omit<Seller, 'id'>) => {
    const sellerDocRef = doc(db, "sellers", sellerId);
    await setDoc(sellerDocRef, initialData);
    // The onSnapshot listener will automatically update the state
  }, []);

  const updateSeller = useCallback(async (sellerId: string, updatedData: Partial<Omit<Seller, 'id'>>) => {
    const sellerDocRef = doc(db, "sellers", sellerId);
    await updateDoc(sellerDocRef, updatedData);
     // The onSnapshot listener will automatically update the state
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
    sellerProfile,
    getSellerById,
    createSellerProfile,
    updateSeller,
    addSellerRating,
    isLoaded
  }), [sellerProfile, getSellerById, createSellerProfile, updateSeller, addSellerRating, isLoaded]);

  return (
    <SellerContext.Provider value={value}>
      {children}
    </SellerContext.Provider>
  );
};

    