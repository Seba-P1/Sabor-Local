
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback } from "react";
import type { User as FirebaseUser } from "firebase/auth";
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import type { UserContextType, UserProfile } from "@/types";
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp, arrayUnion, updateDoc } from "firebase/firestore";

export const UserContext = createContext<UserContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
}

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
      default:
        setAuthError(`Ocurrió un error inesperado. Por favor, intenta de nuevo.`);
        break;
    }
  };

  useEffect(() => {
    let profileUnsubscribe: (() => void) | undefined;

    const authUnsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setIsLoading(true);
      if (profileUnsubscribe) {
        profileUnsubscribe();
      }

      if (firebaseUser) {
        setUser(firebaseUser);
        const idToken = await firebaseUser.getIdToken();
        await updateSession(idToken);

        const profileRef = doc(db, 'users', firebaseUser.uid);
        profileUnsubscribe = onSnapshot(profileRef, async (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile({ id: docSnap.id, ...docSnap.data() } as UserProfile);
          } else {
            console.log(`Creating default profile for new user: ${firebaseUser.uid}`);
            const newProfileData: Omit<UserProfile, 'id'> = {
              name: firebaseUser.displayName || 'Nuevo Usuario',
              email: firebaseUser.email!,
              phone: firebaseUser.phoneNumber || '',
              roles: ['buyer'],
              createdAt: serverTimestamp(),
            };
            await setDoc(profileRef, newProfileData);
            setUserProfile({ ...newProfileData, id: firebaseUser.uid } as UserProfile);
          }
          setIsLoading(false);
          setIsLoaded(true);
        }, (error) => {
          console.error("Error fetching user profile:", error);
          setUserProfile(null);
          setIsLoading(false);
          setIsLoaded(true);
        });

      } else {
        setUser(null);
        setUserProfile(null);
        await updateSession(null);
        setIsLoading(false);
        setIsLoaded(true);
      }
    });

    return () => {
      authUnsubscribe();
      if (profileUnsubscribe) {
        profileUnsubscribe();
      }
    };
  }, []);

  const updateUserProfile = useCallback(async (dataToUpdate: Partial<UserProfile>) => {
    if (!user) return;
    const profileRef = doc(db, 'users', user.uid);
    await setDoc(profileRef, { ...dataToUpdate, updatedAt: serverTimestamp() }, { merge: true });
  }, [user]);

  const addRoleToUser = useCallback(async (role: 'seller' | 'delivery_person') => {
      if (!user) return;
      const profileRef = doc(db, 'users', user.uid);
      await updateDoc(profileRef, {
          roles: arrayUnion(role)
      });
  }, [user]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error) {
      handleAuthError(error);
      setIsLoading(false);
      return null;
    }
  }, []);

  const registerWithEmail = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    setAuthError(null);
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        return userCredential.user;
    } catch (error) {
        handleAuthError(error);
        setIsLoading(false);
        return null;
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const userCredential = await signInWithPopup(auth, provider);
        return userCredential.user;
    } catch(error) {
        handleAuthError(error);
        setIsLoading(false);
        return null;
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const value = useMemo(() => ({ 
    user,
    userProfile,
    isLoaded,
    isLoading,
    authError,
    setAuthError,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    logout,
    updateUserProfile,
    addRoleToUser,
  }), [
    user, 
    userProfile, 
    isLoaded, 
    isLoading, 
    authError, 
    loginWithEmail, 
    registerWithEmail, 
    loginWithGoogle, 
    logout, 
    updateUserProfile, 
    addRoleToUser
  ]);
  
  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};
