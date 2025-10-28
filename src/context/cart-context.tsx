"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useCallback, useRef } from "react";
import type { Product, CartItem, CartContextType } from "@/types";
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
  
  const previousCartCountRef = useRef(0);
  const isInitialMountRef = useRef(true);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cargar carrito desde localStorage
  useEffect(() => {
    if (user) {
      try {
        const storedCart = localStorage.getItem(`${CART_STORAGE_KEY}-${user.uid}`);
        if (storedCart) {
          const parsedCart = JSON.parse(storedCart);
          setCartItems(parsedCart);
          previousCartCountRef.current = parsedCart.reduce((acc: number, item: CartItem) => acc + item.quantity, 0);
        }
      } catch (error) {
        console.error("Failed to load cart from localStorage:", error);
      }
    } else {
      setCartItems([]);
      previousCartCountRef.current = 0;
    }
    
    isInitialMountRef.current = false;
  }, [user]);

  // Guardar carrito en localStorage - DEBOUNCED
  useEffect(() => {
    if (user && !isInitialMountRef.current) {
      const timeoutId = setTimeout(() => {
        try {
          localStorage.setItem(`${CART_STORAGE_KEY}-${user.uid}`, JSON.stringify(cartItems));
        } catch (error) {
          console.error("Failed to save cart to localStorage:", error);
        }
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [cartItems, user]);

  // Toast solo cuando se AGREGAN productos - DEBOUNCED
  useEffect(() => {
    if (isInitialMountRef.current || !user) return;

    // Limpiar timeout anterior
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }

    const currentCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
    const prevCount = previousCartCountRef.current;

    if (currentCartCount > prevCount) {
      // Esperar 300ms antes de mostrar el toast
      toastTimeoutRef.current = setTimeout(() => {
        toast({
          title: "¡Agregado!",
          description: "Producto agregado a tu carrito.",
        });
      }, 300);
    }

    previousCartCountRef.current = currentCartCount;

    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, [cartItems, user, toast]);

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
              description: "Solo puedes agregar productos de un mismo vendedor." 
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
    setCartItems((prevItems) => 
        prevItems.filter(item => getCartItemIdentifier(item) !== itemIdentifier)
    );
  }, []);

  const updateQuantity = useCallback(async (itemIdentifier: string, newQuantity: number) => {
    if (newQuantity <= 0) {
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
          description: "No se pudo encontrar el producto."
        });
        return;
    }

    if (newQuantity > product.stock) {
        toast({ 
          variant: 'destructive', 
          title: 'Stock insuficiente',
          description: `Solo quedan ${product.stock} unidades.`
        });
        return;
    }

    setCartItems(prevItems => 
        prevItems.map(item => {
            if (getCartItemIdentifier(item) === itemIdentifier) {
                const pricePerUnit = item.totalPrice / item.quantity;
                return {
                    ...item,
                    quantity: newQuantity,
                    totalPrice: newQuantity * pricePerUnit,
                };
            }
            return item;
        })
    );
  }, [cartItems, getProductById, removeFromCart, toast]);

  const clearCart = useCallback(() => {
    setCartItems([]);
    previousCartCountRef.current = 0;
    
    if(user) {
        try {
            localStorage.removeItem(`${CART_STORAGE_KEY}-${user.uid}`);
        } catch(e) {
            console.error("Failed to remove cart from storage", e);
        }
    }
  }, [user]);

  const cartCount = useMemo(() => 
    cartItems.reduce((acc, item) => acc + item.quantity, 0),
    [cartItems]
  );

  const totalPrice = useMemo(() => 
    cartItems.reduce((total, item) => total + item.totalPrice, 0),
    [cartItems]
  );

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