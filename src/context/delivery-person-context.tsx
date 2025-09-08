
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback } from "react";
import type { DeliveryPerson, DeliveryPersonContextType } from "@/types";
import { db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { 
    getDeliveryPersonById, 
    createDeliveryPersonProfile as createProfileService,
    updateDeliveryPersonProfile as updateProfileService,
} from "@/lib/delivery-service";

export const DeliveryPersonContext = createContext<DeliveryPersonContextType | undefined>(undefined);

export const DeliveryPersonProvider = ({ children }: { children: ReactNode }) => {
  const [deliveryPersonProfile, setDeliveryPersonProfile] = useState<DeliveryPerson | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  
  const loadDeliveryPersonProfile = useCallback(async (uid: string) => {
    setIsLoaded(false);
    try {
        const profile = await getDeliveryPersonById(uid);
        setDeliveryPersonProfile(profile);
    } catch (error) {
        console.error("Error loading delivery person profile:", error);
        setDeliveryPersonProfile(null);
    } finally {
        setIsLoaded(true);
    }
  }, []);

  const createDeliveryPersonProfile = useCallback(async (personId: string, email: string, data: Partial<DeliveryPerson>) => {
    await createProfileService(personId, email, data);
    const newProfile = await getDeliveryPersonById(personId);
    setDeliveryPersonProfile(newProfile);
  }, []);

  const updateDeliveryPersonProfile = useCallback(async (personId: string, data: Partial<DeliveryPerson>) => {
    await updateProfileService(personId, data);
    const newProfile = await getDeliveryPersonById(personId);
    setDeliveryPersonProfile(newProfile);
  }, []);

  const setAvailability = useCallback(async (id: string, isAvailable: boolean) => {
     const docRef = doc(db, "deliveryPersons", id);
     await updateDoc(docRef, { isAvailable });
     setDeliveryPersonProfile(prev => prev ? { ...prev, isAvailable } : null);
  }, []);

  const addRating = useCallback(async (id: string, newRating: number) => {
    const person = await getDeliveryPersonById(id);

    if (person) {
      const currentRating = person.rating || { average: 0, count: 0 };
      const newCount = currentRating.count + 1;
      const newAverage = ((currentRating.average * currentRating.count) + newRating) / newCount;
      await updateProfileService(id, {
        rating: {
          average: newAverage,
          count: newCount
        }
      });
    }
  }, []);

  const value = useMemo(() => ({
    deliveryPersonProfile,
    loadDeliveryPersonProfile,
    createDeliveryPersonProfile,
    updateDeliveryPersonProfile,
    setAvailability,
    addRating,
    isLoaded,
  }), [deliveryPersonProfile, loadDeliveryPersonProfile, createDeliveryPersonProfile, updateDeliveryPersonProfile, setAvailability, addRating, isLoaded]);

  return (
    <DeliveryPersonContext.Provider value={value}>
      {children}
    </DeliveryPersonContext.Provider>
  );
};
