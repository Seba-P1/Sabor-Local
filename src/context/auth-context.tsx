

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
import type { UserContextType, UserProfile, PublicUserProfile, SellerProfileData, DeliveryProfileData, Reputation, SellerType, SavedAddress, BuyerProfileData } from "@/types";
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp, arrayUnion, updateDoc, writeBatch, Timestamp, arrayRemove } from "firebase/firestore";
import { nanoid } from 'nanoid';


export const UserContext = createContext<UserContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
}

const sanitizeForFirestore = (obj: any): any => {
    if (obj === null || typeof obj !== 'object') {
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(sanitizeForFirestore).filter(v => v !== undefined);
    }
    
    if (obj instanceof Timestamp) {
        return obj;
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


const syncPublicProfile = async (uid: string, data: Partial<UserProfile>) => {
    const publicProfileRef = doc(db, 'publicUsers', uid);
    
    const publicData: Partial<PublicUserProfile> = {
        id: uid,
        name: data.name,
        roles: data.roles ?? ['buyer'], 
        avatar: data.avatar,
        buyerReputation: data.buyerReputation ?? { average: 0, count: 0 },
    };
    
    if (data.sellerProfile) {
        publicData.sellerProfile = {
            storeName: data.sellerProfile.storeName,
            bio: data.sellerProfile.bio,
            reputation: data.sellerProfile.reputation || { average: 0, count: 0 },
            avatar: data.sellerProfile.avatar,
            bannerUrl: data.sellerProfile.bannerUrl,
            manualStatus: data.sellerProfile.manualStatus,
            temporaryCloseUntil: data.sellerProfile.temporaryCloseUntil,
            workingDays: data.sellerProfile.workingDays,
            shifts: data.sellerProfile.shifts,
            sellerType: data.sellerProfile.sellerType,
            shippingPrice: data.sellerProfile.shippingPrice,
        };
    }

    if (data.deliveryProfile) {
        publicData.deliveryProfile = {
            ...data.deliveryProfile,
            reputation: data.deliveryProfile.reputation || { average: 0, count: 0 },
        };
    }
    
    if (!publicData.buyerReputation) {
        publicData.buyerReputation = { average: 0, count: 0 };
    }
    
    await setDoc(publicProfileRef, sanitizeForFirestore(publicData), { merge: true });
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
            await syncPublicProfile(user.uid, profileData);
        } else {
            const newProfileData: Partial<UserProfile> = {
                name: user.displayName || user.email?.split('@')[0] || 'Nuevo Usuario',
                email: user.email!,
                phone: user.phoneNumber || '',
                avatar: user.photoURL || '',
                roles: ['buyer'],
                buyerReputation: { average: 0, count: 0 },
                buyerProfile: { 
                    savedAddresses: [],
                    favoriteProducts: [],
                    favoriteSellers: [],
                }
            };
            await setDoc(userRef, sanitizeForFirestore({ ...newProfileData, createdAt: serverTimestamp() }));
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
    if (!user) {
        console.error("No hay usuario autenticado para actualizar el perfil.");
        return;
    }
    
    const baseProfile = userProfile ? JSON.parse(JSON.stringify(userProfile)) : {};

    const userRef = doc(db, 'users', user.uid);
    
    let updatedData: Partial<UserProfile> = { ...dataToUpdate };

    if (updatedData.sellerProfile) {
        updatedData.sellerProfile = {
            ...baseProfile.sellerProfile,
            ...updatedData.sellerProfile,
        };
    }
    if (updatedData.deliveryProfile) {
         updatedData.deliveryProfile = {
            ...baseProfile.deliveryProfile,
            ...updatedData.deliveryProfile
         }
    }
    if (updatedData.buyerProfile) {
        updatedData.buyerProfile = {
            ...baseProfile.buyerProfile,
            ...updatedData.buyerProfile
        }
    }

    // Initialize buyerProfile if it doesn't exist
    if (!updatedData.buyerProfile) {
        updatedData.buyerProfile = baseProfile.buyerProfile || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] };
    }

    const updatedDataWithTimestamp = { ...updatedData, updatedAt: serverTimestamp() };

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
              ...(profileData as Partial<SellerProfileData>)
          };
           if (!dataToUpdate.sellerProfile.reputation) {
                dataToUpdate.sellerProfile.reputation = defaultReputation;
           }
      } else if (role === 'delivery_person') {
          dataToUpdate.deliveryProfile = {
              ...(profileData as Partial<DeliveryProfileData>)
          }
           if (!dataToUpdate.deliveryProfile.reputation) {
                dataToUpdate.deliveryProfile.reputation = defaultReputation;
           }
      }

      await updateUserProfile(dataToUpdate);
      
  }, [user, userProfile, updateUserProfile]);

  const addSavedAddress = useCallback(async (address: Omit<SavedAddress, 'id' | 'address'>) => {
    if (!user || !userProfile) return;
    
    const userRef = doc(db, 'users', user.uid);
    
    const newAddress: SavedAddress = { 
      ...address, 
      id: nanoid(),
      address: `${address.street} ${address.streetNumber}`
    };
    
    const currentBuyerProfile = userProfile.buyerProfile || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] };
    
    if (currentBuyerProfile.savedAddresses.length === 0) {
      newAddress.isDefault = true;
    }
    
    const updatedAddresses = [...currentBuyerProfile.savedAddresses, newAddress];
    
    await updateDoc(userRef, {
      'buyerProfile.savedAddresses': updatedAddresses
    });
  }, [user, userProfile]);

  const removeSavedAddress = useCallback(async (addressId: string) => {
    if (!user || !userProfile?.buyerProfile) return;
    const userRef = doc(db, 'users', user.uid);
    const updatedAddresses = userProfile.buyerProfile.savedAddresses.filter(a => a.id !== addressId);
    await updateDoc(userRef, {
        'buyerProfile.savedAddresses': updatedAddresses
    });
  }, [user, userProfile]);
  
  const setDefaultAddress = useCallback(async (addressId: string) => {
      if (!user || !userProfile?.buyerProfile) return;
      const userRef = doc(db, 'users', user.uid);
      const updatedAddresses = userProfile.buyerProfile.savedAddresses.map(addr => ({
          ...addr,
          isDefault: addr.id === addressId
      }));
       await updateDoc(userRef, {
        'buyerProfile.savedAddresses': updatedAddresses,
        'buyerProfile.defaultAddressId': addressId
    });

  }, [user, userProfile]);

  const addFavoriteProduct = useCallback(async (compositeProductId: string) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
        'buyerProfile.favoriteProducts': arrayUnion(compositeProductId)
    });
  }, [user]);

  const removeFavoriteProduct = useCallback(async (compositeProductId: string) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
        'buyerProfile.favoriteProducts': arrayRemove(compositeProductId)
    });
  }, [user]);

  const addFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
        'buyerProfile.favoriteSellers': arrayUnion(sellerId)
    });
  }, [user]);

  const removeFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, {
        'buyerProfile.favoriteSellers': arrayRemove(sellerId)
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
    addSavedAddress,
    removeSavedAddress,
    setDefaultAddress,
    addFavoriteProduct,
    removeFavoriteProduct,
    addFavoriteSeller,
    removeFavoriteSeller,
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
    addRoleToUser,
    addSavedAddress,
    removeSavedAddress,
    setDefaultAddress,
    addFavoriteProduct,
    removeFavoriteProduct,
    addFavoriteSeller,
    removeFavoriteSeller,
  ]);
  
  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};
