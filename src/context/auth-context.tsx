
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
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
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
      await updateSession(idToken);
      
      // If user logs in and they are on the login page, redirect to home
      if (firebaseUser && pathname === '/login') {
        router.push('/');
      }

      if (loading) {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const value = useMemo(() => ({ user, loading }), [user, loading]);

  if (loading) {
    return <AuthLoader />;
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
