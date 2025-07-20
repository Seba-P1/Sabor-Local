
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { AuthContextType } from "@/types";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthLoader } from "@/components/auth-loader";

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch('/api/auth/session', {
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
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        setUser(firebaseUser);
        const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
        await updateSession(idToken);
        setLoading(false);
    });
    
    return () => unsubscribe();
  }, []);

  const value = useMemo(() => ({ user, loading, searchQuery, setSearchQuery }), [user, loading, searchQuery]);

  if (loading && !user) {
    return <AuthLoader />;
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
