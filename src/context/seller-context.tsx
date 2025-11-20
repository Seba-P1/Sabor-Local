
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback } from "react";
import type { SellerContextType, PublicUserProfile } from "@/types";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/hooks/use-user";

export const SellerContext = createContext<SellerContextType | undefined>(undefined);

// ESTE CONTEXTO HA SIDO DEPRECADO Y SU LÓGICA CENTRALIZADA EN `supabase-auth-context.tsx`
// Se mantiene por retrocompatibilidad temporal, pero será eliminado.

export const SellerProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(true);
  // Se actualiza para usar el hook de Supabase.
  const { userProfile, updateUserProfile, addRoleToUser } = useUser();
  
  const getSellerById = useCallback(async (id: string): Promise<PublicUserProfile | null> => {
    if (!id) return null;
    const supabase = createClient();
    try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        
        if (data && data.roles.includes('seller')) {
          // Mapeo simple para la estructura pública
          return {
            id: data.id,
            name: data.display_name || '',
            avatar: data.avatar_url || undefined,
            roles: data.roles as any,
            sellerProfile: {
                storeName: data.seller_business_name || '',
                bio: data.seller_description || '',
                reputation: { average: data.seller_reputation || 0, count: 0},
                avatar: data.avatar_url || '',
                shippingPrice: 0, // Placeholder
            }
          } as PublicUserProfile;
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
    const supabase = createClient();
    // Esta lógica debería moverse a una Edge Function de Supabase para seguridad.
    // Por ahora, se realiza en el cliente.
    const { data: profile, error: fetchError } = await supabase
        .from('profiles')
        .select('seller_reputation')
        .eq('id', sellerId)
        .single();
    
    if (fetchError || !profile) {
        console.error("Could not fetch seller to update rating", fetchError);
        return;
    }

    // El conteo no se almacena, así que el cálculo del promedio es una aproximación.
    // Una mejor solución sería una función RPC en Supabase.
    const currentAvg = profile.seller_reputation || 0;
    const newAverage = (currentAvg + newRating) / 2; // Simple aproximación

    await supabase.from('profiles').update({ seller_reputation: newAverage }).eq('id', sellerId);
    
  }, []);

  const value = useMemo(() => ({
    sellerProfile: userProfile,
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
