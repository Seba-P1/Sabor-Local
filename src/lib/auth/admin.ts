import { initializeApp, getApps, App, getApp as getAdminApp, type ServiceAccount, cert } from 'firebase-admin/app';

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getAdminApp();
  }

  // When running in a Firebase environment, the SDK will automatically
  // discover the service account credentials via GOOGLE_APPLICATION_CREDENTIALS.
  // For local development, we can check for environment variables.
  if (process.env.FIREBASE_PRIVATE_KEY) {
      const serviceAccount: ServiceAccount = {
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
      };
      return initializeApp({ credential: cert(serviceAccount) });
  }

  // Default initialization for Firebase managed environments
  return initializeApp();
}
export const app = getFirebaseAdminApp();
