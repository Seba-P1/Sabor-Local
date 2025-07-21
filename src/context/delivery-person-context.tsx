
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { DeliveryPerson, DeliveryPersonContextType } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, collection } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";


export const DeliveryPersonContext = createContext<DeliveryPersonContextType | undefined>(undefined);

export const DeliveryPersonProvider = ({ children }: { children: ReactNode }) => {
  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useAuth();

   useEffect(() => {
    // Global listener removed to prevent permission issues and improve performance.
    // Data will be fetched on demand.
    setIsLoaded(true);
  }, [user]);

  const getDeliveryPersonById = useCallback(async (id: string): Promise<DeliveryPerson | null> => {
    try {
        const docRef = doc(db, "deliveryPersons", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return { id: docSnap.id, ...docSnap.data() } as DeliveryPerson;
        }
        return null;
    } catch (error) {
        console.error(`Error fetching delivery person ${id}:`, error);
        return null;
    }
  }, []);

  const updateDeliveryPerson = useCallback(async (person: DeliveryPerson) => {
    const docRef = doc(db, "deliveryPersons", person.id);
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
