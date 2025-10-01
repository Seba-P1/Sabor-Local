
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
import type { UserContextType, UserProfile, PublicUserProfile, SellerProfileData, DeliveryProfileData, Reputation } from "@/types";
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp, arrayUnion, updateDoc, writeBatch } from "firebase/firestore";

export const UserContext = createContext<UserContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
}

// Helper function to remove undefined values from objects before sending to Firestore.
const sanitizeForFirestore = (obj: any): any => {
    if (obj === null || typeof obj !== 'object') {
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(sanitizeForFirestore).filter(v => v !== undefined);
    }
    
    const sanitized: {[key: string]: any} = {};
    for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            const value = obj[key];
            if (value !== undefined) {
                 sanitized[key] = sanitizeForFirestore(value);
            }
        }
    }
    return sanitized;
}


// Función para sincronizar perfiles públicos y privados
const syncPublicProfile = async (uid: string, data: Partial<UserProfile>) => {
    console.log('[SYNC] Iniciando sincronización para:', uid);
    // Use a try-catch to avoid crashing on circular references if they ever appear
    try {
      console.log('[SYNC] Datos recibidos:', JSON.stringify(data, null, 2));
    } catch (e) {
      console.error('[SYNC] Error stringifying received data:', e);
      console.log('[SYNC] Datos recibidos (sin stringify):', data);
    }
    const publicProfileRef = doc(db, 'publicUsers', uid);
    
    const publicData: Partial<PublicUserProfile> = {
        id: uid,
        name: data.name,
        roles: data.roles ?? ['buyer'], // Default to buyer
        avatar: data.avatar,
        buyerReputation: data.buyerReputation ?? { average: 0, count: 0 }, // Default reputation
    };
    
    if (data.sellerProfile) {
        console.log('[SYNC] sellerProfile encontrado:', JSON.stringify(data.sellerProfile, null, 2));
        publicData.sellerProfile = {
            storeName: data.sellerProfile.storeName,
            bio: data.sellerProfile.bio,
            reputation: data.sellerProfile.reputation || { average: 0, count: 0 },
            avatar: data.sellerProfile.avatar,
            manualStatus: data.sellerProfile.manualStatus,
            temporaryCloseUntil: data.sellerProfile.temporaryCloseUntil,
            workingDays: data.sellerProfile.workingDays,
            shifts: data.sellerProfile.shifts,
        };
         console.log('[SYNC] publicData.sellerProfile después de asignar:', JSON.stringify(publicData.sellerProfile, null, 2));
    }
    
    // Safety check for buyer reputation
    if (!publicData.buyerReputation) {
        publicData.buyerReputation = { average: 0, count: 0 };
    }
    
    console.log('[SYNC] Objeto final a guardar en publicUsers:', JSON.stringify(publicData, null, 2));
    await setDoc(publicProfileRef, sanitizeForFirestore(publicData), { merge: true });
    console.log('[SYNC] Guardado exitoso en publicUsers');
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
    const unsubscribe = onSnapshot(userRef, async (docSnap) => {
        if (docSnap.exists()) {
            const profileData = { id: docSnap.id, ...docSnap.data() } as UserProfile;
            setUserProfile(profileData);
            await syncPublicProfile(user.uid, profileData); // Sync on profile change
        } else {
            const newProfileData: Omit<UserProfile, 'id' | 'createdAt'> = {
                name: user.displayName || user.email?.split('@')[0] || 'Nuevo Usuario',
                email: user.email!,
                phone: user.phoneNumber || '',
                avatar: user.photoURL || '',
                roles: ['buyer'],
                buyerReputation: { average: 0, count: 0 },
            };
            await setDoc(userRef, sanitizeForFirestore({ ...newProfileData, createdAt: serverTimestamp() }));
            // No need to call sync here, the snapshot will trigger it.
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
    if (!user || !userProfile) return;

    const userRef = doc(db, 'users', user.uid);
    
    // Merge sellerProfile data if it exists in the update
    const finalData = { ...dataToUpdate };
    if (finalData.sellerProfile) {
        finalData.sellerProfile = {
            ...userProfile.sellerProfile,
            ...finalData.sellerProfile,
        };
    }

    const updatedDataWithTimestamp = { ...finalData, updatedAt: serverTimestamp() };

    await updateDoc(userRef, sanitizeForFirestore(updatedDataWithTimestamp));
    
}, [user, userProfile]);

  const addRoleToUser = useCallback(async (role: 'seller' | 'delivery_person', profileData: Partial<SellerProfileData> | Partial<DeliveryProfileData> = {}) => {
      if (!user || !userProfile) return;
      
      const currentRoles = Array.isArray(userProfile.roles) ? userProfile.roles : [];

      if (currentRoles.includes(role)) return;

      const updatedRoles = [...currentRoles, role];
      let dataToUpdate: Partial<UserProfile> = { roles: updatedRoles };

      const defaultReputation: Reputation = { average: 0, count: 0 };

      if (role === 'seller') {
          dataToUpdate.sellerProfile = {
              ...(userProfile.sellerProfile || {}),
              ...(profileData as Partial<SellerProfileData>)
          };
           if (!dataToUpdate.sellerProfile.reputation) {
                dataToUpdate.sellerProfile.reputation = defaultReputation;
           }
      } else if (role === 'delivery_person') {
          dataToUpdate.deliveryProfile = {
              ...(userProfile.deliveryProfile || {}),
              ...(profileData as Partial<DeliveryProfileData>)
          }
           if (!dataToUpdate.deliveryProfile.reputation) {
                dataToUpdate.deliveryProfile.reputation = defaultReputation;
           }
      }

      await updateUserProfile(dataToUpdate);
      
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
