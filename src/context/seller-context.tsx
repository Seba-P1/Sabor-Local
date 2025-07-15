
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Seller, SellerContextType, SellerType } from "@/types";

const defaultSeller: Seller = {
  id: 'seller-1',
  name: 'Doña Elvira',
  sellerType: 'cocinera',
  avatar: 'https://placehold.co/100x100.png',
  address: 'Av. Siempre Viva 742, Springfield',
  phone: '11-2233-4455',
  bio: 'Las mejores empanadas caseras de la ciudad, con recetas de la abuela.'
};

const initialSellers: Seller[] = [defaultSeller];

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
        setSellers(initialSellers);
        localStorage.setItem(SELLERS_STORAGE_KEY, JSON.stringify(initialSellers));
      }
    } catch (error) {
      console.error("Failed to access localStorage for sellers:", error);
      setSellers(initialSellers);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(SELLERS_STORAGE_KEY, JSON.stringify(sellers));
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
  }), [sellers, getSellerById, updateSeller]);

  return (
    <SellerContext.Provider value={value}>
      {isLoaded ? children : null}
    </SellerContext.Provider>
  );
};
