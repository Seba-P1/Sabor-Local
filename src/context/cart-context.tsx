

"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext, useCallback, useRef } from "react";
import type { Product, CartItem, CartContextType, SelectedFlavor } from "@/types";
import { ProductContext } from "./product-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const CART_STORAGE_KEY = 'saborlocalrc-cart';

const getCartItemIdentifier = (item: CartItem): string => {
    const presentationsId = item.selected_presentations
        .map(p => `${p.label}x${p.quantity}`)
        .sort()
        .join(';');
    const flavorsId = item.selected_flavors
        .map(f => `${f.name}x${f.quantity}`)
        .sort()
        .join(',');
    return `${item.productId}::${presentationsId}::${flavorsId}`;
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
    
    let totalUnitsRequired = 0;
    itemToAdd.selected_presentations.forEach(p => {
        totalUnitsRequired += p.quantity * p.unit_quantity;
    });

    if (totalUnitsRequired > product.stock) {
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
      // For this simplified model, we always add as a new item.
      // A more complex logic could try to merge items, but it's prone to errors.
      return [...prevItems, itemToAdd];
    });
  }, [getProductById, cartItems, toast]);

  const removeFromCart = (itemIdentifier: string) => {
    setCartItems((prevItems) =>
      prevItems.filter(item => getCartItemIdentifier(item) !== itemIdentifier)
    );
  };

  const updateQuantity = (itemIdentifier: string, newQuantity: number) => {
    // This function is now complex due to the new cart structure.
    // For now, removing and re-adding from the product card is the intended flow.
    // We'll just remove the item if quantity is set to 0.
    if (newQuantity <= 0) {
        removeFromCart(itemIdentifier);
    } else {
        toast({ title: "Función no disponible", description: "Por favor, elimina el producto y vuelve a agregarlo con la cantidad deseada."});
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
    // cartCount now represents the number of individual items in the cart, not total quantity.
    return cartItems.length;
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
