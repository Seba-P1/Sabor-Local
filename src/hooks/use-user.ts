"use client";

import { useContext, useMemo, useCallback, useRef } from "react";
import { UserContext } from "@/context/auth-context";
import type { UserContextType } from "@/types";
import { doc, updateDoc, arrayRemove, arrayUnion } from "firebase/firestore";
import { db } from "@/lib/firebase";

/**
 * Hook ultra-estable que previene completamente los re-renders
 */
export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  
  if (context === undefined) {
    throw new Error(
      "useUser debe ser usado dentro de un UserProvider. " +
      "Asegúrate de envolver tu componente con <UserProvider>."
    );
  }
  
  // Usar useRef para mantener referencias estables de las funciones originales
  const contextRef = useRef(context);
  contextRef.current = context;

  // Memoizar TODAS las funciones para mantener referencias estables
  const removeFavoriteProduct = useCallback(async (compositeProductId: string) => {
    if (!contextRef.current.user) {
      console.error('User not authenticated');
      return;
    }
    const userRef = doc(db, "users", contextRef.current.user.uid);
    await updateDoc(userRef, {
      "buyerProfile.favoriteProducts": arrayRemove(compositeProductId),
    });
  }, []); // ✅ SIN dependencias - referencia NUNCA cambia

  const addFavoriteProduct = useCallback(async (compositeProductId: string) => {
    if (!contextRef.current.user) return;
    const userRef = doc(db, "users", contextRef.current.user.uid);
    await updateDoc(userRef, {
      "buyerProfile.favoriteProducts": arrayUnion(compositeProductId),
    });
  }, []);

  const addFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!contextRef.current.user) return;
    const userRef = doc(db, "users", contextRef.current.user.uid);
    await updateDoc(userRef, {
      "buyerProfile.favoriteSellers": arrayUnion(sellerId),
    });
  }, []);

  const removeFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!contextRef.current.user) return;
    const userRef = doc(db, "users", contextRef.current.user.uid);
    await updateDoc(userRef, {
      "buyerProfile.favoriteSellers": arrayRemove(sellerId),
    });
  }, []);

  // Memoizar el objeto completo con dependencias MUY específicas
  const stableContext = useMemo(() => ({
    // Estado - solo propiedades primitivas que realmente importan
    user: context.user,
    userProfile: context.userProfile,
    isLoaded: context.isLoaded,
    
    // Funciones originales del contexto (estabilizadas por el contexto mismo)
    login: context.login,
    logout: context.logout,
    register: context.register,
    updateUserProfile: context.updateUserProfile,
    updateUserAddresses: context.updateUserAddresses,
    updateUserRole: context.updateUserRole,
    
    // Funciones optimizadas (referencias estables)
    addFavoriteProduct,
    removeFavoriteProduct,
    addFavoriteSeller,
    removeFavoriteSeller,
  }), [
    // ✅ DEPENDENCIAS MÍNIMAS - solo lo que realmente puede cambiar
    context.user?.uid,        // Solo el UID, no el objeto user completo
    context.userProfile?.id,  // Solo el ID del perfil
    context.isLoaded,         // Estado de carga
    // ❌ NO incluir: context, context.user, context.userProfile completos
    // ❌ NO incluir: las funciones memoizadas (ya son estables)
  ]);

  return stableContext;
};

/**
 * @deprecated Usar useUser en su lugar
 */
export const useAuth = (): UserContextType => {
  if (process.env.NODE_ENV === 'development') {
    console.warn(
      "⚠️ DEPRECACIÓN: `useAuth` está obsoleto. " +
      "Por favor, migra a `useUser` para evitar problemas futuros.\n" +
      "Ejemplo: import { useUser } from '@/hooks/use-user';"
    );
  }
  
  const context = useContext(UserContext);
  
  if (context === undefined) {
    throw new Error(
      "useAuth debe ser usado dentro de un UserProvider. " +
      "Asegúrate de envolver tu componente con <UserProvider>."
    );
  }
  
  return context;
};