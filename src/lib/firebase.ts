
import { initializeApp, getApps, getApp, type FirebaseOptions } from "firebase/app";
import { getAuth, onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Log environment variables for debugging purposes, ONLY IN DEVELOPMENT
if (process.env.NODE_ENV === 'development') {
    console.log("[Firebase Client] Initializing with config:", {
        apiKey: firebaseConfig.apiKey ? '***' : '(undefined)',
        authDomain: firebaseConfig.authDomain,
        projectId: firebaseConfig.projectId,
    });
}

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

// Anonymous auth for all users to ensure reads are authenticated
onAuthStateChanged(auth, (user) => {
  if (!user) {
    signInAnonymously(auth).catch((error) => {
        // This is a critical error for data fetching, log it prominently.
        console.error("CRITICAL: Anonymous sign-in failed.", error);
    });
  }
});

export { app, auth, db };
