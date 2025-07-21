
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Buyer, BuyerContextType } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const BuyerContext = createContext<BuyerContextType | undefined>(undefined);

export const BuyerProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useAuth();
  
  useEffect(() => {
    if (!user) {
        setIsLoaded(true);
        return;
    }
    // Logic to fetch initial data for an authenticated user can go here
    setIsLoaded(true);
  }, [user]);

  const getBuyerById = useCallback(async (id: string): Promise<Buyer | null> => {
    const docRef = doc(db, "users", id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists() && docSnap.data().role === 'buyer') {
      return { id: docSnap.id, ...docSnap.data() } as Buyer;
    }
    return null;
  }, []);

  const updateBuyer = useCallback(async (buyerId: string, dataToUpdate: Partial<Omit<Buyer, 'id'>>) => {
    const docRef = doc(db, "users", buyerId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      await updateDoc(docRef, dataToUpdate);
    } else {
      await setDoc(docRef, { ...dataToUpdate, id: buyerId }); // Also setting id in doc
    }
  }, []);

  const addBuyerRating = useCallback(async (buyerId: string, newRating: number) => {
    const docRef = doc(db, "users", buyerId);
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
      {isLoaded ? children : null}
    </BuyerContext.Provider>
  );
};
