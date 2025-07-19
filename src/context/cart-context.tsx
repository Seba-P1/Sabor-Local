
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext } from "react";
import type { Product, CartItem, CartContextType } from "@/types";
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

   useEffect(() => {
    if (user) {
      try {
        const storedCart = localStorage.getItem(`${CART_STORAGE_KEY}-${user.uid}`);
        if (storedCart) {
          setCartItems(JSON.parse(storedCart));
        } else {
          setCartItems([]);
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
      } catch (error) {
        console.error("Failed to save cart to localStorage:", error);
      }
    }
  }, [cartItems, user]);


  if (!productContext) {
    throw new Error("CartProvider must be used within a ProductProvider");
  }

  const { decreaseStock: decreaseProductStock, getProductById } = productContext;

  const addToCart = (productToAdd: Product) => {
    // Always get the freshest product data
    const product = getProductById(productToAdd.id);
    
    if (!product || !product.isActive) {
        toast({
            variant: 'destructive',
            title: "Producto no disponible",
            description: "Este producto ya no está a la venta.",
        });
        return;
    }
    
    if (product.stock <= 0) {
        toast({
            variant: 'destructive',
            title: "Producto agotado",
            description: `${product.name} no tiene stock disponible.`,
        });
        return;
    }

    if (cartItems.length > 0) {
      const firstItemInCart = getProductById(cartItems[0].id);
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
      const existingItem = prevItems.find((item) => item.id === product.id);

      if (existingItem) {
        if (existingItem.quantity < product.stock) {
           toast({
              title: "¡Agregado!",
              description: `${product.name} fue agregado a tu carrito.`,
           });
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
            });
            return prevItems;
        }
      }
      
      toast({
          title: "¡Agregado!",
          description: `${product.name} fue agregado a tu carrito.`,
      });
      return [...prevItems, { id: product.id, quantity: 1, price: product.price }];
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
