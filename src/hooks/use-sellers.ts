"use client";

import { useCallback, useState } from "react";
import type { PublicUserProfile } from "@/types";
import { createClient } from "@/lib/supabase/client";

/**
 * Hook para interactuar con perfiles públicos de vendedores.
 * No depende de ningún contexto, realiza consultas directas a Supabase.
 */
export const useSellers = () => {
  const [isLoaded, setIsLoaded] = useState(true); // Se asume cargado ya que no hay carga inicial.

  // Esta función consulta el perfil público de un usuario.
  const getSellerById = useCallback(async (id: string): Promise<PublicUserProfile | null> => {
    if (!id) return null;
    
    const supabase = createClient();

    try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', id)
          .single();

        if (error) {
            if (error.code === 'PGRST116') { // No rows found
                console.warn(`[getSellerById] Perfil público de vendedor con ID ${id} no encontrado.`);
                return null;
            }
            throw error;
        }
        
        if (data && data.roles.includes('seller')) {
          const sellerProfileData = (data.seller_profile as any) || {};
          return {
            id: data.id,
            name: data.display_name || '',
            avatar: data.avatar_url || undefined,
            roles: data.roles as any,
            seller_profile: {
                storeName: sellerProfileData.storeName || data.seller_business_name || '',
                bio: sellerProfileData.bio || data.seller_description || '',
                reputation: sellerProfileData.reputation || { average: data.seller_reputation || 0, count: 0},
                avatar: sellerProfileData.avatar || data.avatar_url || '',
                shippingPrice: sellerProfileData.shippingPrice || 0, // Placeholder
                bannerUrl: sellerProfileData.bannerUrl,
                manualStatus: sellerProfileData.manualStatus,
                temporaryCloseUntil: sellerProfileData.temporaryCloseUntil,
                workingDays: sellerProfileData.workingDays,
                shifts: sellerProfileData.shifts,
                sellerType: sellerProfileData.sellerType,
            }
          } as PublicUserProfile;
        }

        console.warn(`[getSellerById] El perfil con ID ${id} no es un vendedor.`);
        return null;

    } catch(error) {
        console.error(`Error al obtener el perfil público del vendedor ${id}:`, error);
        return null;
    }
  }, []);

  return {
    isLoaded,
    getSellerById,
  };
};
