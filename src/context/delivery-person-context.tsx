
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
    if (!user) {
        setDeliveryPersons([]);
        setIsLoaded(true);
        return;
    }
    
    const deliveryPersonsCollectionRef = collection(db, "users");
    // This is not optimal as it fetches all users, but works for MVP.
    // A better approach would be a dedicated 'deliveryPersons' collection or querying by role.
    const unsubscribe = onSnapshot(deliveryPersonsCollectionRef, (snapshot) => {
        const deliveryList = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() } as DeliveryPerson))
          .filter(u => u.role === 'delivery');
        setDeliveryPersons(deliveryList);
        setIsLoaded(true);
    });

    return () => unsubscribe();
  }, [user]);

  const getDeliveryPersonById = useCallback(async (id: string): Promise<DeliveryPerson | null> => {
    const docRef = doc(db, "users", id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists() && docSnap.data().role === 'delivery') {
      return { id: docSnap.id, ...docSnap.data() } as DeliveryPerson;
    }
    return null;
  }, []);

  const updateDeliveryPerson = useCallback(async (person: DeliveryPerson) => {
    const docRef = doc(db, "users", person.id);
    await setDoc(docRef, person, { merge: true });
  }, []);

  const setAvailability = useCallback(async (id: string, isAvailable: boolean) => {
     const docRef = doc(db, "users", id);
     await updateDoc(docRef, { isAvailable });
  }, []);

  const addRating = useCallback(async (id: string, newRating: number) => {
    const docRef = doc(db, "users", id);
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
    deliveryPersons,
    getDeliveryPersonById,
    updateDeliveryPerson,
    setAvailability,
    addRating,
    isLoaded,
  }), [deliveryPersons, getDeliveryPersonById, updateDeliveryPerson, setAvailability, addRating, isLoaded]);

  return (
    <DeliveryPersonContext.Provider value={value}>
      {children}
    </DeliveryPersonContext.Provider>
  );
};
