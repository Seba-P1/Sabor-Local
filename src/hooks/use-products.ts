
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUser } from './use-user';
import type { Product, PublicUserProfile } from '@/types';
import { useToast } from './use-toast';

export function useProducts() {
  const { user, userProfile } = useUser();
  const { toast } = useToast();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const isLoadingRef = useRef(false);

  // Cargar productos del vendedor
  useEffect(() => {
    const fetchProducts = async () => {
      if (isLoadingRef.current) {
        console.log('⏭️ Ya hay una carga en proceso, saltando...');
        return;
      }
      
      if (!user?.id || !userProfile?.id) {
        console.log('⏳ Esperando autenticación o perfil...');
        setProducts([]);
        setLoading(false);
        return;
      }

      isLoadingRef.current = true;
      setLoading(true);
      console.log('🔍 Cargando productos para seller:', user.id);

      try {
        const supabase = createClient();
        const { data, error: fetchError } = await supabase
          .from('products')
          .select('*') // Consulta simplificada para evitar errores de relación
          .eq('seller_id', user.id)
          .order('created_at', { ascending: false });

        if (fetchError) {
          console.error('❌ Error Supabase:', fetchError);
          setError(fetchError as any);
          setProducts([]);
          return;
        }
        
        console.log(`✅ Productos recibidos: ${data.length}`);
        if(data.length === 0) {
            console.log("ℹ️ No hay productos para este vendedor");
        }

        const mappedProducts: Product[] = data.map((p: any) => ({
            id: p.id,
            name: p.name,
            description: p.description || '',
            basePrice: Number(p.price),
            images: p.image_url ? [p.image_url] : [],
            category: p.category,
            stock: p.stock || 0,
            isActive: p.is_active,
            sellerId: user.id,
            seller: userProfile as PublicUserProfile, // Adjuntamos el perfil ya cargado
            variants: p.variants || [],
            createdAt: new Date(p.created_at) as any,
        }));
        setProducts(mappedProducts);

      } catch (err) {
        console.error('❌ Error inesperado en fetchProducts:', err);
        setError(err as Error);
        setProducts([]);
      } finally {
        setLoading(false);
        isLoadingRef.current = false;
        console.log('✅ Carga de productos completada');
      }
    };

    fetchProducts();
  }, [user?.id, userProfile]); 

  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller' | 'createdAt' | 'sellerId'>): Promise<Product | null> => {
    if (!user?.id || !userProfile) {
      throw new Error('Usuario no autenticado');
    }

    try {
        const supabase = createClient();
        const { data, error } = await supabase
            .from('products')
            .insert({
                seller_id: user.id,
                name: productData.name,
                description: productData.description,
                price: productData.basePrice,
                category: productData.category,
                image_url: productData.images[0] || null,
                is_active: productData.isActive,
                is_available: (productData.stock || 0) > 0,
                stock: productData.stock || 0,
                variants: productData.variants as any || [],
            })
            .select('*')
            .single();

        if (error) throw error;
        
        const newProduct: Product = {
          id: data.id,
          name: data.name,
          description: data.description || '',
          basePrice: Number(data.price),
          images: data.image_url ? [data.image_url] : [],
          category: data.category,
          stock: data.stock || 0,
          isActive: data.is_active,
          sellerId: user.id,
          seller: userProfile as PublicUserProfile,
          variants: (data.variants as any) || [],
          createdAt: new Date(data.created_at) as any,
        };
        
        setProducts(prev => [newProduct, ...prev]);
        toast({ title: "¡Éxito!", description: "Producto agregado correctamente."});
        return newProduct;
        
    } catch(err: any) {
        setError(err);
        toast({
            variant: "destructive",
            title: `Error en addProduct`,
            description: err.message,
        });
        return null;
    }
  }, [user, userProfile, toast]);

  const updateProduct = useCallback(async (productId: string, productData: Partial<Omit<Product, 'id' | 'seller'>>) => {
    if (!user?.id) throw new Error('Usuario no autenticado');
    
    try {
      const supabase = createClient();
      const updatePayload: any = {};
      if (productData.name !== undefined) updatePayload.name = productData.name;
      if (productData.description !== undefined) updatePayload.description = productData.description;
      if (productData.basePrice !== undefined) updatePayload.price = productData.basePrice;
      if (productData.category !== undefined) updatePayload.category = productData.category;
      if (productData.images?.[0]) updatePayload.image_url = productData.images[0];
      if (productData.isActive !== undefined) updatePayload.is_active = productData.isActive;
      if (productData.stock !== undefined) {
        updatePayload.stock = productData.stock;
        updatePayload.is_available = productData.stock > 0;
      }
      if (productData.variants !== undefined) updatePayload.variants = productData.variants;
      
      const { error } = await supabase
        .from('products')
        .update(updatePayload)
        .eq('id', productId)
        .eq('seller_id', user.id);
      
      if (error) throw error;
      
      setProducts(prev => 
        prev.map(p => p.id === productId ? { 
          ...p, 
          ...productData,
          basePrice: productData.basePrice ?? p.basePrice 
        } : p)
      );
      toast({ title: "¡Éxito!", description: "Producto actualizado correctamente."});
      
    } catch (err: any) {
      setError(err);
      toast({
          variant: "destructive",
          title: `Error en updateProduct`,
          description: err.message,
      });
    }
  }, [user, toast]);

  const removeProduct = useCallback(async (productId: string) => {
    if (!user?.id) throw new Error('Usuario no autenticado');
    
    try {
        const supabase = createClient();
        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', productId)
            .eq('seller_id', user.id);
        
        if (error) throw error;
        
        setProducts(prev => prev.filter(p => p.id !== productId));
        toast({ title: "Producto eliminado", description: "El producto ha sido eliminado permanentemente."});
        
    } catch (err: any) {
      setError(err);
      toast({
          variant: "destructive",
          title: `Error en removeProduct`,
          description: err.message,
      });
    }
  }, [user, toast]);

  const getProductById = useCallback(async (sellerId: string, productId: string): Promise<Product | null> => {
    try {
        const supabase = createClient();
        // Usamos dos consultas separadas para robustez
        const { data: productData, error: productError } = await supabase
            .from('products')
            .select('*')
            .eq('id', productId)
            .eq('seller_id', sellerId)
            .single();

        if (productError) {
            if (productError.code === 'PGRST116') return null;
            throw productError;
        }

        const { data: sellerData, error: sellerError } = await supabase
            .from('users')
            .select('*')
            .eq('id', sellerId)
            .single();
        
        if (sellerError || !sellerData) {
            throw new Error(sellerError?.message || 'No se encontró el vendedor');
        }
        
        const sellerProfileData = (sellerData.seller_profile as any) || {};

        const sellerPublicProfile: PublicUserProfile = {
            id: sellerData.id,
            name: sellerData.display_name || '',
            avatar: sellerData.avatar_url || sellerProfileData.avatar || undefined,
            roles: sellerData.roles as any[],
            seller_profile: {
                storeName: sellerProfileData.storeName || sellerData.display_name || '',
                bio: sellerProfileData.bio || '',
                reputation: sellerProfileData.reputation || { average: 0, count: 0},
                avatar: sellerProfileData.avatar || sellerData.avatar_url || '',
                shippingPrice: sellerProfileData.shippingPrice || 0,
            }
        };

        return {
          id: productData.id,
          name: productData.name,
          description: productData.description || '',
          basePrice: Number(productData.price),
          images: productData.image_url ? [productData.image_url] : [],
          category: productData.category,
          stock: productData.stock || 0,
          isActive: productData.is_active,
          sellerId: productData.seller_id,
          seller: sellerPublicProfile,
          variants: (productData.variants as any) || [],
          createdAt: new Date(productData.created_at) as any,
        };
        
    } catch(err: any) {
        setError(err);
        toast({
            variant: "destructive",
            title: `Error en getProductById`,
            description: err.message,
        });
        return null;
    }
  }, [toast]);
  
  return { 
    products, 
    isLoading: loading,
    error, 
    addProduct, 
    updateProduct, 
    removeProduct, 
    getProductById,
  };
}
