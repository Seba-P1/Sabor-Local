
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback } from "react";
import type { Product, ProductContextType, Seller } from "@/types";

const defaultSeller: Seller = {
  id: 'seller-1',
  name: 'Doña Elvira',
  avatar: 'https://placehold.co/100x100.png'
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
    },
];


export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>(initialProducts);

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

  const value = useMemo(() => ({
    products,
    addProduct,
    removeProduct,
  }), [products, addProduct, removeProduct]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
