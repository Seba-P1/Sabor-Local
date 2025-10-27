
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext, useCallback, useRef } from "react";
import type { Product, CartItem, CartContextType, SelectedVariant } from "@/types";
import { useProducts } from "@/hooks/use-products";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { getCartItemIdentifier } from "@/lib/utils";

const CART_STORAGE_KEY = 'saborlocalrc-cart';

export const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const { getProductById } = useProducts();
  const { user } = useUser();
  const { toast } = useToast();
  
  // ✅ FIX: Usar useRef para tracking sin causar re-renders
  const previousCartCountRef = useRef(0);
  const previousCartItemsRef = useRef<CartItem[]>([]);
  const isInitialMountRef = useRef(true);

  // ✅ FIX: Cargar carrito solo una vez al montar
  useEffect(() => {
    if (user) {
      try {
        const storedCart = localStorage.getItem(`${CART_STORAGE_KEY}-${user.uid}`);
        if (storedCart) {
          const parsedCart = JSON.parse(storedCart);
          setCartItems(parsedCart);
          previousCartCountRef.current = parsedCart.reduce((acc: number, item: CartItem) => acc + item.quantity, 0);
          previousCartItemsRef.current = parsedCart;
        }
      } catch (error) {
        console.error("Failed to load cart from localStorage:", error);
      }
    } else {
      setCartItems([]);
      previousCartCountRef.current = 0;
      previousCartItemsRef.current = [];
    }
    
    isInitialMountRef.current = false;
  }, [user]); // ✅ Solo depende de user

  // ✅ FIX: Guardar en localStorage sin efectos secundarios de toast
  useEffect(() => {
    if (user && !isInitialMountRef.current) {
      try {
        localStorage.setItem(`${CART_STORAGE_KEY}-${user.uid}`, JSON.stringify(cartItems));
      } catch (error) {
        console.error("Failed to save cart to localStorage:", error);
      }
    }
  }, [cartItems, user]);

  // ✅ FIX: Efecto separado SOLO para mostrar toasts cuando se AGREGAN productos
  useEffect(() => {
    if (isInitialMountRef.current || !user) return;

    const currentCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
    const prevCount = previousCartCountRef.current;

    // ✅ Solo mostrar toast cuando se AGREGA un producto (no cuando se elimina)
    if (currentCartCount > prevCount) {
      toast({
        title: "¡Agregado!",
        description: `Un producto fue agregado a tu carrito.`,
      });
    }

    // ✅ Actualizar la referencia después del efecto
    previousCartCountRef.current = currentCartCount;
    previousCartItemsRef.current = cartItems;
  }, [cartItems, user, toast]); // ✅ Dependencias correctas

  const addToCart = useCallback(async (itemToAdd: CartItem) => {
    if (!itemToAdd.sellerId) {
        toast({ 
          variant: 'destructive', 
          title: "Error", 
          description: "Falta la información del vendedor." 
        });
        return;
    }

    setCartItems((prevItems) => {
        const mustClearCart = prevItems.length > 0 && prevItems[0].sellerId !== itemToAdd.sellerId;
        
        if (mustClearCart) {
            toast({ 
              variant: 'destructive', 
              title: "Carrito de otro vendedor", 
              description: "Solo puedes agregar productos de un mismo vendedor a la vez. Tu carrito ha sido vaciado." 
            });
        }

        const currentItems = mustClearCart ? [] : prevItems;
        const itemIdentifierToAdd = getCartItemIdentifier(itemToAdd);
        const existingItemIndex = currentItems.findIndex(i => getCartItemIdentifier(i) === itemIdentifierToAdd);

        if (existingItemIndex > -1) {
            const newItems = [...currentItems];
            const existingItem = newItems[existingItemIndex];
            const newQuantity = existingItem.quantity + itemToAdd.quantity;
            const newTotalPrice = existingItem.totalPrice + itemToAdd.totalPrice;

            newItems[existingItemIndex] = { 
              ...existingItem, 
              quantity: newQuantity, 
              totalPrice: newTotalPrice 
            };
            return newItems;
        }
        
        return [...currentItems, itemToAdd];
    });
  }, [toast]);

  const removeFromCart = useCallback((itemIdentifier: string) => {
    console.log('🔴 [USE-CART] removeFromCart llamado', { 
        itemIdentifier,
        currentCartLength: cartItems.length 
    });
    
    setCartItems((prevItems) => {
        const filtered = prevItems.filter(item => 
            getCartItemIdentifier(item) !== itemIdentifier
        );
        console.log('✅ [USE-CART] Item eliminado', { 
            previousLength: prevItems.length, 
            newLength: filtered.length 
        });
        return filtered;
    });
  }, [cartItems]);

  const updateQuantity = useCallback(async (itemIdentifier: string, newQuantity: number) => {
    console.log('🔵 [USE-CART] updateQuantity llamado', { itemIdentifier, newQuantity });
    
    if (newQuantity <= 0) {
        console.log('🟡 [USE-CART] Cantidad <= 0, eliminando item');
        removeFromCart(itemIdentifier);
        return;
    }
      
      const itemToUpdate = cartItems.find(item => getCartItemIdentifier(item) === itemIdentifier);
      if (!itemToUpdate || !itemToUpdate.sellerId) return;
      
      const product = await getProductById(itemToUpdate.sellerId, itemToUpdate.productId);
      if (!product) {
          toast({ 
            variant: 'destructive', 
            title: "Error", 
            description: "No se pudo encontrar el producto para actualizar."
          });
          return;
      }

      if (newQuantity > product.stock) {
          toast({ 
            variant: 'destructive', 
            title: 'Stock insuficiente',
            description: `Solo quedan ${product.stock} unidades disponibles.`
          });
          return;
      }

    console.log('🟡 [USE-CART] Actualizando cantidad en estado');
    setCartItems(prevItems => {
        const updated = prevItems.map(item => {
            if (getCartItemIdentifier(item) === itemIdentifier) {
                const pricePerUnit = item.totalPrice / item.quantity;
                return {
                    ...item,
                    quantity: newQuantity,
                    totalPrice: newQuantity * pricePerUnit,
                };
            }
            return item;
        });
        console.log('✅ [USE-CART] Estado actualizado', { updatedLength: updated.length });
        return updated;
    });
  }, [cartItems, getProductById, removeFromCart, toast]);

  const clearCart = useCallback(() => {
    setCartItems([]);
    previousCartCountRef.current = 0;
    previousCartItemsRef.current = [];
    
    if(user) {
        try {
            localStorage.removeItem(`${CART_STORAGE_KEY}-${user.uid}`);
        } catch(e) {
            console.error("Failed to remove cart from storage", e);
        }
    }
  }, [user]);

  // ✅ FIX: Memoizar valores computados
  const cartCount = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + item.quantity, 0);
  }, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.totalPrice, 0);
  }, [cartItems]);

  const value = useMemo(() => ({
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartCount,
    totalPrice,
  }), [
    cartItems, 
    addToCart, 
    removeFromCart, 
    updateQuantity, 
    clearCart, 
    cartCount, 
    totalPrice
  ]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};
