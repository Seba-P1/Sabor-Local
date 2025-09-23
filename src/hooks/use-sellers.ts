
"use client";

import { useContext, useCallback } from "react";
import { SellerContext } from "@/context/seller-context";
import type { SellerContextType, PublicUserProfile } from "@/types";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export const useSellers = (): SellerContextType => {
  const context = useContext(SellerContext);
  if (context === undefined) {
    throw new Error("useSellers debe ser usado dentro de un SellerProvider");
  }

  // Esta función ahora consulta el perfil público del usuario.
  const getSellerById = useCallback(async (id: string): Promise<PublicUserProfile | null> => {
    if (!id) return null;
    try {
        const docRef = doc(db, "publicUsers", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().roles.includes('seller')) {
          return { id: docSnap.id, ...docSnap.data() } as PublicUserProfile;
        }
        console.warn(`[getSellerById] Perfil público de vendedor con ID ${id} no encontrado o no es vendedor.`);
        return null;
    } catch(error) {
        console.error(`Error al obtener el perfil público del vendedor ${id}:`, error);
        return null;
    }
  }, []);

  return {
    ...context,
    getSellerById,
  };
};
