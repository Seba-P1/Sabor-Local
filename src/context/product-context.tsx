
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { SellerContext } from "./seller-context";

const PRODUCTS_STORAGE_KEY = 'saborlocalrc-products';

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const sellerContext = useContext(SellerContext);

  useEffect(() => {
    if (!sellerContext || !sellerContext.isLoaded) {
      return;
    }
  
    const { getSellerById } = sellerContext;
    try {
      const storedProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
      if (storedProducts) {
        const parsedProducts = JSON.parse(storedProducts).map((p: any) => {
            const seller = getSellerById(p.seller.id) || p.seller;
            return {
              ...p,
              images: p.images || (p.image ? [p.image] : []),
              basePrice: p.basePrice || p.price || 0,
              presentation_options: p.presentation_options || [],
              flavors: p.flavors || [],
              seller: seller 
            };
        });
        setProducts(parsedProducts);
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error("Failed to access localStorage for products:", error);
      setProducts([]);
    } finally {
      setIsLoaded(true);
    }
  }, [sellerContext]);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products.map(p => ({...p, seller: {id: p.seller.id}}))));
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
  
  const getProductById = useCallback((id: string): Product | null => {
      const product = products.find(p => p.id === id);
      if (product && !product.seller.name && sellerContext) {
        const fullSeller = sellerContext.getSellerById(product.seller.id);
        if (fullSeller) {
          return {...product, seller: fullSeller };
        }
      }
      return product || null;
  }, [products, sellerContext]);

  const value = useMemo(() => ({
    products,
    addProduct,
    removeProduct,
    updateProduct,
    decreaseStock,
    getProductById,
    isLoaded
  }), [products, addProduct, removeProduct, updateProduct, decreaseStock, getProductById, isLoaded]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
