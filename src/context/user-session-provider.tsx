
"use client";

import { useAuth } from '@/hooks/use-auth';
import { AuthLoader } from '@/components/auth-loader';

/**
 * This provider's main responsibility is to block rendering of the app
 * until Firebase has determined the user's authentication state and
 * their corresponding profile has been loaded (or confirmed not to exist).
 * This prevents UI flashes and race conditions.
 * The logic for redirection is now handled by the `useRequireProfile` hook.
 */
export function UserSessionProvider({ children }: { children: React.ReactNode }) {
  const { loading, isProfileLoading } = useAuth();

  // Show a loader until the initial auth check AND the profile check are complete.
  if (loading || isProfileLoading) {
    return <AuthLoader />;
  }
  
  return children;
}
