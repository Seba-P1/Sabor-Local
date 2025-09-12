
"use client";

// This file is deprecated and will be removed in a future refactor.
// The user's profile, including delivery person data, is now managed
// by the unified UserProvider/UserContext.

import { createContext } from "react";

export const DeliveryPersonContext = createContext(undefined);

export const DeliveryPersonProvider = ({ children }: { children: React.ReactNode }) => {
    // All logic has been moved to UserProvider. This provider now does nothing.
    return <>{children}</>;
}
