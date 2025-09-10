
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback } from "react";
import type { DeliveryPerson, DeliveryPersonContextType } from "@/types";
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

  const createDeliveryPersonProfile = useCallback(async (uid: string, email: string, data: Partial<DeliveryPerson>) => {
    if (!uid || !email) throw new Error("UID y email son requeridos para crear el perfil.");
    await createProfileService(uid, email, data);
    await loadDeliveryPersonProfile(uid); // Recargar perfil tras creacion
  }, [loadDeliveryPersonProfile]);

  const updateDeliveryPersonProfile = useCallback(async (personId: string, data: Partial<DeliveryPerson>) => {
    await updateProfileService(personId, data);
    await loadDeliveryPersonProfile(personId); // Recargar perfil tras actualizacion
  }, [loadDeliveryPersonProfile]);


  const setAvailability = useCallback(async (id: string, isAvailable: boolean) => {
     await updateProfileService(id, { isAvailable });
     await loadDeliveryPersonProfile(id);
  }, [loadDeliveryPersonProfile]);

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
      await loadDeliveryPersonProfile(id);
    }
  }, [loadDeliveryPersonProfile]);

  const value = useMemo(() => ({
    deliveryPersonProfile,
    loadDeliveryPersonProfile,
    createDeliveryPersonProfile,
    updateDeliveryPersonProfile,
    setAvailability,
    addRating,
    isLoaded,
    getDeliveryPersonById
  }), [deliveryPersonProfile, loadDeliveryPersonProfile, createDeliveryPersonProfile, updateDeliveryPersonProfile, setAvailability, addRating, isLoaded]);

  return (
    <DeliveryPersonContext.Provider value={value}>
      {children}
    </DeliveryPersonContext.Provider>
  );
};
