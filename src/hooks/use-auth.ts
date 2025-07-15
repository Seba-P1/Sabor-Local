"use client";

import { useContext, useEffect } from "react";
import type { User } from "firebase/auth";
import { onIdTokenChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/context/auth-context";
import { auth } from "@/lib/firebase";

async function updateSession(idToken: string | null) {
  if (idToken) {
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({idToken}),
    });
    if (!res.ok) {
      // Sign out locally
      await auth.signOut();
      throw new Error('Failed to create session');
    }
  } else {
     // If there is no token, sign out by calling the same API route without a token.
    await fetch('/api/auth/session', {
      method: 'POST',
       headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idToken: null }),
    });
  }
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  const router = useRouter();

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (user: User | null) => {
      if (user) {
        const idToken = await user.getIdToken();
        await updateSession(idToken);
      } else {
        await updateSession(null);
      }
      router.refresh();
    });

    return () => unsubscribe();
  }, [router]);

  return context;
};
