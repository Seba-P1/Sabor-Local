
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Buyer, BuyerContextType, User } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const BuyerContext = createContext<BuyerContextType | undefined>(undefined);

export const BuyerProvider = ({ children }: { children: ReactNode }) => {
  const { buyerProfile } = useAuth();
  const [isLoaded, setIsLoaded] = useState(false);
  
  useEffect(() => {
    // The AuthProvider now handles the initial load of the profile.
    // This provider just makes the data and functions available.
    setIsLoaded(true);
  }, []);

  const getBuyerById = useCallback(async (userId: string): Promise<Buyer | null> => {
    // This function remains for cases where we need to look up another user's profile
    if (!userId) return null;
    // If we're getting the current user's profile, return the one from AuthContext
    if (buyerProfile && buyerProfile.id === userId) {
      return buyerProfile;
    }
    const docRef = doc(db, "buyers", userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Buyer;
    }
    console.warn(`[BuyerContext] getBuyerById: No buyer document found for user ${userId}.`);
    return null;
  }, [buyerProfile]);

  const updateBuyer = useCallback(async (buyerId: string, dataToUpdate: Partial<Omit<Buyer, 'id'>>) => {
    const docRef = doc(db, "buyers", buyerId);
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
