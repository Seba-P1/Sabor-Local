
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { DeliveryPerson, DeliveryPersonContextType } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const DeliveryPersonContext = createContext<DeliveryPersonContextType | undefined>(undefined);

export const DeliveryPersonProvider = ({ children }: { children: ReactNode }) => {
  const [deliveryPersonProfile, setDeliveryPersonProfile] = useState<DeliveryPerson | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user, loading: authLoading } = useAuth();
  
  const fetchProfile = useCallback(async (uid: string) => {
    setIsLoaded(false);
    const profile = await getDeliveryPersonById(uid);
    setDeliveryPersonProfile(profile);
    setIsLoaded(true);
  }, []);
  
  useEffect(() => {
    if (user && !authLoading) {
      const unsubscribe = onSnapshot(doc(db, "deliveryPersons", user.uid), (doc) => {
        if (doc.exists()) {
          setDeliveryPersonProfile({ id: doc.id, ...doc.data() } as DeliveryPerson);
        } else {
          setDeliveryPersonProfile(null);
        }
        setIsLoaded(true);
      }, (error) => {
        console.error("Error listening to delivery person profile:", error);
        setIsLoaded(true);
      });
      return () => unsubscribe();
    } else if (!authLoading) {
      setDeliveryPersonProfile(null);
      setIsLoaded(true);
    }
  }, [user, authLoading]);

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

  const createDeliveryPersonProfile = useCallback(async (personId: string, data: Omit<DeliveryPerson, 'id'>) => {
    const docRef = doc(db, "deliveryPersons", personId);
    await setDoc(docRef, data);
    // The onSnapshot listener will automatically update the state
  }, []);

  const updateDeliveryPerson = useCallback(async (personId: string, data: Partial<DeliveryPerson>) => {
    const docRef = doc(db, "deliveryPersons", personId);
    await updateDoc(docRef, data);
     // The onSnapshot listener will automatically update the state
  }, []);

  const setAvailability = useCallback(async (id: string, isAvailable: boolean) => {
     const docRef = doc(db, "deliveryPersons", id);
     await updateDoc(docRef, { isAvailable });
      // The onSnapshot listener will automatically update the state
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
    deliveryPersonProfile,
    getDeliveryPersonById,
    createDeliveryPersonProfile,
    updateDeliveryPerson,
    setAvailability,
    addRating,
    isLoaded,
  }), [deliveryPersonProfile, getDeliveryPersonById, createDeliveryPersonProfile, updateDeliveryPerson, setAvailability, addRating, isLoaded]);

  return (
    <DeliveryPersonContext.Provider value={value}>
      {children}
    </DeliveryPersonContext.Provider>
  );
};
