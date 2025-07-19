
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext, useCallback, useRef } from "react";
import type { Product, CartItem, CartContextType, SelectedVariant } from "@/types";
import { ProductContext } from "./product-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const CART_STORAGE_KEY = 'saborlocalrc-cart';

export const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const productContext = useContext(ProductContext);
  const { user } = useAuth();
  const { toast } = useToast();
  const previousCartCount = useRef(0);

   useEffect(() => {
    if (user) {
      try {
        const storedCart = localStorage.getItem(`${CART_STORAGE_KEY}-${user.uid}`);
        if (storedCart) {
          const parsedCart = JSON.parse(storedCart);
          setCartItems(parsedCart);
          previousCartCount.current = parsedCart.reduce((count: number, item: CartItem) => count + item.quantity, 0);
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
        
        const currentCartCount = cartItems.reduce((count, item) => count + item.quantity, 0);

        if (currentCartCount > previousCartCount.current) {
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


  if (!productContext) {
    throw new Error("CartProvider must be used within a ProductProvider");
  }

  const { decreaseStock: decreaseProductStock, getProductById } = productContext;

  const addToCart = useCallback((itemToAdd: CartItem) => {
    const product = getProductById(itemToAdd.productId);
    
    if (!product || !product.isActive) {
        toast({
            variant: 'destructive',
            title: "Producto no disponible",
            description: "Este producto ya no está a la venta o no se pudo encontrar.",
        });
        return;
    }
    
    const totalNewItems = itemToAdd.selectedVariants.reduce((sum, v) => sum + v.quantity, 0) || itemToAdd.quantity;
    if (totalNewItems > product.stock) {
        toast({
            variant: 'destructive',
            title: "Producto agotado",
            description: `No hay suficiente stock para ${product.name}.`,
        });
        return;
    }

    if (cartItems.length > 0) {
      const firstItemInCart = getProductById(cartItems[0].productId);
      if (firstItemInCart && firstItemInCart.seller.id !== product.seller.id) {
          toast({
              variant: 'destructive',
              title: "Carrito de otro vendedor",
              description: "Solo puedes agregar productos de un mismo vendedor a la vez. Por favor, vacía tu carrito actual para continuar."
          });
          return;
      }
    }
    
    setCartItems((prevItems) => {
      const existingItemIndex = prevItems.findIndex((item) => item.productId === itemToAdd.productId);

      if (existingItemIndex > -1) {
        const newItems = [...prevItems];
        newItems[existingItemIndex] = itemToAdd;
        return newItems;
      }
      
      return [...prevItems, itemToAdd];
    });
  }, [getProductById, cartItems, toast]);

  const removeFromCart = (productId: string) => {
    setCartItems((prevItems) =>
      prevItems.filter((item) => item.productId !== productId)
    );
  };

  const updateQuantity = (productId: string, quantity: number) => {
    const product = getProductById(productId);
    if (!product) return;

    if (quantity > product.stock) {
        toast({
            variant: 'destructive',
            title: "Stock insuficiente",
            description: `Solo quedan ${product.stock} unidades de ${product.name}.`
        })
        quantity = product.stock;
    }

    if (quantity <= 0) {
      removeFromCart(productId);
    } else {
      setCartItems((prevItems) =>
        prevItems.map((item) =>
          item.productId === productId ? { ...item, quantity } : item
        )
      );
    }
  };
  
  const decreaseStock = (productId: string, quantity: number) => {
    decreaseProductStock(productId, quantity);
  };

  const clearCart = () => {
    setCartItems([]);
    if(user) {
        try {
            localStorage.removeItem(`${CART_STORAGE_KEY}-${user.uid}`);
        } catch(e) {
            console.error("Failed to remove cart from storage", e);
        }
    }
  };

  const cartCount = useMemo(() => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce((total, item) => {
        const variantsPrice = item.selectedVariants.reduce((sum, v) => sum + (v.priceModifier * v.quantity), 0);
        return total + (item.basePrice * item.quantity) + variantsPrice;
    }, 0);
  }, [cartItems]);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        totalPrice,
        decreaseStock
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
