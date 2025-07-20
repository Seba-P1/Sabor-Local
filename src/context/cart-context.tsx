
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext, useCallback, useRef } from "react";
import type { Product, CartItem, CartContextType, SelectedFlavor } from "@/types";
import { ProductContext } from "./product-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const CART_STORAGE_KEY = 'saborlocalrc-cart';

const getCartItemIdentifier = (item: CartItem): string => {
    const presentationId = item.selected_presentation.label;
    const flavorsId = item.selected_flavors
        .map(f => `${f.name}x${f.quantity}`)
        .sort()
        .join(',');
    return `${item.productId}::${presentationId}::${flavorsId}`;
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

  const addToCart = useCallback((itemToAdd: CartItem) => {
    const product = getProductById(itemToAdd.productId);
    
    if (!product || !product.isActive) {
        toast({ variant: 'destructive', title: "Producto no disponible" });
        return;
    }
    
    // Check stock for this specific item
    const requiredStock = itemToAdd.quantity * itemToAdd.selected_presentation.unit_quantity;
    if (requiredStock > product.stock) {
        toast({ variant: 'destructive', title: "Producto agotado" });
        return;
    }

    if (cartItems.length > 0) {
      const firstItemInCart = getProductById(cartItems[0].productId);
      if (firstItemInCart && firstItemInCart.seller.id !== product.seller.id) {
          toast({ variant: 'destructive', title: "Carrito de otro vendedor", description: "Solo puedes agregar productos de un mismo vendedor a la vez." });
          return;
      }
    }
    
    setCartItems((prevItems) => {
        const newItemIdentifier = getCartItemIdentifier(itemToAdd);
        const existingItemIndex = prevItems.findIndex(item => getCartItemIdentifier(item) === newItemIdentifier);

        if (existingItemIndex > -1) {
            const newItems = [...prevItems];
            const existingItem = newItems[existingItemIndex];
            const newQuantity = existingItem.quantity + itemToAdd.quantity;
            
            const totalUnits = newQuantity * existingItem.selected_presentation.unit_quantity;
            if(totalUnits > product.stock) {
                 toast({ variant: 'destructive', title: "Stock insuficiente" });
                 return prevItems;
            }

            existingItem.quantity = newQuantity;
            existingItem.totalPrice = existingItem.totalPrice + itemToAdd.totalPrice;
            return newItems;
        }
        
        return [...prevItems, itemToAdd];
    });
  }, [getProductById, cartItems, toast]);

  const removeFromCart = (itemIdentifier: string) => {
    setCartItems((prevItems) =>
      prevItems.filter(item => getCartItemIdentifier(item) !== itemIdentifier)
    );
  };

  const updateQuantity = (itemIdentifier: string, newQuantity: number) => {
    setCartItems((prevItems) => {
        const itemIndex = prevItems.findIndex(i => getCartItemIdentifier(i) === itemIdentifier);
        if (itemIndex === -1) return prevItems;

        const item = prevItems[itemIndex];
        const product = getProductById(item.productId);
        if (!product) return prevItems;
        
        const totalUnitsRequired = newQuantity * item.selected_presentation.unit_quantity;

        if (totalUnitsRequired > product.stock) {
            toast({ variant: 'destructive', title: "Stock insuficiente" });
            newQuantity = Math.floor(product.stock / item.selected_presentation.unit_quantity);
        }

        if (newQuantity <= 0) {
            const newCart = [...prevItems];
            newCart.splice(itemIndex, 1);
            return newCart;
        } else {
            return prevItems.map((cartItem, index) => {
                if (index === itemIndex) {
                    const pricePerSet = cartItem.totalPrice / cartItem.quantity;
                    return { ...cartItem, quantity: newQuantity, totalPrice: pricePerSet * newQuantity };
                }
                return cartItem;
            });
        }
    });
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
