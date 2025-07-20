
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Rating, RatingContextType } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { BuyerContext } from "./buyer-context";
import { SellerContext } from "./seller-context";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, onSnapshot, query, where } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const RatingContext = createContext<RatingContextType | undefined>(undefined);

export const RatingProvider = ({ children }: { children: ReactNode }) => {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  
  const buyerContext = useContext(BuyerContext);
  const sellerContext = useContext(SellerContext);
  const orderContext = useContext(OrderContext);

  useEffect(() => {
    if(!user) {
        setRatings([]);
        setIsLoaded(true);
        return;
    }

    const q = query(collection(db, "ratings"), where("ratedUserId", "==", user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const userRatings = snapshot.docs.map(doc => doc.data() as Rating);
        setRatings(userRatings);
        setIsLoaded(true);
    });

    return () => unsubscribe();
  }, [user]);

  const addRating = useCallback(async (ratingData: Omit<Rating, 'id' | 'createdAt'>) => {
    if (!buyerContext || !sellerContext || !orderContext) return;

    const newRating: Rating = {
      ...ratingData,
      id: `rating_${new Date().getTime()}_${ratingData.orderId}`,
      createdAt: new Date().toISOString(),
    };
    
    await addDoc(collection(db, 'ratings'), newRating);

    // Update reputation and order status
    if (ratingData.roleOfRatedUser === 'seller') {
        await sellerContext.addSellerRating(ratingData.ratedUserId, ratingData.score);
        await orderContext.setSellerAsRated(ratingData.orderId);
    } else {
        await buyerContext.addBuyerRating(ratingData.ratedUserId, ratingData.score);
        await orderContext.setBuyerAsRated(ratingData.orderId);
    }

    toast({
        title: "¡Gracias por tu opinión!",
        description: "Tu calificación ha sido guardada."
    })
  }, [buyerContext, sellerContext, orderContext, toast]);
  
  const getRatingsForUser = useCallback(async (userId: string): Promise<Rating[]> => {
    // This can now be optimized if needed by creating a specific listener,
    // but for now, filtering the loaded ratings is acceptable.
    return ratings
        .filter(r => r.ratedUserId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [ratings]);

  const value = useMemo(() => ({
    ratings,
    addRating,
    getRatingsForUser,
    isLoaded
  }), [ratings, addRating, getRatingsForUser, isLoaded]);

  return (
    <RatingContext.Provider value={value}>
      {children}
    </RatingContext.Provider>
  );
};
