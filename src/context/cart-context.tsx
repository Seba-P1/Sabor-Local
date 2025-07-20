
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext, useCallback, useRef } from "react";
import type { Product, CartItem, CartContextType } from "@/types";
import { ProductContext } from "./product-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

const CART_STORAGE_KEY = 'saborlocalrc-cart';

const getCartItemIdentifier = (item: CartItem): string => {
    const flavorsId = item.selected_flavors
        .map(f => `${f.name}x${f.quantity}`)
        .sort()
        .join(',');
    return `${item.productId}::${item.quantity}::${flavorsId}`;
}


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
          previousCartCount.current = parsedCart.length;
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


  if (!productContext) {
    throw new Error("CartProvider must be used within a ProductProvider");
  }

  const { decreaseStock: decreaseProductStock, getProductById } = productContext;

  const addToCart = useCallback(async (itemToAdd: CartItem) => {
    const product = await getProductById(itemToAdd.productId);
    
    if (!product) {
        toast({ variant: 'destructive', title: "Producto no encontrado" });
        return;
    }
    
    if (!product.isActive) {
        toast({ variant: 'destructive', title: "Producto no disponible", description: "Este producto ya no está a la venta." });
        return;
    }

    // CRITICAL FIX: Check against total quantity in cart + new quantity
    const quantityInCart = cartItems
      .filter(item => item.productId === itemToAdd.productId)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (quantityInCart + itemToAdd.quantity > product.stock) {
        toast({ 
            variant: 'destructive', 
            title: "Stock insuficiente",
            description: `Solo quedan ${product.stock} unidades disponibles. Ya tienes ${quantityInCart} en tu carrito.`
        });
        return;
    }

    if (cartItems.length > 0) {
      const firstProductInCart = await getProductById(cartItems[0].productId);
      if (firstProductInCart && firstProductInCart.seller.id !== product.seller.id) {
          toast({ variant: 'destructive', title: "Carrito de otro vendedor", description: "Solo puedes agregar productos de un mismo vendedor a la vez." });
          return;
      }
    }
    
    setCartItems((prevItems) => {
      return [...prevItems, itemToAdd];
    });
  }, [getProductById, cartItems, toast]);

  const removeFromCart = (itemIdentifier: string) => {
    setCartItems((prevItems) =>
      prevItems.filter(item => getCartItemIdentifier(item) !== itemIdentifier)
    );
  };

  const updateQuantity = async (itemIdentifier: string, newQuantity: number) => {
      if (newQuantity <= 0) {
          removeFromCart(itemIdentifier);
          return;
      }
      
      const itemToUpdate = cartItems.find(item => getCartItemIdentifier(item) === itemIdentifier);
      if (!itemToUpdate) return;
      
      const product = await getProductById(itemToUpdate.productId);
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
                  return {
                      ...item,
                      quantity: newQuantity,
                      totalPrice: newQuantity * item.basePrice
                  };
              }
              return item;
          })
      );
  };
  
  const decreaseStock = (productId: string, quantity: number) => {
    const productInCart = cartItems.find(item => item.productId === productId);
    if(productInCart){
        getProductById(productId).then(p => {
            if(p) decreaseProductStock(p.seller.id, productId, quantity);
        })
    }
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
    return cartItems.reduce((acc, item) => acc + item.quantity, 0);
  }, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.totalPrice, 0);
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
