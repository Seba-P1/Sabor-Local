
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
import type { UserContextType, UserProfile, PublicUserProfile } from "@/types";
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp, arrayUnion, updateDoc, writeBatch } from "firebase/firestore";

export const UserContext = createContext<UserContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
}

// Función para sincronizar perfiles públicos y privados
const syncProfiles = async (uid: string, data: Partial<UserProfile>) => {
    const batch = writeBatch(db);
    
    // 1. Referencia al perfil privado en 'users'
    const privateProfileRef = doc(db, 'users', uid);
    batch.set(privateProfileRef, data, { merge: true });

    // 2. Referencia al perfil público en 'publicUsers'
    const publicProfileRef = doc(db, 'publicUsers', uid);
    const publicData: Partial<PublicUserProfile> = {
        name: data.name,
        avatar: data.avatar,
        roles: data.roles,
        buyerReputation: data.buyerReputation,
        deliveryReputation: data.deliveryReputation,
    };
    batch.set(publicProfileRef, publicData, { merge: true });

    await batch.commit();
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
    if (!user) {
        setIsLoading(false);
        setIsLoaded(true);
        return;
    };

    const userRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userRef, (docSnap) => {
        if (docSnap.exists()) {
            setUserProfile({ id: docSnap.id, ...docSnap.data() } as UserProfile);
        } else {
            // Si el perfil privado no existe, lo creamos junto al público
            const newProfileData: Omit<UserProfile, 'id'> = {
                name: user.displayName || user.email?.split('@')[0] || 'Nuevo Usuario',
                email: user.email!,
                phone: user.phoneNumber || '',
                roles: ['buyer'],
                avatar: user.photoURL || '',
                createdAt: serverTimestamp(),
            };
            syncProfiles(user.uid, newProfileData).then(() => {
                 setUserProfile({ ...newProfileData, id: user.uid } as UserProfile);
            });
        }
        setIsLoading(false);
        setIsLoaded(true);
    }, (error) => {
        console.error("Error listening to user profile:", error);
        setUserProfile(null);
        setIsLoading(false);
        setIsLoaded(true);
    });

    return () => unsubscribe();
  }, [user]);


  const updateUserProfile = useCallback(async (dataToUpdate: Partial<UserProfile>) => {
    if (!user) return;
    
    // Usamos la función de sincronización para actualizar ambos perfiles
    const fullData = {
        ...userProfile,
        ...dataToUpdate,
        updatedAt: serverTimestamp()
    };
    await syncProfiles(user.uid, fullData as Partial<UserProfile>);
    
    // Actualización optimista del estado local
    setUserProfile(currentProfile => currentProfile ? { ...currentProfile, ...dataToUpdate } : null);
  }, [user, userProfile]);

  const addRoleToUser = useCallback(async (role: 'seller' | 'delivery_person') => {
      if (!user || !userProfile) return;
      if (userProfile.roles.includes(role)) return;

      const updatedRoles = [...userProfile.roles, role];
      await updateUserProfile({ roles: updatedRoles });
      
  }, [user, userProfile, updateUserProfile]);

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
