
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

  useEffect(() => {
    // Si el usuario cambia (login/logout), limpiar el carrito.
    clearCart();
  }, [user]);

  const addToCart = (product: Product) => {
    setCartItems((prevItems) => {
      // Check if adding this item would be from a different seller
      if (prevItems.length > 0) {
        const firstItemProduct = getProductById(prevItems[0].id);
        if (firstItemProduct && firstItemProduct.seller.id !== product.seller.id) {
            toast({
                variant: 'destructive',
                title: "Carrito de otro vendedor",
                description: "Solo puedes agregar productos de un mismo vendedor a la vez. Por favor, vacía tu carrito actual para continuar."
            });
            return prevItems;
        }
      }
      
      const existingItem = prevItems.find((item) => item.id === product.id);
      if (existingItem) {
        if (existingItem.quantity < product.stock) {
           return prevItems.map((item) =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        } else {
            toast({
                variant: 'destructive',
                title: "Stock insuficiente",
                description: `No puedes agregar más de ${product.stock} unidades de ${product.name}.`
            })
            return prevItems;
        }
      }
       if (product.stock > 0) {
        return [...prevItems, { id: product.id, quantity: 1, price: product.price }];
      } else {
        toast({
            variant: 'destructive',
            title: "Producto agotado",
            description: `${product.name} no está disponible.`
        })
        return prevItems;
      }
    });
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

    
