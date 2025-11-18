
"use client";

import { useSupabaseUser } from './use-supabase-user';
import type { UserContextType } from "@/types";

/**
 * Hook `useUser` que ahora actúa como un alias para `useSupabaseUser`.
 * Esto mantiene la compatibilidad con los componentes existentes mientras
 * se asegura de que se consuma el contexto de Supabase.
 */
export const useUser = (): UserContextType => {
  return useSupabaseUser();
};

export const useAuth = (): UserContextType => {
  if (process.env.NODE_ENV === 'development') {
    console.warn(
      "⚠️ DEPRECACIÓN: `useAuth` está obsoleto. " +
      "Por favor, migra a `useUser` para evitar problemas futuros."
    );
  }
  return useUser();
};
