
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './use-auth';

/**
 * A custom hook to protect pages that require a user to have a profile.
 * It checks the authentication and profile status and redirects to the
 * welcome page if a profile is missing.
 */
export function useRequireProfile() {
  const { user, userProfile, loading, isProfileLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Don't do anything while auth or profile data is loading.
    if (loading || isProfileLoading) {
      return;
    }

    // If there is an authenticated user but they have no profile document,
    // they must be redirected to the welcome page to create one.
    if (user && userProfile === null) {
      router.push('/welcome');
    }

    // If there is no authenticated user at all, redirect to login.
    // This is a fallback, as middleware should handle this, but provides extra security.
    if (!user) {
        router.push('/login');
    }
  }, [user, userProfile, loading, isProfileLoading, router]);
}
