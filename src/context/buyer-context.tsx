
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Buyer, BuyerContextType } from "@/types";

const BUYERS_STORAGE_KEY = 'saborlocalrc-buyers';

export const BuyerContext = createContext<BuyerContextType | undefined>(undefined);

export const BuyerProvider = ({ children }: { children: ReactNode }) => {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedBuyers = localStorage.getItem(BUYERS_STORAGE_KEY);
      if (storedBuyers) {
        setBuyers(JSON.parse(storedBuyers));
      }
    } catch (error) {
      console.error("Failed to access localStorage for buyers:", error);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(BUYERS_STORAGE_KEY, JSON.stringify(buyers));
      } catch (error) {
        console.error("Failed to save buyers to localStorage:", error);
      }
    }
  }, [buyers, isLoaded]);

  const getBuyerById = useCallback((id: string): Buyer | null => {
    return buyers.find(b => b.id === id) || null;
  }, [buyers]);

  const updateBuyer = useCallback((updatedBuyer: Buyer) => {
    setBuyers(prevBuyers => {
        const exists = prevBuyers.some(b => b.id === updatedBuyer.id);
        if (exists) {
            return prevBuyers.map(b => b.id === updatedBuyer.id ? updatedBuyer : b);
        }
        return [...prevBuyers, updatedBuyer];
    });
  }, []);

  const addBuyerRating = useCallback((buyerId: string, newRating: number) => {
    setBuyers(prev => 
      prev.map(buyer => {
        if (buyer.id === buyerId) {
          const currentReputation = buyer.reputation || { average: 0, count: 0 };
          const newCount = currentReputation.count + 1;
          const newAverage = ((currentReputation.average * currentReputation.count) + newRating) / newCount;
          return {
            ...buyer,
            reputation: {
              average: newAverage,
              count: newCount
            }
          };
        }
        return buyer;
      })
    );
  }, []);

  const value = useMemo(() => ({
    buyers,
    getBuyerById,
    updateBuyer,
    addBuyerRating
  }), [buyers, getBuyerById, updateBuyer, addBuyerRating]);

  return (
    <BuyerContext.Provider value={value}>
      {isLoaded ? children : null}
    </BuyerContext.Provider>
  );
};
