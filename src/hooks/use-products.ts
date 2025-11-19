
"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUser } from './use-user';
import type { Product, PublicUserProfile } from '@/types';
import type { Database } from '@/types/supabase';
import { useToast } from './use-toast';

type SupabaseProduct = Database['public']['Tables']['products']['Row'];

function fromSupabase(p: SupabaseProduct, seller: PublicUserProfile): Product {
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
        createdAt: new Date(p.created_at) as any,
        seller: seller,
        variants: [], // TODO: Add variants support
    };
}

export function useProducts() {
  const { user, userProfile } = useUser();
  const supabase = useMemo(() => createClient(), []);
  const { toast } = useToast();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const handleError = useCallback((err: any, context: string) => {
    console.error(`Error in ${context}:`, err);
    let errorMessage = "Ocurrió un error inesperado.";
    if (err.code === '42501') {
      errorMessage = "No tienes permiso para realizar esta acción.";
    } else if (err.message) {
      errorMessage = err.message;
    }
    setError(new Error(errorMessage));
    toast({
        variant: "destructive",
        title: `Error en ${context}`,
        description: errorMessage,
    });
  }, [toast]);
  
  useEffect(() => {
    if (!user || !userProfile) {
      setProducts([]);
      setIsLoading(false);
      return;
    };

    const fetchProducts = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const { data, error: fetchError } = await supabase
          .from('products')
          .select('*')
          .eq('seller_id', user.id)
          .order('created_at', { ascending: false });

        if (fetchError) {
          throw fetchError;
        }
        
        if (data) {
          const mappedProducts = data.map(p => fromSupabase(p, userProfile as any));
          setProducts(mappedProducts);
        } else {
          setProducts([]);
        }

      } catch (err) {
        handleError(err, 'fetchProducts');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, [user, userProfile, supabase, handleError]);

  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller' | 'createdAt' | 'sellerId' | 'isActive'>): Promise<Product | null> => {
    if (!user || !userProfile) throw new Error("Usuario no autenticado");

    try {
        const { data, error } = await supabase
            .from('products')
            .insert({
                seller_id: user.uid,
                name: productData.name,
                description: productData.description,
                price: productData.basePrice,
                category: productData.category,
                image_url: productData.images[0] || null,
                is_active: true,
                is_available: (productData.stock || 0) > 0,
                stock: productData.stock || 0,
            })
            .select()
            .single();

        if (error) throw error;
        
        const newProduct = fromSupabase(data, userProfile as any);
        setProducts(prev => [newProduct, ...prev]);
        toast({ title: "¡Éxito!", description: "Producto agregado correctamente."});
        return newProduct;
    } catch(err) {
        handleError(err, 'addProduct');
        return null;
    }
  }, [user, userProfile, supabase, handleError, toast]);

  const updateProduct = useCallback(async (productId: string, productData: Partial<Product>) => {
    if (!user) throw new Error("Usuario no autenticado");
    
    try {
      const { error } = await supabase.from('products').update({
        name: productData.name,
        description: productData.description,
        price: productData.basePrice,
        category: productData.category,
        image_url: productData.images ? productData.images[0] : undefined,
        is_active: productData.isActive,
        is_available: productData.stock !== undefined ? productData.stock > 0 : undefined,
        stock: productData.stock,
      }).eq('id', productId).eq('seller_id', user.uid);
      
      if (error) throw error;

      setProducts(prev => 
        prev.map(p => p.id === productId ? { ...p, ...productData } : p)
      );
      toast({ title: "¡Éxito!", description: "Producto actualizado correctamente."});
    } catch (err) {
      handleError(err, 'updateProduct');
    }
  }, [user, supabase, handleError, toast]);

  const removeProduct = useCallback(async (productId: string) => {
    if (!user) throw new Error("Usuario no autenticado");
    try {
        // Soft delete
        const { error } = await supabase
            .from('products')
            .update({ is_active: false })
            .eq('id', productId)
            .eq('seller_id', user.uid);
        
        if (error) throw error;

        setProducts(prev => 
            prev.map(p => p.id === productId ? { ...p, isActive: false } : p)
        );
        toast({ title: "Producto eliminado", description: "El producto ha sido desactivado."});
    } catch (err) {
        handleError(err, 'removeProduct');
    }
  }, [user, supabase, handleError, toast]);

  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
     if (!user || !userProfile) return null;
    try {
         const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', productId)
            .eq('seller_id', user.uid)
            .single();
        if (error) {
            if (error.code === 'PGRST116') {
                 setError(new Error("No se encontró el producto."));
                 return null;
            }
            throw error;
        }
        return fromSupabase(data, userProfile as any);
    } catch(err) {
        handleError(err, 'getProductById');
        return null;
    }
  }, [user, userProfile, supabase, handleError]);

  return { 
    products, 
    isLoading, 
    error, 
    addProduct, 
    updateProduct, 
    removeProduct, 
    getProductById 
  };
}
