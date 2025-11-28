
import { initializeApp, getApps, getApp, type FirebaseOptions } from "firebase/app";
// getAuth se mantiene SOLO si alguna otra parte de la app (ej. password reset) lo usa.
// Si no, también se puede eliminar.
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

// Se mantiene la inicialización por si otra librería depende de ella.
function getFirebaseClientApp() {
    if (getApps().length > 0) {
        return getApp();
    }
    return initializeApp(firebaseConfig);
}

const app = getFirebaseClientApp();
// auth se mantiene por ahora para `sendPasswordResetEmail`
const auth = getAuth(app);

// db y storage están obsoletos. Se exportan objetos vacíos para evitar romper importaciones.
const db = {};
const storage = {};


export { app, auth, db, storage };
