
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext, useCallback, useRef } from "react";
import type { Product, CartItem, CartContextType, SelectedVariant } from "@/types";
import { ProductContext } from "./product-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const CART_STORAGE_KEY = 'saborlocalrc-cart';

function areVariantsEqual(vars1: SelectedVariant[], vars2: SelectedVariant[]): boolean {
    if (vars1.length !== vars2.length) return false;
    const sortedVars1 = [...vars1].sort((a, b) => a.variantId.localeCompare(b.variantId));
    const sortedVars2 = [...vars2].sort((a, b) => a.variantId.localeCompare(b.variantId));
    return sortedVars1.every((v, i) => v.variantId === sortedVars2[i].variantId && v.quantity === sortedVars2[i].quantity);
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
        
        const currentCartCount = cartItems.length;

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
        toast({ variant: 'destructive', title: "Producto no disponible" });
        return;
    }
    
    const totalNewItems = itemToAdd.selectedVariants.reduce((sum, v) => sum + v.quantity, 0) || itemToAdd.quantity;
    if (totalNewItems > product.stock) {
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
        const existingItemIndex = prevItems.findIndex(item => 
            item.productId === itemToAdd.productId && areVariantsEqual(item.selectedVariants, itemToAdd.selectedVariants)
        );

        if (existingItemIndex > -1) {
            const newItems = [...prevItems];
            const existingItem = newItems[existingItemIndex];
            const newQuantity = existingItem.quantity + itemToAdd.quantity;
            
            if(newQuantity * totalNewItems > product.stock) {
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

  const removeFromCart = (productId: string, variants: SelectedVariant[]) => {
    setCartItems((prevItems) =>
      prevItems.filter(item => !(item.productId === productId && areVariantsEqual(item.selectedVariants, variants)))
    );
  };

  const updateQuantity = (productId: string, quantity: number, variants: SelectedVariant[]) => {
    const product = getProductById(productId);
    if (!product) return;
    
    const totalVariantsPerItem = variants.reduce((sum, v) => sum + v.quantity, 0) || 1;

    if (quantity * totalVariantsPerItem > product.stock) {
        toast({ variant: 'destructive', title: "Stock insuficiente" });
        quantity = Math.floor(product.stock / totalVariantsPerItem);
    }

    if (quantity <= 0) {
      removeFromCart(productId, variants);
    } else {
      setCartItems((prevItems) =>
        prevItems.map((item) => {
          if (item.productId === productId && areVariantsEqual(item.selectedVariants, variants)) {
            const unitPrice = item.totalPrice / item.quantity;
            return { ...item, quantity, totalPrice: unitPrice * quantity };
          }
          return item;
        })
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
