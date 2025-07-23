

"use client";

import type { ReactNode } from "react";
import { createContext, useState, useEffect, useMemo, useContext, useCallback, useRef } from "react";
import type { Product, CartItem, CartContextType, SelectedVariant } from "@/types";
import { ProductContext } from "./product-context";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const CART_STORAGE_KEY = 'saborlocalrc-cart';

const getCartItemIdentifier = (item: CartItem): string => {
    const variantsId = item.selected_variants
        .flatMap(v => v.selectedOptions.map(o => `${v.variantGroup}:${o.id}:${o.quantity}:${o.extraQuantity || 0}`))
        .sort()
        .join(';');
    return `${item.productId}::${variantsId || 'no-variant'}`;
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

  const { getProductById } = productContext;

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

    // Comprehensive stock check for variants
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

    if (cartItems.length > 0) {
      const firstProductInCart = await getProductById(cartItems[0].productId);
      if (firstProductInCart && firstProductInCart.seller.id !== product.seller.id) {
          toast({ variant: 'destructive', title: "Carrito de otro vendedor", description: "Solo puedes agregar productos de un mismo vendedor a la vez." });
          return;
      }
    }
    
    setCartItems((prevItems) => {
        const itemIdentifierToAdd = getCartItemIdentifier(itemToAdd);
        const existingItemIndex = prevItems.findIndex(i => getCartItemIdentifier(i) === itemIdentifierToAdd);

        if(existingItemIndex > -1) {
            const newItems = [...prevItems];
            const existingItem = newItems[existingItemIndex];
            const newQuantity = existingItem.quantity + itemToAdd.quantity;
            const newTotalPrice = existingItem.totalPrice + itemToAdd.totalPrice;

            newItems[existingItemIndex] = { ...existingItem, quantity: newQuantity, totalPrice: newTotalPrice };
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
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
