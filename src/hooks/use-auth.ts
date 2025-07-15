"use client";

import { useContext } from "react";
import { AuthContext } from "@/context/auth-context";
import { User, onIdTokenChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useEffect } from "react";
import {useRouter} from "next/navigation";


async function updateSession(idToken: string | null) {
  if (idToken) {
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      body: JSON.stringify({idToken}),
    });
    if (!res.ok) {
      throw new Error('Failed to update session');
    }
  } else {
    // TODO: Sign out.
  }
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  const router = useRouter();
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  useEffect(() => {
    return onIdTokenChanged(auth, async (user: User | null) => {
      if (user) {
        const idToken = await user.getIdToken();
        await updateSession(idToken);
      } else {
        await updateSession(null);
      }
      router.refresh();
    });
  }, []);
  return context;
};
