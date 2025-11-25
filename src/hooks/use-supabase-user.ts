
"use client";

import { useContext, useMemo, useCallback } from "react";
import { SupabaseAuthContext } from "@/context/supabase-auth-context";
import type { UserContextType } from "@/types";
import { useToast } from "@/hooks/use-toast";

/**
 * Hook para consumir el contexto de autenticación de Supabase.
 * Mantiene una API compatible con el hook `useUser` de Firebase.
 */
export const useSupabaseUser = (): UserContextType => {
  const context = useContext(SupabaseAuthContext);
  const { toast } = useToast();
  
  if (context === undefined) {
    throw new Error(
      "useSupabaseUser debe ser usado dentro de un SupabaseAuthProvider. " +
      "Asegúrate de envolver tu componente con el proveedor correcto."
    );
  }
  
  // Envolvemos las funciones de favoritos con `useToast` para replicar
  // el comportamiento del hook `useUser` original.

  const addFavoriteProduct = useCallback(async (compositeProductId: string) => {
    context.addFavoriteProduct(compositeProductId);
    toast({ title: "¡Agregado!", description: "Producto agregado a favoritos." });
  }, [context, toast]);

  const removeFavoriteProduct = useCallback(async (compositeProductId: string) => {
    context.removeFavoriteProduct(compositeProductId);
    toast({ title: "Eliminado", description: "Producto eliminado de favoritos." });
  }, [context, toast]);

  const addFavoriteSeller = useCallback(async (sellerId: string) => {
    context.addFavoriteSeller(sellerId);
    toast({ title: "¡Agregado!", description: "Vendedor agregado a favoritos." });
  }, [context, toast]);

  const removeFavoriteSeller = useCallback(async (sellerId: string) => {
    context.removeFavoriteSeller(sellerId);
    toast({ title: "Eliminado", description: "Vendedor eliminado de favoritos." });
  }, [context, toast]);

  // Usamos useMemo para asegurar que el objeto retornado sea estable
  // y no cause re-renders innecesarios en los componentes que lo consumen.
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
