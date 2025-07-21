
import { initializeApp, getApps, getApp, type FirebaseOptions, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, CACHE_SIZE_UNLIMITED, enableIndexedDbPersistence } from "firebase/firestore";

// Using environment variables for Firebase config for security and flexibility
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

if (!firebaseConfig.apiKey) {
    throw new Error('Missing Firebase API Key. Please set NEXT_PUBLIC_FIREBASE_API_KEY in your .env.local file');
}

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
