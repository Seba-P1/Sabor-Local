"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Rating, RatingContextType, RoleOfRatedUser, UserProfile } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, onSnapshot, query, where, getDocs, orderBy, doc, updateDoc, runTransaction } from "firebase/firestore";
import { useAuth, useUser } from "@/hooks/use-auth";
import { useSellers } from "@/hooks/use-sellers";

export const RatingContext = createContext<RatingContextType | undefined>(undefined);

export const RatingProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const { user, updateUserProfile, userProfile } = useUser();
  const { toast } = useToast();
  
  const orderContext = useContext(OrderContext);
  const { addSellerRating, getSellerById } = useSellers();


  useEffect(() => {
    setIsLoaded(true);
  }, []);

  const addRating = useCallback(async (ratingData: Omit<Rating, 'id' | 'createdAt'>) => {
    if (!orderContext || !user) return;

    const newRating: Rating = {
      ...ratingData,
      id: `rating_${new Date().getTime()}_${ratingData.orderId}`,
      createdAt: new Date().toISOString(),
    };
    
    await addDoc(collection(db, 'ratings'), newRating);
    
    const userRef = doc(db, "users", ratingData.ratedUserId);

    // Update reputation and order status based on role
    switch (ratingData.roleOfRatedUser) {
        case 'seller':
            await addSellerRating(ratingData.ratedUserId, ratingData.score);
            await orderContext.setSellerAsRated(ratingData.orderId);
            break;
        case 'buyer':
            await runTransaction(db, async (transaction) => {
                const userDoc = await transaction.get(userRef);
                if (!userDoc.exists()) { throw new Error("User not found!"); }
                const profile = userDoc.data() as UserProfile;
                const currentRep = profile.buyerReputation || { average: 0, count: 0 };
                const newCount = currentRep.count + 1;
                const newAverage = ((currentRep.average * currentRep.count) + ratingData.score) / newCount;
                transaction.update(userRef, { buyerReputation: { average: newAverage, count: newCount }});
            });
            await orderContext.setBuyerAsRated(ratingData.orderId);
            break;
        case 'delivery_person':
            await runTransaction(db, async (transaction) => {
                const userDoc = await transaction.get(userRef);
                if (!userDoc.exists()) { throw new Error("User not found!"); }
                const profile = userDoc.data() as UserProfile;
                const currentRep = profile.deliveryReputation || { average: 0, count: 0 };
                const newCount = currentRep.count + 1;
                const newAverage = ((currentRep.average * currentRep.count) + ratingData.score) / newCount;
                transaction.update(userRef, { deliveryReputation: { average: newAverage, count: newCount }});
            });
            await orderContext.setDeliveryAsRated(ratingData.orderId);
            break;
    }

    toast({
        title: "¡Gracias por tu opinión!",
        description: "Tu calificación ha sido guardada."
    })
  }, [orderContext, user, toast, addSellerRating]);
  
  const getRatingsForUser = useCallback(async (userId: string): Promise<Rating[]> => {
    if (!userId) return [];
    const q = query(collection(db, "ratings"), where("ratedUserId", "==", userId), orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({id: doc.id, ...doc.data()} as Rating));
  }, []);

  const value = useMemo(() => ({
    addRating,
    getRatingsForUser,
    isLoaded
  }), [addRating, getRatingsForUser, isLoaded]);

  return (
    <RatingContext.Provider value={value}>
      {children}
    </RatingContext.Provider>
  );
};
