
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged, onIdTokenChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { AuthContextType } from "@/types";
import { useRouter } from "next/navigation";

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
});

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
  const router = useRouter();

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        setUser(firebaseUser);
        if (loading) {
            setLoading(false);
        }
    });

    const unsubscribeIdToken = onIdTokenChanged(auth, async (user) => {
      const idToken = await user?.getIdToken();
      await updateSession(idToken ?? null);
      // We don't need a hard router.refresh() here anymore,
      // as the state is managed reactively.
    });

    return () => {
      unsubscribe();
      unsubscribeIdToken();
    };
  }, [loading, router]);

  const value = useMemo(() => ({ user, loading }), [user, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
