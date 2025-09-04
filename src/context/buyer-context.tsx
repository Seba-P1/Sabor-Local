
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Buyer, BuyerContextType, User } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const BuyerContext = createContext<BuyerContextType | undefined>(undefined);

export const BuyerProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useAuth();
  
  useEffect(() => {
    // Data will be fetched on demand.
    setIsLoaded(true);
  }, []);

  const getBuyerById = useCallback(async (user: User): Promise<Buyer | null> => {
    if (!user) return null;
    const docRef = doc(db, "buyers", user.uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Buyer;
    }
    
    // If buyer profile doesn't exist, create it.
    const newBuyer: Buyer = {
        id: user.uid,
        name: user.displayName || 'Nuevo Comprador',
        phone: user.phoneNumber || '',
        email: user.email!,
        reputation: { average: 0, count: 0 },
        role: 'buyer'
    };
    await setDoc(docRef, newBuyer);
    return newBuyer;
  }, []);

  const updateBuyer = useCallback(async (buyerId: string, dataToUpdate: Partial<Omit<Buyer, 'id'>>) => {
    const docRef = doc(db, "buyers", buyerId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      await updateDoc(docRef, dataToUpdate);
    } else {
      await setDoc(docRef, { ...dataToUpdate, id: buyerId }); // Also setting id in doc
    }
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
      {isLoaded ? children : null}
    </BuyerContext.Provider>
  );
};

    