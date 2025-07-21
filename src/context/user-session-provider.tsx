
"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserProfile } from '@/types';
import { AuthLoader } from '@/components/auth-loader';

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
      return;
    }

    // If there's no user, the session is "checked" and they can see public pages.
    if (!user) {
      setIsSessionChecked(true);
      return;
    }

    // If there is a user, we need to check their profile state.
    const checkUserProfile = async () => {
      const userRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(userRef);

      const isPublicPage = ['/login', '/welcome'].includes(pathname);

      if (docSnap.exists()) {
        // User has a profile, redirect them away from login/welcome pages
        if (isPublicPage) {
          const redirectUrl = searchParams.get('redirect') || '/';
          router.push(redirectUrl);
        }
      } else {
        // User is new, force redirect to welcome page to create a profile.
        if (pathname !== '/welcome') {
          const redirect = pathname !== '/' ? `?redirect=${encodeURIComponent(pathname)}` : '';
          router.push(`/welcome${redirect}`);
        }
      }
      // Mark the session as fully checked
      setIsSessionChecked(true);
    };

    checkUserProfile();

  }, [user, authLoading, router, pathname, searchParams]);

  // Show a loader until the initial auth check AND the session profile check are complete.
  if (authLoading || !isSessionChecked) {
    return <AuthLoader />;
  }
  
  return children;
}
