import { initializeApp, getApps, getApp, type FirebaseOptions, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, CACHE_SIZE_UNLIMITED, enableIndexedDbPersistence } from "firebase/firestore";
import getConfig from 'next/config';

const { publicRuntimeConfig } = getConfig();

// Using environment variables for Firebase config for security and flexibility
const firebaseConfig: FirebaseOptions = {
  apiKey: publicRuntimeConfig.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: publicRuntimeConfig.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: publicRuntimeConfig.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: publicRuntimeConfig.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: publicRuntimeConfig.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: publicRuntimeConfig.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: publicRuntimeConfig.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const auth = getAuth(app);

// Initialize Firestore with robust offline persistence
const db = getFirestore(app);

try {
    enableIndexedDbPersistence(db)
        .then(() => console.log("Firebase persistence enabled"))
        .catch((err) => {
            if (err.code == 'failed-precondition') {
                console.warn("Firebase persistence failed: Multiple tabs open. Persistence will be enabled in the first tab only.");
            } else if (err.code == 'unimplemented') {
                console.warn("Firebase persistence failed: The current browser does not support all of the features required.");
            }
        });
} catch (error) {
    console.error("Error enabling Firebase persistence:", error);
}


export { app, auth, db };
