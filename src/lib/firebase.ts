
import { initializeApp, getApps, getApp, type FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";

// Estas son las credenciales de tu proyecto de Firebase.
const firebaseConfig: FirebaseOptions = {
  apiKey: "AIzaSyBvPtxJmn3xUQSM8U8eIqA609MJ5IoL3pQ",
  authDomain: "saborlocal-rc.firebaseapp.com",
  projectId: "saborlocal-rc",
  storageBucket: "saborlocal-rc.appspot.com",
  messagingSenderId: "412374328078",
  appId: "1:412374328078:web:c0f432d91a1aae4c456d5f",
  measurementId: "G-55QQLENH2Q"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);

export { app, auth };
