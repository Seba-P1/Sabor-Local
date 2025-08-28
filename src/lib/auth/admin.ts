import { initializeApp, getApps, App, getApp as getAdminApp, type ServiceAccount, cert } from 'firebase-admin/app';

// This function provides a robust, singleton-like approach to Firebase Admin initialization.
function getFirebaseAdminApp(): App {
  // If an app is already initialized, return it to prevent re-initialization errors.
  if (getApps().length > 0) {
    return getAdminApp();
  }

  // When running in a deployed Firebase environment (like Cloud Functions or App Hosting),
  // the SDK automatically discovers credentials. For other environments (including local dev),
  // we rely on environment variables. This creates a single, reliable initialization path.
  const serviceAccount: ServiceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    // The private key often comes with escaped newlines; this replaces them correctly.
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  };

  // Initialize the app with the constructed credentials.
  return initializeApp({ credential: cert(serviceAccount) });
}

// Export a single, memoized instance of the app.
export const app = getFirebaseAdminApp();
