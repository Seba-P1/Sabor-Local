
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
import type { UserContextType, UserProfile, Seller } from "@/types";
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
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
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
    
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined;

    if (user) {
      const profileRef = doc(db, 'users', user.uid);
      unsubscribeProfile = onSnapshot(profileRef, async (docSnap) => {
        let baseProfile: UserProfile;
        if (docSnap.exists()) {
          baseProfile = { id: docSnap.id, ...docSnap.data() } as UserProfile;
        } else {
          // Create a default buyer profile for new users
          const newProfile: UserProfile = {
            id: user.uid,
            name: user.displayName || 'Nuevo Usuario',
            email: user.email!,
            phone: user.phoneNumber || '',
            roles: ['buyer'],
            createdAt: serverTimestamp()
          };
          await setDoc(profileRef, newProfile);
          baseProfile = newProfile;
        }

        // --- UNIFIED PROFILE LOGIC ---
        // Now, check for seller or delivery person data in their respective collections
        // and merge it into the main userProfile state.
        
        let finalProfile = { ...baseProfile };

        if (baseProfile.roles.includes('seller')) {
            const sellerRef = doc(db, 'sellers', user.uid);
            const sellerSnap = await getDoc(sellerRef);
            if (sellerSnap.exists()) {
                const sellerData = sellerSnap.data() as Omit<Seller, 'id'>;
                 // Merge seller-specific fields into the user profile
                 // We avoid overwriting base fields like name, email, phone
                 finalProfile = { ...finalProfile, ...sellerData, sellerId: sellerSnap.id };
            }
        }
        
        if (baseProfile.roles.includes('delivery_person')) {
            const deliveryRef = doc(db, 'deliveryPersons', user.uid);
            const deliverySnap = await getDoc(deliveryRef);
            if (deliverySnap.exists()) {
                // Merge delivery-person-specific fields
                finalProfile = { ...finalProfile, ...deliverySnap.data() };
            }
        }
        
        setUserProfile(finalProfile);
        setIsLoading(false);
        setIsLoaded(true);

      }, (error) => {
          console.error("Error fetching user profile:", error);
          setIsLoading(false);
          setIsLoaded(true);
      });
    } else {
      setUserProfile(null);
    }

    return () => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, [user]);

  const updateUserProfile = useCallback(async (dataToUpdate: Partial<UserProfile>) => {
    if (!user) return;
    // This function now only updates the base `/users` document.
    // Specific profile updates (like seller bio or delivery availability) should
    // be handled in their respective contexts/hooks to write to the correct collection.
    const profileRef = doc(db, 'users', user.uid);
    await setDoc(profileRef, { ...dataToUpdate, updatedAt: serverTimestamp() }, { merge: true });
  }, [user]);

  const addRoleToUser = useCallback(async (role: 'seller' | 'delivery_person') => {
      if (!user) return;
      const profileRef = doc(db, 'users', user.uid);
      await updateDoc(profileRef, {
          roles: arrayUnion(role)
      });

      // Also create the initial document in the corresponding collection if it doesn't exist
      if (role === 'seller') {
          const sellerRef = doc(db, 'sellers', user.uid);
          const sellerDoc = await getDoc(sellerRef);
          if (!sellerDoc.exists()) {
              await setDoc(sellerRef, {
                  name: user.displayName || 'Nuevo Vendedor',
                  avatar: user.photoURL || '',
                  reputation: { average: 0, count: 0 },
              });
          }
      } else if (role === 'delivery_person') {
           const deliveryRef = doc(db, 'deliveryPersons', user.uid);
           const deliveryDoc = await getDoc(deliveryRef);
           if (!deliveryDoc.exists()) {
               await setDoc(deliveryRef, {
                   name: user.displayName || 'Nuevo Repartidor',
                   email: user.email,
                   isAvailable: false,
                   workZones: [],
                   rating: { average: 0, count: 0 }
               })
           }
      }

  }, [user]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error) {
      handleAuthError(error);
      return null;
    } finally {
        // isLoading will be set to false by the onAuthStateChanged listener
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

    