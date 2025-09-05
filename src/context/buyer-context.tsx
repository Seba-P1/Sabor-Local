
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Buyer, BuyerContextType } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const BuyerContext = createContext<BuyerContextType | undefined>(undefined);

export const BuyerProvider = ({ children }: { children: ReactNode }) => {
  const [buyerProfile, setBuyerProfile] = useState<Buyer | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    const fetchProfile = async () => {
      if (user) {
        setIsLoaded(false);
        const profile = await getBuyerById(user.uid);
        setBuyerProfile(profile);
        setIsLoaded(true);
      } else {
        setBuyerProfile(null);
        setIsLoaded(true);
      }
    };
    if (!authLoading) {
        fetchProfile();
    }
  }, [user, authLoading]);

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
    await setDoc(docRef, dataToUpdate, { merge: true });
    // After updating, refetch the profile to update the context state
    const updatedProfile = await getBuyerById(buyerId);
    setBuyerProfile(updatedProfile);
  }, [getBuyerById]);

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
    buyerProfile,
    getBuyerById,
    updateBuyer,
    addBuyerRating,
    isLoaded
  }), [buyerProfile, getBuyerById, updateBuyer, addBuyerRating, isLoaded]);

  return (
    <BuyerContext.Provider value={value}>
      {children}
    </BuyerContext.Provider>
  );
};
