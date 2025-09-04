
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
import type { AuthContextType, Buyer } from "@/types";
import { doc, getDoc, setDoc } from "firebase/firestore";

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
}

// Function to create a default buyer profile if one doesn't exist
const createDefaultBuyerProfile = async (firebaseUser: User) => {
  if (!firebaseUser) return;
  const buyerRef = doc(db, "buyers", firebaseUser.uid);
  const buyerSnap = await getDoc(buyerRef);

  if (!buyerSnap.exists()) {
    console.log(`[AuthProvider] No buyer profile found for ${firebaseUser.uid}. Creating one.`);
    const newBuyerProfile: Buyer = {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || 'Nuevo Comprador',
      email: firebaseUser.email!,
      phone: firebaseUser.phoneNumber || '',
      reputation: { average: 0, count: 0 },
      role: 'buyer'
    };
    try {
      await setDoc(buyerRef, newBuyerProfile);
      console.log(`[AuthProvider] Successfully created buyer profile for ${firebaseUser.uid}.`);
    } catch (error) {
       console.error(`[AuthProvider] CRITICAL: Failed to create default buyer profile for ${firebaseUser.uid}.`, error);
    }
  }
};


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleAuthError = useCallback((err: any) => {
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
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Create profile first, then set user, to ensure profile exists
        // before any other part of the app tries to access it.
        await createDefaultBuyerProfile(firebaseUser);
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
      // setLoading will be handled by onAuthStateChanged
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
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
  }), [user, loading, authError, handleAuthError]);
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
