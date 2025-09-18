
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
    const authUnsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setIsLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        const idToken = await firebaseUser.getIdToken();
        await updateSession(idToken);
      } else {
        setUser(null);
        setUserProfile(null);
        await updateSession(null);
        setIsLoading(false);
        setIsLoaded(true);
      }
    });
    return () => authUnsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubscribers: (() => void)[] = [];

    const fetchUserProfile = async () => {
        try {
            const userRef = doc(db, 'users', user.uid);
            const userSnap = await getDoc(userRef);

            let baseProfile: UserProfile;

            if (userSnap.exists()) {
                baseProfile = { id: userSnap.id, ...userSnap.data() } as UserProfile;
            } else {
                const newProfileData: Omit<UserProfile, 'id'> = {
                    name: user.displayName || 'Nuevo Usuario',
                    email: user.email!,
                    phone: user.phoneNumber || '',
                    roles: ['buyer'],
                    createdAt: serverTimestamp(),
                };
                await setDoc(userRef, newProfileData);
                baseProfile = { ...newProfileData, id: user.uid } as UserProfile;
            }
            
            setUserProfile(baseProfile);

        } catch (error) {
            console.error("Error fetching user profile:", error);
            setUserProfile(null);
        } finally {
            setIsLoading(false);
            setIsLoaded(true);
        }
    };
    
    fetchUserProfile();

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [user]);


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
