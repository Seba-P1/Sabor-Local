
"use client";

import { useUser } from "@/hooks/use-user";

// This hook is now deprecated. Use `useUser` instead.
export const useBuyers = () => {
  const { userProfile, isLoaded } = useUser();
  
  // This provides a backward-compatible-like object structure.
  // In the future, refactor components to use `userProfile` directly.
  return {
    buyerProfile: userProfile,
    isLoaded,
    getBuyerById: async (id: string) => { 
        console.warn("getBuyerById is deprecated. User data should be fetched from a unified source if needed.");
        return null; // Should not be needed anymore
    },
    updateBuyer: async (id: string, data: any) => {
        console.warn("updateBuyer is deprecated. Use updateUserProfile from useUser hook.");
    },
    addBuyerRating: async (id: string, rating: number) => {
        console.warn("addBuyerRating is deprecated.");
    }
  };
};

    