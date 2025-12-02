
"use client";

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/supabase';
import type { Product, PublicUserProfile } from '@/types';

// Tipos de Supabase para mayor claridad
type SupabaseProduct = Database['public']['Tables']['products']['Row'];
type SupabaseUser = Database['public']['Tables']['users']['Row'];

// Tipo para el producto con el perfil del vendedor anidado desde la consulta
type ProductWithSellerProfile = SupabaseProduct & {
  seller: SupabaseUser | null;
};

// El estado que expondrá nuestro hook
interface PublicFeedState {
  products: Product[];
  sellers: PublicUserProfile[];
}

/**
 * Hook para obtener el feed público (productos y vendedores) desde Supabase.
 */
export function useSupabasePublicFeed() {
  const [data, setData] = useState<PublicFeedState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchPublicFeed = async () => {
      setIsLoading(true);
      setError(null);
      
      const supabase = createClient();

      try {
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select(`
            *,
            seller:users!seller_id (
              id,
              display_name,
              avatar_url,
              seller_business_name,
              seller_description,
              seller_reputation,
              seller_is_active,
              roles,
              seller_profile
            )
          `)
          .eq('is_active', true)
          .eq('is_available', true)
          .order('created_at', { ascending: false });

        if (productsError) {
          throw new Error(`Error al obtener productos: ${productsError.message}`);
        }
        
        const validProductsWithSeller = (productsData as ProductWithSellerProfile[]).filter(p => 
          p.seller && 
          p.seller.seller_is_active &&
          p.seller.roles.includes('seller')
        );

        const products: Product[] = validProductsWithSeller.map(p => {
            const sellerProfile = p.seller!;
            const sellerProfileJson = (sellerProfile.seller_profile as any) || {};

            const sellerPublicProfile: PublicUserProfile = {
                id: sellerProfile.id,
                name: sellerProfile.display_name || '',
                avatar: sellerProfile.avatar_url || undefined,
                roles: sellerProfile.roles as any[],
                seller_profile: {
                    storeName: sellerProfile.seller_business_name || '',
                    bio: sellerProfile.seller_description || '',
                    reputation: {
                        average: sellerProfile.seller_reputation || 0,
                        count: 0
                    },
                    avatar: sellerProfile.avatar_url || '',
                    shippingPrice: sellerProfileJson.shippingPrice || 0,
                    bannerUrl: sellerProfileJson.bannerUrl,
                    manualStatus: sellerProfileJson.manualStatus,
                    temporaryCloseUntil: sellerProfileJson.temporaryCloseUntil,
                    workingDays: sellerProfileJson.workingDays,
                    shifts: sellerProfileJson.shifts,
                    sellerType: sellerProfileJson.sellerType,
                    address: sellerProfileJson.address
                } as any
            };
            
            return {
                id: p.id,
                name: p.name,
                description: p.description || '',
                basePrice: p.price,
                images: p.image_url ? [p.image_url] : [],
                category: p.category,
                stock: p.stock || 0,
                isActive: p.is_active,
                sellerId: p.seller_id,
                seller: sellerPublicProfile,
                variants: [],
                createdAt: new Date(p.created_at) as any,
            };
        });

        const sellersMap = new Map<string, PublicUserProfile>();
        products.forEach(p => {
            if (!sellersMap.has(p.seller.id)) {
                sellersMap.set(p.seller.id, p.seller);
            }
        });
        const sellers = Array.from(sellersMap.values());

        setData({ products, sellers });

      } catch (err: any) {
        console.error("[useSupabasePublicFeed] Error al cargar datos:", err);
        setError(err);
        setData(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPublicFeed();
  }, []);

  return { data, isLoading, error };
}
