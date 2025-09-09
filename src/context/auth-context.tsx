
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback } from "react";
import type { User, UserCredential } from "firebase/auth";
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import type { AuthContextType } from "@/types";
import { doc, getDoc, setDoc } from "firebase/firestore";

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
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  
  const handleAuthError = (err: any) => {
    if (err.code === 'auth/popup-closed-by-user') {
        setAuthError(null);
        return;
    }
    console.error("Firebase Auth Error:", err.code, err.message);
    switch (err.code) {
      case "auth/invalid-credential":
        setAuthError("La combinación de email y contraseña no es correcta. Por favor, verifica tus datos e intenta de nuevo.");
        break;
      case "auth/user-not-found":
      case "auth/wrong-password":
        setAuthError("Email o contraseña incorrectos. Por favor, verifica tus datos.");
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
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        const idToken = await firebaseUser.getIdToken();
        await updateSession(idToken);
      } else {
        setUser(null);
        await updateSession(null);
      }
      setLoading(false);
    });
    
    return () => unsubscribe();
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string): Promise<User | null> => {
    setLoading(true);
    setAuthError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      setUser(userCredential.user);
      return userCredential.user;
    } catch (error) {
      handleAuthError(error);
      return null;
    } finally {
        setLoading(false);
    }
  }, [handleAuthError]);

  const registerWithEmail = useCallback(async (email: string, password: string): Promise<User | null> => {
    setLoading(true);
    setAuthError(null);
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        setUser(userCredential.user);
        return userCredential.user;
    } catch (error) {
        handleAuthError(error);
        return null;
    } finally {
        setLoading(false);
    }
  }, [handleAuthError]);

  const loginWithGoogle = useCallback(async (): Promise<User | null> => {
    setLoading(true);
    setAuthError(null);
    try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const userCredential = await signInWithPopup(auth, provider);
        setUser(userCredential.user);
        return userCredential.user;
    } catch(error) {
        handleAuthError(error);
        return null;
    } finally {
        setLoading(false);
    }
  }, [handleAuthError]);

  const value = useMemo(() => ({ 
    user, 
    loading,
    isLoading: loading,
    authError,
    setAuthError,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
  }), [user, loading, authError, setAuthError, loginWithEmail, registerWithEmail, loginWithGoogle]);
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
