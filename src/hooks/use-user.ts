
"use client";

import { useContext } from "react";
import { UserContext } from "@/context/auth-context";
import type { UserContextType } from "@/types";

// Main hook to be used across the application
export const useUser = (): UserContextType => {
  const context = useContext(UserContext);

  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  
  return context;
};

// For backward compatibility, some older components might still use useAuth.
// It's better to migrate them to useUser.
export const useAuth = (): UserContextType => {
  console.warn("`useAuth` is deprecated. Please migrate to `useUser`.")
  const context = useContext(UserContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within a UserProvider");
  }
  
  return context;
};

    