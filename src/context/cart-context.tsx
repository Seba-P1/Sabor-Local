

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
  const previousCartCount = useRef(0);

   useEffect(() => {
    if (user) {
      try {
        const storedCart = localStorage.getItem(`${CART_STORAGE_KEY}-${user.uid}`);
        if (storedCart) {
          const parsedCart = JSON.parse(storedCart);
          setCartItems(parsedCart);
          previousCartCount.current = parsedCart.reduce((acc: number, item: CartItem) => acc + item.quantity, 0);
        } else {
          setCartItems([]);
          previousCartCount.current = 0;
        }
      } catch (error) {
        console.error("Failed to load cart from localStorage:", error);
        setCartItems([]);
      }
    } else {
        setCartItems([]);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      try {
        localStorage.setItem(`${CART_STORAGE_KEY}-${user.uid}`, JSON.stringify(cartItems));
        
        const currentCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
        const prevCount = previousCartCount.current;

        if (currentCartCount > prevCount) {
           toast({
              title: "¡Agregado!",
              description: `Un producto fue agregado a tu carrito.`,
          });
        }
        previousCartCount.current = currentCartCount;

      } catch (error) {
        console.error("Failed to save cart to localStorage:", error);
      }
    }
  }, [cartItems, user, toast]);

  const addToCart = useCallback(async (itemToAdd: CartItem) => {
    if (!itemToAdd.sellerId) {
        toast({ variant: 'destructive', title: "Error", description: "Falta la información del vendedor." });
        console.error("addToCart: Se intentó agregar un item sin sellerId", itemToAdd);
        return;
    }

    const product = await getProductById(itemToAdd.sellerId, itemToAdd.productId);
    
    if (!product) {
        toast({ variant: 'destructive', title: "Producto no encontrado" });
        return;
    }
    
    if (!product.isActive) {
        toast({ variant: 'destructive', title: "Producto no disponible", description: "Este producto ya no está a la venta." });
        return;
    }

    if (itemToAdd.selected_variants) {
      for (const group of itemToAdd.selected_variants) {
          for (const selectedOpt of group.selectedOptions) {
              const variantGroup = product.variants.find(vg => vg.variantGroup === group.variantGroup);
              const variantOption = variantGroup?.options.find(vo => vo.id === selectedOpt.id);
              if (!variantOption || (selectedOpt.quantity + (selectedOpt.extraQuantity || 0)) > variantOption.stock) {
                  toast({ 
                      variant: 'destructive', 
                      title: "Stock insuficiente",
                      description: `No hay suficiente stock para la opción "${selectedOpt.label}".`
                  });
                  return;
              }
          }
      }
    }


    setCartItems((prevItems) => {
        const mustClearCart = prevItems.length > 0 && prevItems[0].sellerId !== itemToAdd.sellerId;
        if (mustClearCart) {
            toast({ variant: 'destructive', title: "Carrito de otro vendedor", description: "Solo puedes agregar productos de un mismo vendedor a la vez. Tu carrito ha sido vaciado." });
        }
        const currentItems = mustClearCart ? [] : prevItems;

        const itemIdentifierToAdd = getCartItemIdentifier(itemToAdd);
        const existingItemIndex = currentItems.findIndex(i => getCartItemIdentifier(i) === itemIdentifierToAdd);

        if (existingItemIndex > -1) {
            const newItems = [...currentItems];
            const existingItem = newItems[existingItemIndex];
            const newQuantity = existingItem.quantity + itemToAdd.quantity;
            const newTotalPrice = existingItem.totalPrice + itemToAdd.totalPrice;

            newItems[existingItemIndex] = { ...existingItem, quantity: newQuantity, totalPrice: newTotalPrice };
            return newItems;
        }
        return [...currentItems, itemToAdd];
    });
  }, [getProductById, toast]);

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
          toast({ variant: 'destructive', title: "Error", description: "No se pudo encontrar el producto para actualizar."});
          return;
      }

      if (newQuantity > product.stock) {
          toast({ variant: 'destructive', title: 'Stock insuficiente' });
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
    if(user) {
        try {
            localStorage.removeItem(`${CART_STORAGE_KEY}-${user.uid}`);
        } catch(e) {
            console.error("Failed to remove cart from storage", e);
        }
    }
  }, [user]);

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
  }), [cartItems, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, totalPrice]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

    