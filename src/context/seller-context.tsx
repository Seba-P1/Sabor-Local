

"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Seller, SellerContextType, UserProfile, PublicUserProfile } from "@/types";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, updateDoc, setDoc, onSnapshot } from "firebase/firestore";
import { useSupabaseUser } from "@/hooks/use-supabase-user";

export const SellerContext = createContext<SellerContextType | undefined>(undefined);

// ESTE CONTEXTO HA SIDO DEPRECADO Y SU LÓGICA CENTRALIZADA EN `auth-context.tsx`
// Se mantiene por retrocompatibilidad temporal, pero será eliminado.

export const SellerProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(true);
  // Se actualiza para usar el hook de Supabase.
  const { userProfile, updateUserProfile, addRoleToUser } = useSupabaseUser();
  
  const getSellerById = useCallback(async (id: string): Promise<PublicUserProfile | null> => {
    if (!id) return null;
    try {
        const docRef = doc(db, "publicUsers", id); // Leer desde el perfil público
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().roles.includes('seller')) {
          return { id: docSnap.id, ...docSnap.data() } as PublicUserProfile;
        }
        return null;
    } catch(error) {
        console.error(`Error fetching public seller profile ${id}:`, error);
        return null;
    }
  }, []);

  const createSellerProfile = useCallback(async (sellerId: string, initialData: any) => {
    console.warn("DEPRECATED: createSellerProfile. Use addRoleToUser('seller', ...) instead.");
    await addRoleToUser('seller', initialData);
  }, [addRoleToUser]);

  const updateSeller = useCallback(async (sellerId: string, updatedData: any) => {
     console.warn("DEPRECATED: updateSeller. Use updateUserProfile({ sellerProfile: ... }) instead.");
     await updateUserProfile({ sellerProfile: updatedData });
  }, [updateUserProfile]);

  const addSellerRating = useCallback(async (sellerId: string, newRating: number) => {
    const sellerRef = doc(db, "users", sellerId); // Escribir en el perfil privado
    const sellerSnap = await getDoc(sellerRef);
    if (sellerSnap.exists()) {
        const user = sellerSnap.data() as UserProfile;
        const currentReputation = user.sellerProfile?.reputation || { average: 0, count: 0 };
        const newCount = currentReputation.count + 1;
        const newAverage = ((currentReputation.average * currentReputation.count) + newRating) / newCount;
        
        await updateDoc(sellerRef, {
            "sellerProfile.reputation": { average: newAverage, count: newCount }
        });
    }
  }, []);

  const value = useMemo(() => ({
    sellerProfile: userProfile, // Devuelve el perfil de usuario completo
    getSellerById,
    createSellerProfile,
    updateSeller,
    addSellerRating,
    isLoaded
  }), [userProfile, getSellerById, createSellerProfile, updateSeller, addSellerRating, isLoaded]);

  return (
    <SellerContext.Provider value={value}>
      {children}
    </SellerContext.Provider>
  );
};
