
// DEPRECATED: This file and its functionality related to Firebase Admin
// for session cookies are no longer used. The application has been migrated
// to Supabase which handles sessions via its own middleware.
// This file can be safely removed.

// To prevent breaking existing imports immediately, we export empty objects.

export const adminApp = {};
export const adminDb = {};
export const adminAuth = {
    createSessionCookie: async () => {},
    verifySessionCookie: async () => {},
};
