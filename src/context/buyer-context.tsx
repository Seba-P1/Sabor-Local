
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Buyer, BuyerContextType, User } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

export const BuyerContext = createContext<BuyerContextType | undefined>(undefined);

export const BuyerProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  
  useEffect(() => {
    // The AuthProvider now handles the initial load of the profile.
    // This provider just makes the data and functions available.
    setIsLoaded(true);
  }, []);

  const getBuyerById = useCallback(async (userId: string): Promise<Buyer | null> => {
    if (!userId) return null;
    try {
        const docRef = doc(db, "buyers", userId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return { id: docSnap.id, ...docSnap.data() } as Buyer;
        }
        return null;
    } catch(error) {
        console.error(`[BuyerContext] Error fetching buyer ${userId}:`, error);
        return null;
    }
  }, []);

  const updateBuyer = useCallback(async (buyerId: string, dataToUpdate: Partial<Omit<Buyer, 'id'>>) => {
    const docRef = doc(db, "buyers", buyerId);
    // Use set with merge to create or update, ensuring new profiles can be saved.
    await setDoc(docRef, dataToUpdate, { merge: true });
  }, []);

  const addBuyerRating = useCallback(async (buyerId: string, newRating: number) => {
    const docRef = doc(db, "buyers", buyerId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const buyer = docSnap.data() as Buyer;
      const currentReputation = buyer.reputation || { average: 0, count: 0 };
      const newCount = currentReputation.count + 1;
      const newAverage = ((currentReputation.average * currentReputation.count) + newRating) / newCount;
      await updateDoc(docRef, {
        reputation: {
          average: newAverage,
          count: newCount
        }
      });
    }
  }, []);

  const value = useMemo(() => ({
    getBuyerById,
    updateBuyer,
    addBuyerRating,
    isLoaded
  }), [getBuyerById, updateBuyer, addBuyerRating, isLoaded]);

  return (
    <BuyerContext.Provider value={value}>
      {children}
    </BuyerContext.Provider>
  );
};
