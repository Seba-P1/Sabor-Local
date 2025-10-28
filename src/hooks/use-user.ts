
"use client";

import { useContext, useMemo, useCallback } from "react";
import { UserContext } from "@/context/auth-context";
import type { UserContextType } from "@/types";
import { doc, updateDoc, arrayRemove, arrayUnion } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  const { toast } = useToast();
  
  if (context === undefined) {
    throw new Error(
      "useUser debe ser usado dentro de un UserProvider. " +
      "Asegúrate de envolver tu componente con <UserProvider>."
    );
  }
  
  const addFavoriteProduct = useCallback(async (compositeProductId: string) => {
    if (!context.user) return;
    try {
        const userRef = doc(db, "users", context.user.uid);
        await updateDoc(userRef, {
            "buyerProfile.favoriteProducts": arrayUnion(compositeProductId),
        });
        toast({ title: "¡Agregado!", description: "Producto agregado a favoritos." });
    } catch (e) {
        console.error("Error adding favorite product:", e);
        toast({ variant: 'destructive', title: "Error", description: "No se pudo agregar el producto a favoritos." });
    }
  }, [context.user, toast]);

  const removeFavoriteProduct = useCallback(async (compositeProductId: string) => {
    if (!context.user) return;
    try {
        const userRef = doc(db, "users", context.user.uid);
        await updateDoc(userRef, {
            "buyerProfile.favoriteProducts": arrayRemove(compositeProductId),
        });
        toast({ title: "Eliminado", description: "Producto eliminado de favoritos." });
    } catch (e) {
        console.error("Error removing favorite product:", e);
        toast({ variant: 'destructive', title: "Error", description: "No se pudo eliminar el producto de favoritos." });
    }
  }, [context.user, toast]);

  const addFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!context.user) return;
    try {
        const userRef = doc(db, "users", context.user.uid);
        await updateDoc(userRef, {
            "buyerProfile.favoriteSellers": arrayUnion(sellerId),
        });
        toast({ title: "¡Agregado!", description: "Vendedor agregado a favoritos." });
    } catch (e) {
        console.error("Error adding favorite seller:", e);
        toast({ variant: 'destructive', title: "Error", description: "No se pudo agregar el vendedor a favoritos." });
    }
  }, [context.user, toast]);

  const removeFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!context.user) return;
    try {
        const userRef = doc(db, "users", context.user.uid);
        await updateDoc(userRef, {
            "buyerProfile.favoriteSellers": arrayRemove(sellerId),
        });
        toast({ title: "Eliminado", description: "Vendedor eliminado de favoritos." });
    } catch (e) {
        console.error("Error removing favorite seller:", e);
        toast({ variant: 'destructive', title: "Error", description: "No se pudo eliminar el vendedor de favoritos." });
    }
  }, [context.user, toast]);

  const stableContext = useMemo(() => ({
    ...context,
    addFavoriteProduct,
    removeFavoriteProduct,
    addFavoriteSeller,
    removeFavoriteSeller,
  }), [
    context,
    addFavoriteProduct,
    removeFavoriteProduct,
    addFavoriteSeller,
    removeFavoriteSeller,
  ]);

  return stableContext;
};

export const useAuth = (): UserContextType => {
  if (process.env.NODE_ENV === 'development') {
    console.warn(
      "⚠️ DEPRECACIÓN: `useAuth` está obsoleto. " +
      "Por favor, migra a `useUser` para evitar problemas futuros."
    );
  }
  
  const context = useContext(UserContext);
  
  if (context === undefined) {
    throw new Error(
      "useAuth debe ser usado dentro de un UserProvider."
    );
  }
  
  return context;
};

    