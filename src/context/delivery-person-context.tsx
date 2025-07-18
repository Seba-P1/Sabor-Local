
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { DeliveryPerson, DeliveryPersonContextType } from "@/types";

const DELIVERY_PERSONS_STORAGE_KEY = 'saborlocalrc-delivery-persons';

export const DeliveryPersonContext = createContext<DeliveryPersonContextType | undefined>(undefined);

export const DeliveryPersonProvider = ({ children }: { children: ReactNode }) => {
  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedData = localStorage.getItem(DELIVERY_PERSONS_STORAGE_KEY);
      if (storedData) {
        setDeliveryPersons(JSON.parse(storedData));
      }
    } catch (error) {
      console.error("Failed to access localStorage for delivery persons:", error);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(DELIVERY_PERSONS_STORAGE_KEY, JSON.stringify(deliveryPersons));
      } catch (error) {
        console.error("Failed to save delivery persons to localStorage:", error);
      }
    }
  }, [deliveryPersons, isLoaded]);

  const getDeliveryPersonById = useCallback((id: string): DeliveryPerson | null => {
    return deliveryPersons.find(dp => dp.id === id) || null;
  }, [deliveryPersons]);

  const updateDeliveryPerson = useCallback((updatedPerson: DeliveryPerson) => {
    setDeliveryPersons(prev => {
        const exists = prev.some(dp => dp.id === updatedPerson.id);
        if (exists) {
            return prev.map(dp => dp.id === updatedPerson.id ? updatedPerson : dp);
        }
        return [...prev, updatedPerson];
    });
  }, []);

  const setAvailability = useCallback((id: string, isAvailable: boolean) => {
    setDeliveryPersons(prev => 
        prev.map(dp => dp.id === id ? { ...dp, isAvailable } : dp)
    );
  }, []);

  const addRating = useCallback((id: string, newRating: number) => {
    setDeliveryPersons(prev => 
      prev.map(dp => {
        if (dp.id === id) {
          const currentRating = dp.rating || { average: 0, count: 0 };
          const newCount = currentRating.count + 1;
          const newAverage = ((currentRating.average * currentRating.count) + newRating) / newCount;
          return {
            ...dp,
            rating: {
              average: newAverage,
              count: newCount
            }
          };
        }
        return dp;
      })
    );
  }, []);

  const value = useMemo(() => ({
    deliveryPersons,
    getDeliveryPersonById,
    updateDeliveryPerson,
    setAvailability,
    addRating,
    isLoaded,
  }), [deliveryPersons, getDeliveryPersonById, updateDeliveryPerson, setAvailability, addRating, isLoaded]);

  return (
    <DeliveryPersonContext.Provider value={value}>
      {children}
    </DeliveryPersonContext.Provider>
  );
};
