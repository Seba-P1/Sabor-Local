"use client";

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUser } from './use-user';
import type { Product } from '@/types';
import { useToast } from './use-toast';

export function useProducts() {
  const { user, userProfile } = useUser();
  const { toast } = useToast();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const handleError = useCallback((err: any, context: string) => {
    console.error(`❌ Error in ${context}:`, err);
    console.error('Error completo:', JSON.stringify(err, null, 2));
    console.error('Error details:', {
      message: err?.message,
      details: err?.details,
      hint: err?.hint,
      code: err?.code,
      statusCode: err?.statusCode,
    });
    
    let errorMessage = "Ocurrió un error inesperado.";
    
    if (err.code === '42501' || err.code === 'PGRST301') {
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
  
  // Cargar productos del vendedor
  useEffect(() => {
    if (!user || !userProfile) {
      console.log('⏳ Esperando user/userProfile...');
      setProducts([]);
      setIsLoading(false);
      return;
    }

    const fetchProducts = async () => {
      console.log('🔍 Cargando productos para seller:', user.uid);
      setIsLoading(true);
      setError(null);
      
      try {
        // ✅ Crear cliente DENTRO de la función async
        const supabase = createClient();
        
        const { data, error: fetchError } = await supabase
          .from('products')
          .select('id, name, description, price, category, image_url, is_active, stock, created_at')
          .eq('seller_id', user.uid)
          .order('created_at', { ascending: false });

        if (fetchError) {
          console.error('❌ Error al cargar productos:', fetchError);
          throw fetchError;
        }
        
        console.log('✅ Productos recibidos:', data?.length || 0);
        
        if (!data || data.length === 0) {
          console.log('ℹ️ No hay productos');
          setProducts([]);
          return;
        }
        
        const mappedProducts: Product[] = data.map(p => ({
          id: p.id,
          name: p.name,
          description: p.description || '',
          basePrice: Number(p.price),
          images: p.image_url ? [p.image_url] : [],
          category: p.category,
          stock: p.stock || 0,
          isActive: p.is_active,
          sellerId: user.uid,
          seller: userProfile as any,
          variants: [],
          createdAt: new Date(p.created_at) as any,
        }));
        
        console.log('✅ Productos mapeados:', mappedProducts);
        setProducts(mappedProducts);

      } catch (err) {
        handleError(err, 'fetchProducts');
        setProducts([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, [user, userProfile, handleError]);

  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller' | 'createdAt' | 'sellerId' | 'isActive'>): Promise<Product | null> => {
    if (!user || !userProfile) {
      toast({ variant: "destructive", title: "Error", description: "Usuario no autenticado" });
      return null;
    }

    try {
        console.log('➕ Agregando producto:', productData);
        
        const supabase = createClient();
        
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
            .select('id, name, description, price, category, image_url, is_active, stock, created_at')
            .single();

        if (error) {
          console.error('❌ Error al insertar:', error);
          throw error;
        }
        
        console.log('✅ Producto creado:', data);
        
        const newProduct: Product = {
          id: data.id,
          name: data.name,
          description: data.description || '',
          basePrice: Number(data.price),
          images: data.image_url ? [data.image_url] : [],
          category: data.category,
          stock: data.stock || 0,
          isActive: data.is_active,
          sellerId: user.uid,
          seller: userProfile as any,
          variants: [],
          createdAt: new Date(data.created_at) as any,
        };
        
        setProducts(prev => [newProduct, ...prev]);
        toast({ title: "¡Éxito!", description: "Producto agregado correctamente."});
        return newProduct;
        
    } catch(err) {
        handleError(err, 'addProduct');
        return null;
    }
  }, [user, userProfile, handleError, toast]);

  const updateProduct = useCallback(async (productId: string, productData: Partial<Product>) => {
    if (!user) {
      toast({ variant: "destructive", title: "Error", description: "Usuario no autenticado" });
      return;
    }
    
    try {
      console.log('✏️ Actualizando producto:', productId, productData);
      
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
        .eq('seller_id', user.uid);
      
      if (error) {
        console.error('❌ Error al actualizar:', error);
        throw error;
      }

      console.log('✅ Producto actualizado');
      
      setProducts(prev => 
        prev.map(p => p.id === productId ? { 
          ...p, 
          ...productData,
          basePrice: productData.basePrice ?? p.basePrice 
        } : p)
      );
      
      toast({ title: "¡Éxito!", description: "Producto actualizado correctamente."});
      
    } catch (err) {
      handleError(err, 'updateProduct');
    }
  }, [user, handleError, toast]);

  const removeProduct = useCallback(async (productId: string) => {
    if (!user) {
      toast({ variant: "destructive", title: "Error", description: "Usuario no autenticado" });
      return;
    }
    
    try {
        console.log('🗑️ Desactivando producto:', productId);
        
        const supabase = createClient();
        
        const { error } = await supabase
            .from('products')
            .update({ is_active: false })
            .eq('id', productId)
            .eq('seller_id', user.uid);
        
        if (error) {
          console.error('❌ Error al eliminar:', error);
          throw error;
        }

        console.log('✅ Producto desactivado');
        
        setProducts(prev => 
            prev.map(p => p.id === productId ? { ...p, isActive: false } : p)
        );
        
        toast({ title: "Producto eliminado", description: "El producto ha sido desactivado."});
        
    } catch (err) {
      handleError(err, 'removeProduct');
    }
  }, [user, handleError, toast]);

  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    // This function might be called for other sellers' products, so we can't enforce user.uid match here
    if (!userProfile) return null;
    
    try {
        console.log('🔍 Buscando producto:', productId);
        
        const supabase = createClient();
        
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', productId)
            .single();
            
        if (error) {
            if (error.code === 'PGRST116') {
                console.warn('⚠️ Producto no encontrado');
                return null;
            }
            throw error;
        }
        
        console.log('✅ Producto encontrado:', data);
        
        // We need the seller profile, which we may not have if it's not the current user
        // This is a simplification; a better approach might be another query.
        const sellerData = data.seller_id === user?.uid ? userProfile : { id: data.seller_id, name: 'Vendedor Desconocido', roles: ['seller'] };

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
          seller: sellerData as any,
          variants: [],
          createdAt: new Date(data.created_at) as any,
        };
        
    } catch(err) {
        handleError(err, 'getProductById');
        return null;
    }
  }, [user, userProfile, handleError]);

  return { 
    products, 
    isLoading, 
    error, 
    addProduct, 
    updateProduct, 
    removeProduct, 
    getProductById,
    isLoaded: !isLoading
  };
}
