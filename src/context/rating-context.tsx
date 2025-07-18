
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Rating, RatingContextType } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { BuyerContext } from "./buyer-context";
import { SellerContext } from "./seller-context";
import { OrderContext } from "./order-context";

const RATINGS_STORAGE_KEY = 'saborlocalrc-ratings';

export const RatingContext = createContext<RatingContextType | undefined>(undefined);

export const RatingProvider = ({ children }: { children: ReactNode }) => {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { toast } = useToast();
  
  const buyerContext = useContext(BuyerContext);
  const sellerContext = useContext(SellerContext);
  const orderContext = useContext(OrderContext);

  useEffect(() => {
    try {
      const storedRatings = localStorage.getItem(RATINGS_STORAGE_KEY);
      if (storedRatings) {
        setRatings(JSON.parse(storedRatings));
      }
    } catch (error) {
      console.error("Failed to access localStorage for ratings:", error);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(ratings));
      } catch (error) {
        console.error("Failed to save ratings to localStorage:", error);
      }
    }
  }, [ratings, isLoaded]);

  const addRating = useCallback((ratingData: Omit<Rating, 'id' | 'createdAt'>) => {
    if (!buyerContext || !sellerContext || !orderContext) return;

    const newRating: Rating = {
      ...ratingData,
      id: `rating_${new Date().getTime()}`,
      createdAt: new Date().toISOString(),
    };
    
    setRatings(prev => [newRating, ...prev]);

    // Update reputation and order status
    if (ratingData.roleOfRatedUser === 'seller') {
        sellerContext.addSellerRating(ratingData.ratedUserId, ratingData.score);
        orderContext.setSellerAsRated(ratingData.orderId);
    } else {
        buyerContext.addBuyerRating(ratingData.ratedUserId, ratingData.score);
        orderContext.setBuyerAsRated(ratingData.orderId);
    }

    toast({
        title: "¡Gracias por tu opinión!",
        description: "Tu calificación ha sido guardada."
    })
  }, [buyerContext, sellerContext, orderContext, toast]);
  
  const getRatingsForUser = useCallback((userId: string): Rating[] => {
    return ratings
        .filter(r => r.ratedUserId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [ratings]);

  const value = useMemo(() => ({
    ratings,
    addRating,
    getRatingsForUser
  }), [ratings, addRating, getRatingsForUser]);

  return (
    <RatingContext.Provider value={value}>
      {children}
    </RatingContext.Provider>
  );
};
