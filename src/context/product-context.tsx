
"use client";

import React, { createContext, useContext, useState, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Product, PublicUserProfile, ProductContextType } from "@/types";
import { useUser } from "@/hooks/use-user";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useUser();
  const supabase = useMemo(createClient, []);

  const addProduct = useCallback(async (sellerId: string, productData: Omit<Product, 'id' | 'seller' | 'createdAt' | 'sellerId' | 'isActive'>) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized.");
    }
    
    const { data, error } = await supabase.from('products').insert({
        seller_id: sellerId,
        name: productData.name,
        description: productData.description,
        price: productData.basePrice,
        category: productData.category,
        image_url: productData.images[0] || null, // Assuming one image for now
        is_active: true,
        is_available: productData.stock > 0,
        stock: productData.stock,
        // variants would be a JSONB field
    }).select().single();
    
    if (error) throw error;
    return data;

  }, [user, supabase]);

  const updateProduct = useCallback(async (sellerId: string, productId: string, productData: Partial<Product>) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized.");
    }
    
    const { error } = await supabase.from('products').update({
        name: productData.name,
        description: productData.description,
        price: productData.basePrice,
        category: productData.category,
        image_url: productData.images ? productData.images[0] : undefined,
        is_active: productData.isActive,
        is_available: productData.stock !== undefined ? productData.stock > 0 : undefined,
        stock: productData.stock,
    }).eq('id', productId).eq('seller_id', sellerId);

    if (error) throw error;
  }, [user, supabase]);

  const removeProduct = useCallback(async (sellerId: string, productId: string) => {
    if (!user || user.uid !== sellerId) {
      throw new Error("User not authenticated or not authorized.");
    }
    const { error } = await supabase.from('products').delete().eq('id', productId).eq('seller_id', sellerId);
    if (error) throw error;
  }, [user, supabase]);
  
  const getProductById = useCallback(async (sellerId: string, productId: string): Promise<Product | null> => {
    if (!sellerId || !productId) return null;

    try {
        const { data: productData, error } = await supabase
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
            .eq('id', productId)
            .eq('seller_id', sellerId)
            .single();

        if (error || !productData) {
            console.warn(`Error or no product found for id ${productId}:`, error?.message);
            return null;
        }

        const sellerProfile = productData.seller;
        
        if (!sellerProfile) {
            console.warn(`Seller profile not found for product ${productId}`);
            return null;
        }

        const sellerPublicProfile: PublicUserProfile = {
            id: sellerProfile.id,
            name: sellerProfile.display_name || '',
            avatar: sellerProfile.avatar_url || undefined,
            roles: sellerProfile.roles as any[],
            sellerProfile: {
                storeName: sellerProfile.seller_business_name || '',
                bio: sellerProfile.seller_description || '',
                reputation: {
                    average: sellerProfile.seller_reputation || 0,
                    count: 0
                },
                avatar: sellerProfile.avatar_url || '',
                shippingPrice: 0 
            }
        };

        return {
            id: productData.id,
            name: productData.name,
            description: productData.description || '',
            basePrice: productData.price,
            images: productData.image_url ? [productData.image_url] : [],
            category: productData.category,
            stock: productData.stock || 0,
            isActive: productData.is_active,
            sellerId: productData.seller_id,
            seller: sellerPublicProfile,
            variants: [],
            createdAt: new Date(productData.created_at) as any,
        };
    } catch (e) {
        console.error(`Error in getProductById for product ${productId}:`, e);
        return null;
    }
  }, [supabase]);

  const value = useMemo(() => ({
    addProduct,
    updateProduct,
    removeProduct,
    getProductById,
    isLoaded: true 
  }), [addProduct, updateProduct, removeProduct, getProductById]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
