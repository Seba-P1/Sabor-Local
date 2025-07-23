
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback } from "react";
import type { User } from "firebase/auth";
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import type { AuthContextType, UserProfile } from "@/types";

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null | undefined>(undefined);
  const [loading, setLoading] = useState(true); // Manages the initial auth check
  const [isProfileLoading, setProfileLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleAuthError = useCallback((err: any) => {
    if (err.code === 'auth/popup-closed-by-user') {
        return;
    }
    console.error("Firebase Auth Error:", err.code, err.message);
    switch (err.code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        setAuthError("Email o contraseña incorrectos.");
        break;
      case "auth/email-already-in-use":
        setAuthError("Ya existe una cuenta con este email. Por favor, intenta ingresar.");
        break;
      case 'auth/operation-not-allowed':
        setAuthError("El método de inicio de sesión no está habilitado.");
        break;
      case 'auth/unauthorized-domain':
        setAuthError(`Error: El dominio de esta aplicación no está autorizado para operaciones de Firebase.`);
        break;
      default:
        setAuthError(`Ocurrió un error inesperado. Por favor, intenta de nuevo.`);
        break;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
      
      if (firebaseUser) {
        setProfileLoading(true);
        const userRef = doc(db, "users", firebaseUser.uid);
        const docSnap = await getDoc(userRef);
        if (docSnap.exists()) {
          setUserProfile(docSnap.data() as UserProfile);
        } else {
          setUserProfile(null); // User exists but has no profile document
        }
        setProfileLoading(false);
      } else {
        setUserProfile(null);
        setProfileLoading(false);
      }

      const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
      await updateSession(idToken);
    });
    
    return () => unsubscribe();
  }, []);

  const performAuthAction = useCallback(async (action: Promise<any>) => {
    setLoading(true);
    setAuthError(null);
    try {
      await action;
    } catch (error) {
      handleAuthError(error);
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  const loginWithEmail = async (email: string, password: string) => {
    await performAuthAction(signInWithEmailAndPassword(auth, email, password));
  };

  const registerWithEmail = async (email: string, password: string) => {
    await performAuthAction(createUserWithEmailAndPassword(auth, email, password));
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await performAuthAction(signInWithPopup(auth, provider));
  };

  const value = useMemo(() => ({ 
    user, 
    userProfile,
    loading,
    isProfileLoading,
    authError,
    setAuthError,
    searchQuery, 
    setSearchQuery,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
  }), [user, userProfile, loading, isProfileLoading, authError, searchQuery, performAuthAction]);
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
