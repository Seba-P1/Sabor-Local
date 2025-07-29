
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
  const [authError, setAuthError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleAuthError = useCallback((err: any) => {
    if (err.code === 'auth/popup-closed-by-user') {
        setAuthError(null); // No es un error, es una acción del usuario.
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

  const performAuthAction = async <T>(action: () => Promise<T>): Promise<T | null> => {
    setLoading(true);
    setAuthError(null);
    try {
      const result = await action();
      return result;
    } catch (error) {
      handleAuthError(error);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, password: string): Promise<UserCredential | null> => {
    return performAuthAction(() => signInWithEmailAndPassword(auth, email, password));
  };

  const registerWithEmail = async (email: string, password: string): Promise<UserCredential | null> => {
    return performAuthAction(() => createUserWithEmailAndPassword(auth, email, password));
  };

  const loginWithGoogle = async (): Promise<UserCredential | null> => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return performAuthAction(() => signInWithPopup(auth, provider));
  };

  const value = useMemo(() => ({ 
    user, 
    loading,
    isLoading: loading,
    authError,
    setAuthError,
    searchQuery, 
    setSearchQuery,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
  }), [user, loading, authError, searchQuery, handleAuthError]);
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
