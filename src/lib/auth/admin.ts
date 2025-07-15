import { initializeApp, getApps, App, getApp as getAdminApp } from 'firebase-admin/app';
import {credential} from 'firebase-admin';

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getAdminApp();
  }
  const serviceKey = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY || '{}'
  );
  return initializeApp({
    credential: credential.cert(serviceKey),
  });
}
export const app = getFirebaseAdminApp();
