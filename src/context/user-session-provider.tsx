
"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserProfile } from '@/types';
import { AuthLoader } from '@/components/auth-loader';

const PUBLIC_PAGES = ['/login', '/welcome'];

/**
 * This provider orchestrates the user session after authentication.
 * It's responsible for checking if a user profile exists and redirecting
 * them to the correct page (e.g., welcome page, dashboard, or intended URL).
 */
export function UserSessionProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const [isSessionChecked, setIsSessionChecked] = useState(false);

  useEffect(() => {
    // Don't do anything until Firebase auth has loaded.
    if (authLoading) {
      setIsSessionChecked(false);
      return;
    }

    // If there's no user, the session is "checked".
    // Let the middleware handle redirects to /login for protected pages.
    if (!user) {
      setIsSessionChecked(true);
      return;
    }

    // If there is a user, we need to check their profile state.
    const checkUserProfile = async () => {
      // If we are already on a public page like /welcome, don't do anything.
      // Let the page handle its own logic.
      if (PUBLIC_PAGES.includes(pathname)) {
        setIsSessionChecked(true);
        return;
      }
    
      const userRef = doc(db, "users", user.uid);
      try {
        const docSnap = await getDoc(userRef);

        if (docSnap.exists()) {
          // User has a profile, session is checked and valid.
          // No redirect is needed from here, they can access the page they requested.
        } else {
          // User is authenticated but has NO PROFILE.
          // Force redirect to welcome page to create a profile.
          const redirect = pathname !== '/' ? `?redirect=${encodeURIComponent(pathname)}` : '';
          router.push(`/welcome${redirect}`);
        }
      } catch (error) {
        console.error("Error checking user profile:", error);
        // In case of error, we treat the session as checked to avoid getting stuck.
      } finally {
        // Mark the session as fully checked
        setIsSessionChecked(true);
      }
    };

    checkUserProfile();

  }, [user, authLoading, router, pathname]);

  // Show a loader until the initial auth check AND the session profile check are complete.
  if (!isSessionChecked) {
    return <AuthLoader />;
  }
  
  return children;
}
