

"use client";

import { useContext } from 'react';
import { SupabaseAuthContext } from '@/context/supabase-auth-context';
import type { UserContextType } from "@/types";

export const useSupabaseUser = (): UserContextType => {
  const context = useContext(SupabaseAuthContext);
  if (context === undefined) {
    throw new Error("useSupabaseUser debe ser usado dentro de un SupabaseAuthProvider");
  }
  return context;
};
