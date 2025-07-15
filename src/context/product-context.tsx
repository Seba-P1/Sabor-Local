
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { SellerContext } from "./seller-context";

const initialProducts: Product[] = [];

const PRODUCTS_STORAGE_KEY = 'saborlocalrc-products';

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const sellerContext = useContext(SellerContext);

  if (!sellerContext) {
    throw new Error("ProductProvider must be used within a SellerProvider");
  }

  const { getSellerById } = sellerContext;

  useEffect(() => {
      try {
        const storedProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
        if (storedProducts) {
          // Note: Seller data might be stale here if sellers context updates.
          // This is a limitation of this architecture. For a real app,
          // a better state management or data fetching strategy would be needed.
          const parsedProducts = JSON.parse(storedProducts).map((p: Product) => ({
            ...p,
            seller: getSellerById(p.seller.id) || p.seller 
          }));
          setProducts(parsedProducts);
        } else {
          setProducts(initialProducts);
        }
      } catch (error) {
        console.error("Failed to access localStorage for products:", error);
        setProducts(initialProducts);
      } finally {
        setIsLoaded(true);
      }
  }, [getSellerById]);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
      } catch (error) {
        console.error("Failed to save products to localStorage:", error);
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

  const updateProduct = useCallback((updatedProduct: Product) => {
    setProducts((prevProducts) => 
        prevProducts.map(p => p.id === updatedProduct.id ? updatedProduct : p)
    );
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
    updateProduct,
    decreaseStock,
  }), [products, addProduct, removeProduct, updateProduct, decreaseStock]);

  return (
    <ProductContext.Provider value={value}>
      {isLoaded ? children : null}
    </ProductContext.Provider>
  );
};
