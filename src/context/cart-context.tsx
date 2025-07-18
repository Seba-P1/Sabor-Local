
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext } from "react";
import type { Product, CartItem, CartContextType } from "@/types";
import { ProductContext } from "./product-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const productContext = useContext(ProductContext);
  const { user } = useAuth();
  const { toast } = useToast();

  if (!productContext) {
    throw new Error("CartProvider must be used within a ProductProvider");
  }

  const { decreaseStock: decreaseProductStock, getProductById } = productContext;

  const addToCart = (product: Product) => {
    // Check if adding this item would be from a different seller
    if (cartItems.length > 0) {
      const firstItemProduct = getProductById(cartItems[0].id);
      if (firstItemProduct && firstItemProduct.seller.id !== product.seller.id) {
          toast({
              variant: 'destructive',
              title: "Carrito de otro vendedor",
              description: "Solo puedes agregar productos de un mismo vendedor a la vez. Por favor, vacía tu carrito actual para continuar."
          });
          return; // Stop execution
      }
    }
    
    setCartItems((prevItems) => {
      const existingItem = prevItems.find((item) => item.id === product.id);
      if (existingItem) {
        if (existingItem.quantity < product.stock) {
           return prevItems.map((item) =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        } else {
            // This toast is safe because it's conditional and doesn't always run
            // but the ideal fix moves all toasts out. For now, we address the main one.
            return prevItems; // Don't update state
        }
      }
       if (product.stock > 0) {
        return [...prevItems, { id: product.id, quantity: 1, price: product.price }];
      } else {
        return prevItems; // Don't update state
      }
    });

    const existingItem = cartItems.find((item) => item.id === product.id);
    if(existingItem && existingItem.quantity >= product.stock) {
        toast({
            variant: 'destructive',
            title: "Stock insuficiente",
            description: `No puedes agregar más de ${product.stock} unidades de ${product.name}.`
        });
    } else if (product.stock <= 0 && !existingItem) {
        toast({
            variant: 'destructive',
            title: "Producto agotado",
            description: `${product.name} no está disponible.`
        });
    }
  };

  const removeFromCart = (productId: string) => {
    setCartItems((prevItems) =>
      prevItems.filter((item) => item.id !== productId)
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
          item.id === productId ? { ...item, quantity } : item
        )
      );
    }
  };
  
  const decreaseStock = (productId: string, quantity: number) => {
    decreaseProductStock(productId, quantity);
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = useMemo(() => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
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

    

