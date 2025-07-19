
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
        // Combine stored sellers with initial sellers, giving precedence to stored ones
        const parsedSellers = JSON.parse(storedSellers);
        const combinedSellers = [...parsedSellers];
        initialSellersData.forEach(initialSeller => {
            if (!combinedSellers.some(s => s.id === initialSeller.id)) {
                combinedSellers.push(initialSeller);
            }
        });
        setSellers(combinedSellers);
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

  const addSellerRating = useCallback((sellerId: string, newRating: number) => {
    setSellers(prev => 
      prev.map(seller => {
        if (seller.id === sellerId) {
          const currentReputation = seller.reputation || { average: 0, count: 0 };
          const newCount = currentReputation.count + 1;
          const newAverage = ((currentReputation.average * currentReputation.count) + newRating) / newCount;
          return {
            ...seller,
            reputation: {
              average: newAverage,
              count: newCount
            }
          };
        }
        return seller;
      })
    );
  }, []);

  const value = useMemo(() => ({
    sellers,
    getSellerById,
    updateSeller,
    addSellerRating,
    isLoaded
  }), [sellers, getSellerById, updateSeller, addSellerRating, isLoaded]);

  return (
    <SellerContext.Provider value={value}>
      {children}
    </SellerContext.Provider>
  );
};
