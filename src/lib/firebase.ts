
import { initializeApp, getApps, getApp, type FirebaseOptions } from "firebase/app";
// IMPORTANT: Only getAuth is needed for client-side password reset functionality.
// Firestore and Storage have been migrated to Supabase.
import { getAuth } from "firebase/auth";

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// This function provides a robust, singleton-like approach to Firebase client initialization.
function getFirebaseClientApp() {
    if (getApps().length > 0) {
        return getApp();
    }
    return initializeApp(firebaseConfig);
}

const app = getFirebaseClientApp();
const auth = getAuth(app);

// db and storage are deprecated as the app now uses Supabase.
// They are kept here temporarily to prevent breaking old imports, but should be removed.
const db = {};
const storage = {};


export { app, auth, db, storage };
