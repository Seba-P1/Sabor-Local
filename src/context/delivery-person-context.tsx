
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { DeliveryPerson, DeliveryPersonContextType, User } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

export const DeliveryPersonContext = createContext<DeliveryPersonContextType | undefined>(undefined);

export const DeliveryPersonProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);

   useEffect(() => {
    // AuthProvider now handles loading the profile. This context just provides functions.
    setIsLoaded(true);
  }, []);

  const getDeliveryPersonById = useCallback(async (userId: string): Promise<DeliveryPerson | null> => {
    if (!userId) return null;
    try {
        const docRef = doc(db, "deliveryPersons", userId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          return { id: docSnap.id, ...docSnap.data() } as DeliveryPerson;
        }
        return null;

    } catch (error) {
        console.error(`Error fetching delivery person ${userId}:`, error);
        return null;
    }
  }, []);

  const updateDeliveryPerson = useCallback(async (person: Partial<DeliveryPerson> & { id: string }) => {
    const docRef = doc(db, "deliveryPersons", person.id);
    // Use setDoc with merge to create the doc if it doesn't exist, or update it if it does.
    // This is the key to allowing new users to create their delivery profile.
    // The AuthProvider's refetch function will pick up the new profile.
    await setDoc(docRef, person, { merge: true });
  }, []);

  const setAvailability = useCallback(async (id: string, isAvailable: boolean) => {
     const docRef = doc(db, "deliveryPersons", id);
     await updateDoc(docRef, { isAvailable });
  }, []);

  const addRating = useCallback(async (id: string, newRating: number) => {
    const docRef = doc(db, "deliveryPersons", id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const person = docSnap.data() as DeliveryPerson;
      const currentRating = person.rating || { average: 0, count: 0 };
      const newCount = currentRating.count + 1;
      const newAverage = ((currentRating.average * currentRating.count) + newRating) / newCount;
      await updateDoc(docRef, {
        rating: {
          average: newAverage,
          count: newCount
        }
      });
    }
  }, []);

  const value = useMemo(() => ({
    getDeliveryPersonById,
    updateDeliveryPerson,
    setAvailability,
    addRating,
    isLoaded,
  }), [getDeliveryPersonById, updateDeliveryPerson, setAvailability, addRating, isLoaded]);

  return (
    <DeliveryPersonContext.Provider value={value}>
      {children}
    </DeliveryPersonContext.Provider>
  );
};
