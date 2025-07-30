
import { initializeApp, getApps, getApp, type FirebaseOptions, type FirebaseApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, enableIndexedDbPersistence } from "firebase/firestore";

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
const app: FirebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();

const auth = getAuth(app);
const db = getFirestore(app);

// Connect to emulators in development. This is now unconditional for the dev environment.
console.log("Attempting to connect to Firebase Emulators...");
try {
    // Check if emulators are already connected to prevent errors on hot reloads
    // @ts-ignore - _isInitialized is a private property but useful here.
    if (!auth.emulatorConfig) {
        connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
        console.log("Auth emulator connected.");
    }
    // @ts-ignore
    if (!db._settings.host) {
        connectFirestoreEmulator(db, '127.0.0.1', 8085);
        console.log("Firestore emulator connected.");
    }
} catch (e) {
    if (e instanceof Error && (e.message.includes('already connected') || e.message.includes('Auth instance has already been used'))) {
         // This is expected on hot reloads, not a critical error.
         console.warn('Firebase emulators already connected.');
    } else {
         console.error('CRITICAL: Error connecting to Firebase emulators:', e);
    }
}


// Enable offline persistence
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

export { app, auth, db };
