
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged, getRedirectResult } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import type { AuthContextType, UserProfile } from "@/types";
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
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleAuthSuccess = useCallback(async (authedUser: User) => {
    const userRef = doc(db, "users", authedUser.uid);
    const docSnap = await getDoc(userRef);
    
    const idToken = await authedUser.getIdToken();
    await updateSession(idToken);

    if (docSnap.exists()) {
      const userProfile = docSnap.data() as UserProfile;
      const redirectUrl = searchParams.get('redirect');
      if (redirectUrl) {
          router.push(redirectUrl);
      } else {
          // Default redirection based on role
          switch (userProfile.role) {
            case 'seller':
              router.push('/dashboard/vendedor');
              break;
            case 'delivery':
              router.push('/dashboard/repartidor');
              break;
            case 'buyer':
            default:
              router.push('/');
              break;
          }
      }
    } else {
      // First-time login, send to role selection
      const redirect = searchParams.get('redirect') || '/';
      router.push(`/welcome?redirect=${encodeURIComponent(redirect)}`);
    }
    router.refresh();
  }, [router, searchParams]);

  useEffect(() => {
    // This is the ideal place to check for the redirect result.
    // It runs once when the AuthProvider is first mounted.
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          // User has successfully signed in with Google.
          // The onAuthStateChanged listener below will handle the user object.
          handleAuthSuccess(result.user);
        }
      })
      .catch((error) => {
        // Handle or log errors here, e.g., if the user cancels.
        console.error("Error getting redirect result:", error);
      })
      .finally(() => {
        // This is now the primary listener. It will fire with the user
        // from the redirect result, or with the existing session user, or null.
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          setUser(firebaseUser);
          const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
          await updateSession(idToken);
          setLoading(false);
        });
        return () => unsubscribe();
      });
  }, [handleAuthSuccess]);

  const value = useMemo(() => ({ user, loading, searchQuery, setSearchQuery, handleAuthSuccess }), [user, loading, searchQuery, handleAuthSuccess]);

  if (loading) {
    return <AuthLoader />;
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
