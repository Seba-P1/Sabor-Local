
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Rating, RatingContextType, UserProfile } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { collection, addDoc, runTransaction, doc } from "firebase/firestore";
import { useUser } from "@/hooks/use-user";
import { useOrdersStore } from "@/hooks/use-orders-store";

export const RatingContext = createContext<RatingContextType | undefined>(undefined);

export const RatingProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useUser();
  const { toast } = useToast();
  const { setBuyerAsRated, setSellerAsRated } = useOrdersStore();

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  const addRating = useCallback(async (ratingData: Omit<Rating, 'id' | 'createdAt'>) => {
    if (!user) return;

    try {
      const newRating: Omit<Rating, 'id'> = {
        ...ratingData,
        createdAt: new Date().toISOString(),
      };
      
      // 1. Guardar la nueva calificación en Firestore
      const ratingRef = await addDoc(collection(db, 'ratings'), newRating);

      // 2. Actualizar la reputación del usuario calificado en un solo lugar
      const userToRateRef = doc(db, "users", ratingData.ratedUserId);
      const roleToUpdate = `${ratingData.roleOfRatedUser}_reputation`; // ej: 'seller_reputation'

      await runTransaction(db, async (transaction) => {
        const userDoc = await transaction.get(userToRateRef);
        if (!userDoc.exists()) { throw new Error("User not found!"); }
        
        const profile = userDoc.data() as UserProfile;
        const currentRep = (profile as any)[roleToUpdate] || { average: 0, count: 0 };
        const newCount = currentRep.count + 1;
        const newAverage = ((currentRep.average * currentRep.count) + ratingData.score) / newCount;

        transaction.update(userToRateRef, { 
          [roleToUpdate]: { average: newAverage, count: newCount }
        });
      });

      // 3. Actualizar el estado de la orden para reflejar que ya fue calificada
      if (ratingData.roleOfRatedUser === 'seller') {
        await setSellerAsRated(ratingData.orderId);
      } else if (ratingData.roleOfRatedUser === 'buyer') {
        await setBuyerAsRated(ratingData.orderId);
      }
      
      toast({
        title: "¡Gracias por tu opinión!",
        description: "Tu calificación ha sido guardada."
      });

    } catch (error: any) {
        console.error("Error al agregar la calificación:", error);
        toast({
            variant: "destructive",
            title: "Error al calificar",
            description: "No se pudo guardar tu calificación. Intenta de nuevo."
        });
    }
  }, [user, toast, setSellerAsRated, setBuyerAsRated]);

  const value = useMemo(() => ({
    addRating,
    isLoaded,
    // getRatingsForUser ya no es necesario aquí, se podría mover a un hook si se necesita
  }), [addRating, isLoaded]);

  return (
    <RatingContext.Provider value={value}>
      {children}
    </RatingContext.Provider>
  );
};
