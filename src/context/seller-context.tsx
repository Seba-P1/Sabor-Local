
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Seller, SellerContextType } from "@/types";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, updateDoc, setDoc, onSnapshot } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const SellerContext = createContext<SellerContextType | undefined>(undefined);

export const SellerProvider = ({ children }: { children: ReactNode }) => {
  const [sellerProfile, setSellerProfile] = useState<Seller | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user, loading: authLoading } = useAuth();
  
  useEffect(() => {
      const fetchProfile = async () => {
          if (user) {
              setIsLoaded(false);
              const profile = await getSellerById(user.uid);
              setSellerProfile(profile);
              setIsLoaded(true);
          } else {
              setSellerProfile(null);
              setIsLoaded(true);
          }
      };
      if (!authLoading) {
          fetchProfile();
      }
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
    const newProfile = await getSellerById(sellerId);
    setSellerProfile(newProfile);
  }, [getSellerById]);

  const updateSeller = useCallback(async (sellerId: string, updatedData: Partial<Omit<Seller, 'id'>>) => {
    const sellerDocRef = doc(db, "sellers", sellerId);
    await updateDoc(sellerDocRef, updatedData);
    const newProfile = await getSellerById(sellerId);
    setSellerProfile(newProfile);
  }, [getSellerById]);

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

