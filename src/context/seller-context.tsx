
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Seller, SellerContextType } from "@/types";
import { initialSellersData } from "@/lib/data/sellers";


const SELLERS_STORAGE_KEY = 'saborlocalrc-sellers';

export const SellerContext = createContext<SellerContextType | undefined>(undefined);

export const SellerProvider = ({ children }: { children: ReactNode }) => {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedSellers = localStorage.getItem(SELLERS_STORAGE_KEY);
      if (storedSellers) {
        setSellers(JSON.parse(storedSellers));
      } else {
        setSellers(initialSellersData);
      }
    } catch (error) {
      console.error("Failed to access localStorage for sellers:", error);
      setSellers(initialSellersData);
    } finally {
        setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        // Avoid saving initial data if it's still there and unchanged.
        if (sellers.length > 0 || localStorage.getItem(SELLERS_STORAGE_KEY) !== null) {
            localStorage.setItem(SELLERS_STORAGE_KEY, JSON.stringify(sellers));
        }
      } catch (error) {
        console.error("Failed to save sellers to localStorage:", error);
      }
    }
  }, [sellers, isLoaded]);

  const getSellerById = useCallback((id: string): Seller | null => {
    return sellers.find(s => s.id === id) || null;
  }, [sellers]);

  const updateSeller = useCallback((updatedSeller: Seller) => {
    setSellers(prevSellers => {
        const exists = prevSellers.some(s => s.id === updatedSeller.id);
        if (exists) {
            return prevSellers.map(s => s.id === updatedSeller.id ? updatedSeller : s);
        }
        return [...prevSellers, updatedSeller];
    });
  }, []);

  const value = useMemo(() => ({
    sellers,
    getSellerById,
    updateSeller,
    isLoaded
  }), [sellers, getSellerById, updateSeller, isLoaded]);

  return (
    <SellerContext.Provider value={value}>
      {children}
    </SellerContext.Provider>
  );
};
