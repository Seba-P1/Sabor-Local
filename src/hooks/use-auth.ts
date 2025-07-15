"use client";

import { useContext, useEffect } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/context/auth-context";
import { auth } from "@/lib/firebase";

// This function sends the token to the server to create a session cookie.
// It is called whenever the user's auth state changes.
async function updateSession(idToken: string | null) {
  const body = JSON.stringify({ idToken });
  const res = await fetch('/api/auth/session', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body,
  });

  // If the request fails, it means the session could not be created.
  // We sign out the user locally to ensure a consistent state.
  if (!res.ok) {
    await auth.signOut();
    throw new Error('Failed to create session');
  }
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  const router = useRouter();

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  useEffect(() => {
    // This listener is called whenever the user's sign-in state changes.
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (user) {
        // If the user is signed in, get their token and update the session.
        const idToken = await user.getIdToken();
        await updateSession(idToken);
      } else {
        // If the user is signed out, clear the session.
        await updateSession(null);
      }
      // Refresh the router to reflect the new auth state in Server Components.
      router.refresh();
    });

    // Cleanup the listener on component unmount
    return () => unsubscribe();
  }, [router]);

  return context;
};
