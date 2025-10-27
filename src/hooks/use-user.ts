
"use client";

import { useContext } from "react";
import { UserContext } from "@/context/auth-context";
import type { UserContextType } from "@/types";
import { doc, updateDoc, arrayRemove } from "firebase/firestore";
import { db } from "@/lib/firebase";

/**
 * Hook principal para acceder al contexto de usuario
 * Proporciona información del usuario autenticado y métodos para gestionar:
 * - Autenticación (login, logout, registro)
 * - Perfil de usuario
 * - Roles (comprador, vendedor, repartidor)
 * - Direcciones guardadas
 * - Favoritos (productos y vendedores)
 * 
 * @throws {Error} Si se usa fuera del UserProvider
 * @returns {UserContextType} Contexto completo del usuario
 */
export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  
  if (context === undefined) {
    throw new Error(
      "useUser debe ser usado dentro de un UserProvider. " +
      "Asegúrate de envolver tu componente con <UserProvider>."
    );
  }
  
  const originalRemoveFavoriteProduct = context.removeFavoriteProduct;
  const removeFavoriteProduct = async (compositeProductId: string) => {
    console.log('🔴 [USE-USER] removeFavoriteProduct llamado', { compositeProductId });
    if (!context.user) {
        console.error('❌ [USE-USER] Usuario no autenticado');
        return;
    }
    const userRef = doc(db, "users", context.user.uid);
    console.log('🟡 [USE-USER] Actualizando Firebase');
    await updateDoc(userRef, {
        "buyerProfile.favoriteProducts": arrayRemove(compositeProductId),
    });
    console.log('✅ [USE-USER] Firebase actualizado');
    // Call original if needed, or handle state update locally in context
    // originalRemoveFavoriteProduct(compositeProductId);
  };


  return {
      ...context,
      removeFavoriteProduct,
  };
};

/**
 * @deprecated Usar useUser en su lugar
 * Hook legacy mantenido para compatibilidad con código antiguo
 * 
 * IMPORTANTE: Migrar todos los componentes que usen useAuth a useUser
 * Este hook será eliminado en futuras versiones
 * 
 * @throws {Error} Si se usa fuera del UserProvider
 * @returns {UserContextType} Contexto completo del usuario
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
