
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
  const [isLoading, setIsLoading] = useState(true); // Manages the initial auth check
  const [authError, setAuthError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleAuthError = useCallback((err: any) => {
    // This is not a real error, but a user action. We should ignore it silently.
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
      setIsLoading(false);
      const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
      await updateSession(idToken);
    });
    
    return () => unsubscribe();
  }, []);

  const performAuthAction = useCallback(async (action: Promise<any>) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      await action;
      // On success, the onAuthStateChanged listener will handle setting user 
      // and setting isLoading to false.
    } catch (error) {
      handleAuthError(error);
    } finally {
      // This is crucial for failed attempts. If the auth action fails (e.g., wrong password),
      // the onAuthStateChanged listener won't fire. This `finally` block ensures
      // that the loading state is always reset, allowing the user to try again.
      setIsLoading(false);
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
    loading: isLoading,
    authError,
    setAuthError,
    searchQuery, 
    setSearchQuery,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    isLoading: isLoading, // Keep this for compatibility with UserAuthForm
  }), [user, isLoading, authError, searchQuery, performAuthAction]);
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
