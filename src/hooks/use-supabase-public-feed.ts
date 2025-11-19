
"use client";

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/supabase';
import type { Product, PublicUserProfile, Reputation } from '@/types';

// Tipos de Supabase para mayor claridad
type SupabaseProduct = Database['public']['Tables']['products']['Row'];
type SupabaseProfile = Database['public']['Tables']['profiles']['Row'];

// Tipo para el producto con el perfil del vendedor anidado desde la consulta
type ProductWithSellerProfile = SupabaseProduct & {
  seller: SupabaseProfile | null;
};

// El estado que expondrá nuestro hook
interface PublicFeedState {
  products: Product[];
  sellers: PublicUserProfile[];
}

/**
 * Hook para obtener el feed público (productos y vendedores) desde Supabase.
 * Reemplaza la funcionalidad de `use-public-feed.ts` que usaba Firestore.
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
        // 1. Obtener productos activos y disponibles, con la información del vendedor anidada.
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select(`
            *,
            seller:profiles!seller_id (
              id,
              display_name,
              avatar_url,
              seller_business_name,
              seller_description,
              seller_reputation,
              seller_is_active,
              roles
            )
          `)
          .eq('is_active', true)
          .eq('is_available', true)
          .order('created_at', { ascending: false });

        if (productsError) {
          throw new Error(`Error al obtener productos: ${productsError.message}`);
        }
        
        // 2. Filtrar productos que no tengan un vendedor válido o cuyo vendedor no sea activo.
        const validProductsWithSeller = (productsData as ProductWithSellerProfile[]).filter(p => 
          p.seller && 
          p.seller.seller_is_active &&
          p.seller.roles.includes('seller')
        );

        // 3. Mapear los datos de Supabase (snake_case) al formato de la UI (camelCase).
        const products: Product[] = validProductsWithSeller.map(p => {
            const sellerProfile = p.seller!; // Sabemos que no es nulo por el filtro anterior
            
            // Mapeo del perfil público del vendedor
            const sellerPublicProfile: PublicUserProfile = {
                id: sellerProfile.id,
                name: sellerProfile.display_name || '',
                avatar: sellerProfile.avatar_url || undefined,
                roles: sellerProfile.roles as any[], // El tipo es string[], se ajusta
                sellerProfile: {
                    storeName: sellerProfile.seller_business_name || '',
                    bio: sellerProfile.seller_description || '',
                    reputation: {
                        average: sellerProfile.seller_reputation || 0,
                        count: 0 // Supabase no almacena 'count', lo dejamos en 0. Podría añadirse si es necesario.
                    },
                    avatar: sellerProfile.avatar_url || '',
                    shippingPrice: 0 // El precio de envío no está en la tabla, se asume 0.
                }
            };
            
            // Mapeo del producto
            return {
                id: p.id,
                name: p.name,
                description: p.description || '',
                basePrice: p.price,
                images: p.image_url ? [p.image_url] : [], // Supabase tiene una sola imagen
                category: p.category,
                stock: p.stock || 0,
                isActive: p.is_active,
                sellerId: p.seller_id,
                seller: sellerPublicProfile,
                variants: [], // La estructura de variantes no está en Supabase, se deja vacío.
                createdAt: new Date(p.created_at) as any, // Convertir a Timestamp o Date si es necesario
            };
        });

        // 4. Obtener una lista única de vendedores activos a partir de los productos filtrados.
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

