
"use client";

import { useContext, useCallback } from "react";
import { SellerContext } from "@/context/seller-context";
import type { SellerContextType, PublicUserProfile } from "@/types";
import { createClient } from "@/lib/supabase/client";

export const useSellers = (): SellerContextType => {
  const context = useContext(SellerContext);
  if (context === undefined) {
    throw new Error("useSellers debe ser usado dentro de un SellerProvider");
  }

  // Esta función ahora consulta el perfil público del usuario.
  const getSellerById = useCallback(async (id: string): Promise<PublicUserProfile | null> => {
    if (!id) return null;
    
    const supabase = createClient();

    try {
        const { data, error } = await supabase
          .from('profiles')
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

        console.warn(`[getSellerById] El perfil con ID ${id} no es un vendedor.`);
        return null;

    } catch(error) {
        console.error(`Error al obtener el perfil público del vendedor ${id}:`, error);
        return null;
    }
  }, []);

  return {
    ...context,
    getSellerById,
  };
};
