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

let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const auth = getAuth(app);
const db = getFirestore(app);

// Conectar a los emuladores en entorno de desarrollo
if (process.env.NODE_ENV === 'development') {
    console.log("Connecting to Firebase Emulators...");
    try {
        connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
        connectFirestoreEmulator(db, '127.0.0.1', 8085);
        console.log("Successfully connected to Firestore Emulator.");
    } catch (e) {
        console.error('Error connecting to Firebase emulators:', e);
    }
}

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
