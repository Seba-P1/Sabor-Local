
import { initializeApp, getApps, getApp, type FirebaseOptions } from "firebase/app";
import { getAuth, onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";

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
    console.log("[Firestore] Initializing with config:", {
        apiKey: firebaseConfig.apiKey ? '***' : '(undefined)',
        authDomain: firebaseConfig.authDomain,
        projectId: firebaseConfig.projectId,
    });
}

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

// Anonymous auth for all users
onAuthStateChanged(auth, (user) => {
  if (!user) {
    signInAnonymously(auth).catch((error) => {
        console.error("Anonymous sign-in failed:", error);
    });
  }
});


// Enable offline persistence only in the browser
if (typeof window !== 'undefined') {
  try {
    enableIndexedDbPersistence(db)
      .catch((err) => {
        if (err.code == 'failed-precondition') {
          console.warn("Firebase persistence failed: Multiple tabs open. Persistence will be enabled in the first tab only.");
        } else if (err.code == 'unimplemented') {
          console.warn("Firebase persistence failed: The current browser does not support all of the features required for persistence.");
        }
      });
  } catch (error) {
    console.error("Error enabling Firebase persistence:", error);
  }
}

export { app, auth, db };
