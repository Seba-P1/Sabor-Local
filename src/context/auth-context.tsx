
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
import { auth } from "@/lib/firebase";
import type { AuthContextType } from "@/types";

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleAuthError = useCallback((err: any) => {
    if (err.code === 'auth/popup-closed-by-user') {
        return;
    }
    console.error("Firebase Auth Error:", err.code, err.message);
    switch (err.code) {
      case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
         setAuthError("La clave de API de Firebase no es válida. Revisa la configuración.");
         break;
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
      
      const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
      await updateSession(idToken);
    });
    
    return () => unsubscribe();
  }, []);

  const performAuthAction = useCallback(async (action: Promise<any>) => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      await action;
    } catch (error) {
      handleAuthError(error);
      setIsSubmitting(false); // Make sure loading state is reset on error
      throw error; // Re-throw error so calling components can react if needed
    } finally {
      // The loading state is managed by onAuthStateChanged, but we can set this one to false
      // for email/pass actions specifically. OAuth loading state is harder to track here.
      setIsSubmitting(false);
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
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    // For OAuth, loading is managed by the redirection and onAuthStateChanged
    setIsSubmitting(true);
    signInWithPopup(auth, provider).catch(error => {
      handleAuthError(error);
    }).finally(() => {
      setIsSubmitting(false);
    });
  };

  const value = useMemo(() => ({ 
    user, 
    loading,
    isLoading: isSubmitting || loading, // Combine both loading states
    authError,
    setAuthError,
    searchQuery, 
    setSearchQuery,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
  }), [user, loading, isSubmitting, authError, searchQuery, handleAuthError]);
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
