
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

// This function provides a robust, singleton-like approach to Firebase client initialization.
function getFirebaseClientApp() {
    if (getApps().length > 0) {
        return getApp();
    }
    return initializeApp(firebaseConfig);
}

const app = getFirebaseClientApp();
const auth = getAuth(app);
const db = getFirestore(app);

// Critical for Firestore security rules that require authentication.
// This ensures that even non-logged-in users have a temporary anonymous UID.
onAuthStateChanged(auth, (user) => {
  if (!user) {
    console.log("[Auth] No user found, attempting anonymous sign-in...");
    signInAnonymously(auth).catch((error) => {
        // This is a critical error for data fetching, log it prominently.
        console.error("CRITICAL: Anonymous sign-in failed.", error);
    });
  }
});


export { app, auth, db };
