
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Product, ProductContextType, Seller } from "@/types";

const defaultSeller: Seller = {
  id: 'seller-1',
  name: 'Doña Elvira',
  avatar: 'https://placehold.co/100x100.png',
  address: 'Av. Siempre Viva 742, Springfield',
  phone: '11-2233-4455'
}

const initialProducts: Product[] = [
    {
      id: "1",
      name: "Pizza Muzzarella Grande",
      description: "Clásica pizza de muzzarella con salsa de tomate casera y aceitunas verdes.",
      price: 8500,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "pizza mozzarella",
      category: "Pizzas",
      seller: defaultSeller,
      stock: 10,
    },
    {
      id: "2",
      name: "Hamburguesa Doble Cheddar",
      description: "Doble medallón de carne, doble cheddar, panceta y salsa especial.",
      price: 7500,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "cheeseburger bacon",
      category: "Hamburguesas",
      seller: defaultSeller,
      stock: 15,
    },
    {
      id: "3",
      name: "Docena de Empanadas",
      description: "Empanadas de carne cortada a cuchillo, jugosas y sabrosas.",
      price: 9000,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "empanadas meat",
      category: "Empanadas",
      seller: defaultSeller,
      stock: 20,
    },
    {
      id: "4",
      name: "Sandwich de Milanesa Completo",
      description: "Milanesa de ternera, lechuga, tomate, jamón, queso y huevo frito.",
      price: 6800,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "schnitzel sandwich",
      category: "Sándwiches",
      seller: defaultSeller,
      stock: 5,
    },
     {
      id: "5",
      name: "Sushi - 20 Piezas Variadas",
      description: "Selección del chef con 20 piezas de sushi fresco y rolls.",
      price: 12500,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "sushi assortment",
      category: "Sushi",
      seller: defaultSeller,
      stock: 8,
    },
    {
      id: "6",
      name: "1/4 kg de Helado Artesanal",
      description: "Dos sabores a elección del mejor helado artesanal.",
      price: 3500,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "ice cream",
      category: "Helados",
      seller: defaultSeller,
      stock: 30,
    },
];

const PRODUCTS_STORAGE_KEY = 'saborlocalrc-products';

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
      if (storedProducts) {
        setProducts(JSON.parse(storedProducts));
      } else {
        // If nothing is in storage, initialize with default products and save
        setProducts(initialProducts);
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(initialProducts));
      }
    } catch (error) {
      console.error("Failed to access localStorage:", error);
      // Fallback to initial products if localStorage is unavailable
      setProducts(initialProducts);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    // Save to localStorage whenever products change, but only after initial load
    if (isLoaded) {
      try {
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
      } catch (error) {
        console.error("Failed to save to localStorage:", error);
      }
    }
  }, [products, isLoaded]);

  const addProduct = useCallback((productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => {
    const newProduct: Product = {
      ...productData,
      id: new Date().getTime().toString(),
      seller: seller,
    };
    setProducts((prevProducts) => [newProduct, ...prevProducts]);
  }, []);

  const removeProduct = useCallback((productId: string) => {
    setProducts((prevProducts) => prevProducts.filter(p => p.id !== productId));
  }, []);
  
  const decreaseStock = useCallback((productId: string, quantity: number) => {
    setProducts(prevProducts =>
      prevProducts.map(p =>
        p.id === productId ? { ...p, stock: Math.max(0, p.stock - quantity) } : p
      )
    );
  }, []);

  const value = useMemo(() => ({
    products,
    addProduct,
    removeProduct,
    decreaseStock,
  }), [products, addProduct, removeProduct, decreaseStock]);

  return (
    <ProductContext.Provider value={value}>
      {isLoaded ? children : null}
    </ProductContext.Provider>
  );
};
