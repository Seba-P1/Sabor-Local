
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
import type { AuthContextType, UserProfile } from "@/types";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthLoader } from "@/components/auth-loader";
import { doc, getDoc, setDoc } from "firebase/firestore";

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
}

export const AuthProvider = ({ 
    children,
    initialUser
}: { 
    children: ReactNode,
    initialUser: User | null
}) => {
  const [user, setUser] = useState<User | null>(initialUser);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleAuthSuccess = useCallback(async (authedUser: User) => {
    setLoading(true);
    setAuthError(null);
    const idToken = await authedUser.getIdToken();
    await updateSession(idToken);
    
    const userRef = doc(db, "users", authedUser.uid);
    const docSnap = await getDoc(userRef);

    if (docSnap.exists()) {
      const userProfile = docSnap.data() as UserProfile;
      const redirectUrl = searchParams.get('redirect');
      if (redirectUrl) {
          router.push(redirectUrl);
      } else {
          switch (userProfile.role) {
            case 'seller':
              router.push('/dashboard/vendedor');
              break;
            case 'delivery':
              router.push('/dashboard/repartidor');
              break;
            case 'buyer':
            default:
              router.push('/');
              break;
          }
      }
    } else {
      const redirect = searchParams.get('redirect') || '/';
      router.push(`/welcome?redirect=${encodeURIComponent(redirect)}`);
    }
    router.refresh();
  }, [router, searchParams]);

  const handleAuthError = useCallback((err: any) => {
    console.error("Firebase Auth Error:", err.code, err.message);

    switch (err.code) {
      case "auth/popup-closed-by-user":
        // This is not a real error, so we just ignore it and stop loading.
        setLoading(false);
        return;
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
        setAuthError(`Error: El dominio de esta aplicación no está autorizado para operaciones de Firebase. Ve a la consola de Firebase -> Authentication -> Settings -> Authorized domains y agrega el dominio desde el cual estás ejecutando la aplicación.`);
        break;
      default:
        setAuthError(`Ocurrió un error. Por favor, intenta de nuevo.`);
        break;
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        setUser(firebaseUser);
        if(loading) {
          setLoading(false);
        }
        const idToken = firebaseUser ? await firebaseUser.getIdToken() : null;
        await updateSession(idToken);
    });
    
    return () => unsubscribe();
  }, [loading]);

  const loginWithEmail = async (email: string, password: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      await handleAuthSuccess(userCredential.user);
    } catch (error) {
      handleAuthError(error);
    }
  };

  const registerWithEmail = async (email: string, password: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await handleAuthSuccess(userCredential.user);
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        setAuthError("Ya tienes una cuenta. Intentando iniciar sesión...");
        await loginWithEmail(email, password);
      } else {
        handleAuthError(error);
      }
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await handleAuthSuccess(result.user);
    } catch (error) {
      handleAuthError(error);
    }
  };

  const value = useMemo(() => ({ 
    user, 
    loading, 
    authError,
    searchQuery, 
    setSearchQuery,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    isLoading: loading,
  }), [user, loading, authError, searchQuery, handleAuthSuccess, handleAuthError, loginWithEmail, registerWithEmail, loginWithGoogle]);
  
  return (
    <AuthContext.Provider value={value}>
      {loading ? <AuthLoader /> : children}
    </AuthContext.Provider>
  );
};
