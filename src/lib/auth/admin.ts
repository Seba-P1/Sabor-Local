import { initializeApp, getApps, App, getApp as getAdminApp } from 'firebase-admin/app';

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getAdminApp();
  }
  
  // When running in a Firebase environment, the SDK will automatically
  // discover the service account credentials.
  return initializeApp();
}
export const app = getFirebaseAdminApp();
