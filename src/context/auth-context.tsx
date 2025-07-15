
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { AuthContextType } from "@/types";
import { AuthLoader } from "@/components/auth-loader";

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
});

async function updateSession(idToken: string | null) {
  // No need to await this, let it run in the background
  fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
}

export const AuthProvider = ({ 
    children,
    initialUser
}: { 
    children: ReactNode,
    initialUser: User | null
}) => {
  const [user, setUser] = useState<User | null>(initialUser);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
      await updateSession(idToken);
      
      // Only set loading to false after the first auth state check completes
      if (loading) {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [loading]); // Added loading to dependency array

  const value = useMemo(() => ({ user, loading }), [user, loading]);

  // Always show loader while auth state is being determined
  if (loading) {
    return <AuthLoader />;
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
