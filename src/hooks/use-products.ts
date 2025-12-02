
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUser } from './use-user';
import type { Product } from '@/types';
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
          .select('id, name, description, price, category, image_url, is_active, stock, created_at')
          .eq('seller_id', user.id)
          .order('created_at', { ascending: false });

        if (fetchError) {
          console.error('❌ Error Supabase:', fetchError);
          setError(fetchError as any);
          setProducts([]);
          return;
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
            seller: userProfile as any,
            variants: [],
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, userProfile?.id]); // Depender solo de los IDs previene el bucle

  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller' | 'createdAt' | 'sellerId' | 'isActive'>): Promise<Product | null> => {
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
                is_active: true,
                is_available: (productData.stock || 0) > 0,
                stock: productData.stock || 0,
            })
            .select('id, name, description, price, category, image_url, is_active, stock, created_at')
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
          seller: userProfile as any,
          variants: [],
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
            .update({ is_active: false })
            .eq('id', productId)
            .eq('seller_id', user.id);
        
        if (error) throw error;
        
        setProducts(prev => 
            prev.map(p => p.id === productId ? { ...p, isActive: false } : p)
        );
        toast({ title: "Producto eliminado", description: "El producto ha sido desactivado."});
        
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
    if (!userProfile) return null;
    
    try {
        const supabase = createClient();
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', productId)
            .eq('seller_id', sellerId)
            .single();
            
        if (error) {
            if (error.code === 'PGRST116') return null;
            throw error;
        }
        
        return {
          id: data.id,
          name: data.name,
          description: data.description || '',
          basePrice: Number(data.price),
          images: data.image_url ? [data.image_url] : [],
          category: data.category,
          stock: data.stock || 0,
          isActive: data.is_active,
          sellerId: data.seller_id,
          seller: userProfile as any,
          variants: [],
          createdAt: new Date(data.created_at) as any,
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
  }, [userProfile, toast]);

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
