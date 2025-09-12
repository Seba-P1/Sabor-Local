
"use client";

import { useUser } from "@/hooks/use-auth";
import { useCallback } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { UserProfile } from "@/types";


export const useDeliveryPersons = () => {
  const { user, userProfile, isLoaded, updateUserProfile, addRoleToUser } = useUser();

  const createDeliveryPersonProfile = useCallback(async (uid: string, email: string, data: Partial<UserProfile>) => {
    await updateUserProfile({
        ...data,
        roles: [...(userProfile?.roles || []), 'delivery_person'],
    });
  }, [updateUserProfile, userProfile]);

  const setAvailability = useCallback(async (id: string, isAvailable: boolean) => {
     await updateUserProfile({ isAvailable });
  }, [updateUserProfile]);

  const addRating = useCallback(async (id: string, newRating: number) => {
    // This logic needs to be adapted to the new `users` collection structure.
    // For now, we will log a warning.
    console.warn("addRating for delivery person is not fully implemented with the new user model.");
  }, []);
  
  const getDeliveryPersonById = useCallback(async (uid: string): Promise<UserProfile | null> => {
    if (!uid) return null;
    const ref = doc(db, 'users', uid);
    try {
        const snap = await getDoc(ref);
        if (!snap.exists() || !snap.data().roles.includes('delivery_person')) {
            return null;
        }
        return { id: snap.id, ...snap.data() } as UserProfile;
    } catch (error) {
        console.error(`Error getting delivery person ${uid}:`, error);
        return null;
    }
  }, []);

  return {
    deliveryPersonProfile: userProfile,
    loadDeliveryPersonProfile: async (uid: string) => {}, // No longer needed
    createDeliveryPersonProfile,
    updateDeliveryPersonProfile: updateUserProfile,
    setAvailability,
    addRating,
    isLoaded,
    getDeliveryPersonById
  };
};
