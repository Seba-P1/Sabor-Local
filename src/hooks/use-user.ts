
"use client";

import { useContext, useMemo, useCallback } from "react";
import { UserContext } from "@/context/auth-context";
import type { UserContextType } from "@/types";
import { doc, updateDoc, arrayRemove, arrayUnion } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { handleFirestoreError } from "@/lib/firebase-error-handler";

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
    const userRef = doc(db, "users", context.user.uid);
    updateDoc(userRef, {
      "buyerProfile.favoriteProducts": arrayUnion(compositeProductId),
    }).then(() => {
      toast({ title: "¡Agregado!", description: "Producto agregado a favoritos." });
    }).catch(err => {
      handleFirestoreError(err, {
        path: userRef.path,
        operation: 'update',
        requestResourceData: { 'buyerProfile.favoriteProducts': 'add ' + compositeProductId }
      });
    });
  }, [context.user, toast]);

  const removeFavoriteProduct = useCallback(async (compositeProductId: string) => {
    if (!context.user) return;
    const userRef = doc(db, "users", context.user.uid);
    updateDoc(userRef, {
      "buyerProfile.favoriteProducts": arrayRemove(compositeProductId),
    }).then(() => {
       toast({ title: "Eliminado", description: "Producto eliminado de favoritos." });
    }).catch(err => {
      handleFirestoreError(err, {
        path: userRef.path,
        operation: 'update',
        requestResourceData: { 'buyerProfile.favoriteProducts': 'remove ' + compositeProductId }
      });
    });
  }, [context.user, toast]);

  const addFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!context.user) return;
    const userRef = doc(db, "users", context.user.uid);
    updateDoc(userRef, {
      "buyerProfile.favoriteSellers": arrayUnion(sellerId),
    }).then(() => {
      toast({ title: "¡Agregado!", description: "Vendedor agregado a favoritos." });
    }).catch(err => {
      handleFirestoreError(err, {
        path: userRef.path,
        operation: 'update',
        requestResourceData: { 'buyerProfile.favoriteSellers': 'add ' + sellerId }
      });
    });
  }, [context.user, toast]);

  const removeFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!context.user) return;
    const userRef = doc(db, "users", context.user.uid);
    updateDoc(userRef, {
      "buyerProfile.favoriteSellers": arrayRemove(sellerId),
    }).then(() => {
      toast({ title: "Eliminado", description: "Vendedor eliminado de favoritos." });
    }).catch(err => {
      handleFirestoreError(err, {
        path: userRef.path,
        operation: 'update',
        requestResourceData: { 'buyerProfile.favoriteSellers': 'remove ' + sellerId }
      });
    });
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
