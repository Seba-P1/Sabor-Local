
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged, getRedirectResult } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import type { AuthContextType, UserProfile } from "@/types";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthLoader } from "@/components/auth-loader";
import { doc, getDoc } from "firebase/firestore";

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
  const [isCheckingAuthResult, setIsCheckingAuthResult] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleAuthSuccess = useCallback(async (authedUser: User) => {
    const idToken = await authedUser.getIdToken();
    await updateSession(idToken);
    
    const userRef = doc(db, "users", authedUser.uid);
    const docSnap = await getDoc(userRef);

    if (docSnap.exists()) {
      const userProfile = docSnap.data() as UserProfile;
      const redirectUrl = searchParams.get('redirect');
      if (redirectUrl) {
          router.push(redirectUrl);
      } else {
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
      const redirect = searchParams.get('redirect') || '/';
      router.push(`/welcome?redirect=${encodeURIComponent(redirect)}`);
    }
    router.refresh();
  }, [router, searchParams]);


  useEffect(() => {
    // This effect runs once on mount to check for a redirect result.
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          // A user signed in via redirect.
          handleAuthSuccess(result.user);
        }
      })
      .catch((error) => {
        // Handle Errors here.
        console.error("Auth redirect result error:", error);
      })
      .finally(() => {
        setIsCheckingAuthResult(false);
      });
  }, [handleAuthSuccess]);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        setUser(firebaseUser);
        if (!isCheckingAuthResult) {
            const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
            await updateSession(idToken);
        }
        setLoading(false);
    });
    
    return () => unsubscribe();
  }, [isCheckingAuthResult]);

  const value = useMemo(() => ({ 
    user, 
    loading, 
    isCheckingAuthResult, 
    searchQuery, 
    setSearchQuery,
    handleAuthSuccess
  }), [user, loading, isCheckingAuthResult, searchQuery, handleAuthSuccess]);
  
  // Show loader while checking for redirect result or initial auth state
  if (loading || isCheckingAuthResult) {
    return <AuthLoader />;
  }


  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
