
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Rating, RatingContextType, RoleOfRatedUser } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { BuyerContext } from "./buyer-context";
import { SellerContext } from "./seller-context";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, onSnapshot, query, where, getDocs } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";
import { useDeliveryPersons } from "@/hooks/use-delivery-persons";

export const RatingContext = createContext<RatingContextType | undefined>(undefined);

export const RatingProvider = ({ children }: { children: ReactNode }) => {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  
  const buyerContext = useContext(BuyerContext);
  const sellerContext = useContext(SellerContext);
  const deliveryPersonContext = useContext(useDeliveryPersons);
  const orderContext = useContext(OrderContext);

  useEffect(() => {
    if(!user) {
        setRatings([]);
        setIsLoaded(true);
        return;
    }

    // This listener is not ideal for scaling, as it fetches all ratings.
    // A better approach would be to query ratings for specific users when needed.
    // For now, it works for the MVP.
    const q = query(collection(db, "ratings"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const allRatings = snapshot.docs.map(doc => doc.data() as Rating);
        setRatings(allRatings);
        setIsLoaded(true);
    });

    return () => unsubscribe();
  }, [user]);

  const addRating = useCallback(async (ratingData: Omit<Rating, 'id' | 'createdAt'>) => {
    if (!buyerContext || !sellerContext || !orderContext || !deliveryPersonContext) return;

    const newRating: Rating = {
      ...ratingData,
      id: `rating_${new Date().getTime()}_${ratingData.orderId}`,
      createdAt: new Date().toISOString(),
    };
    
    await addDoc(collection(db, 'ratings'), newRating);

    // Update reputation and order status based on role
    switch (ratingData.roleOfRatedUser) {
        case 'seller':
            await sellerContext.addSellerRating(ratingData.ratedUserId, ratingData.score);
            await orderContext.setSellerAsRated(ratingData.orderId);
            break;
        case 'buyer':
            await buyerContext.addBuyerRating(ratingData.ratedUserId, ratingData.score);
            await orderContext.setBuyerAsRated(ratingData.orderId);
            break;
        case 'delivery':
            await deliveryPersonContext.addRating(ratingData.ratedUserId, ratingData.score);
            await orderContext.setDeliveryAsRated(ratingData.orderId);
            break;
    }

    toast({
        title: "¡Gracias por tu opinión!",
        description: "Tu calificación ha sido guardada."
    })
  }, [buyerContext, sellerContext, orderContext, deliveryPersonContext, toast]);
  
  const getRatingsForUser = useCallback(async (userId: string): Promise<Rating[]> => {
    const q = query(collection(db, "ratings"), where("ratedUserId", "==", userId), orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as Rating);
  }, []);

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
