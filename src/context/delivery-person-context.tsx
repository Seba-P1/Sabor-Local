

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
    // This provider no longer pre-loads all delivery persons.
    // It provides functions for components to get data on demand.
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
        // It's correct for this to return null if the profile doesn't exist yet.
        // The component will handle creating it on first save.
        return null;

    } catch (error) {
        console.error(`Error fetching delivery person ${userId}:`, error);
        // On permission error, returning null is the expected behavior.
        return null;
    }
  }, []);

  const updateDeliveryPerson = useCallback(async (person: Partial<DeliveryPerson> & { id: string }) => {
    const docRef = doc(db, "deliveryPersons", person.id);
    // Use setDoc with merge to both create and update the document safely.
    // This is the operation that will create the profile the first time.
    // Security rules must allow an authenticated user to write to their own deliveryPerson doc.
    await setDoc(docRef, person, { merge: true });
  }, []);

  const setAvailability = useCallback(async (id: string, isAvailable: boolean) => {
     const docRef = doc(db, "deliveryPersons", id);
     // updateDoc is fine here as we assume the doc exists if we're setting availability.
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
