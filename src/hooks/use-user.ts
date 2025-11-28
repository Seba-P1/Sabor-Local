

"use client";

import { useSupabaseUser } from './use-supabase-user';
import type { UserContextType } from "@/types";

/**
 * Hook `useUser` que ahora actúa como un alias para `useSupabaseUser`.
 * Esto mantiene la compatibilidad con los componentes existentes mientras
 * se asegura de que se consuma el contexto de Supabase.
 */
export const useUser = (): UserContextType => {
  const context = useSupabaseUser();
  
  // Wrapper para loguear los datos cuando se usa el hook.
  const profileForLogging = context.userProfile ? {
    id: context.userProfile.id,
    name: context.userProfile.name,
    roles: context.userProfile.roles,
    seller_profile_exists: !!context.userProfile.seller_profile,
    buyer_profile_exists: !!context.userProfile.buyer_profile,
  } : null;

  // console.log('[useUser Hook] Estado actual:', {
  //   user_exists: !!context.user,
  //   user_id: context.user?.id,
  //   userProfile_exists: !!context.userProfile,
  //   profile: profileForLogging,
  //   isLoading: context.isLoading,
  //   isLoaded: context.isLoaded,
  //   authError: context.authError
  // });

  return context;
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
