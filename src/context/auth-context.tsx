"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback, useRef } from "react";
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
import type {
  UserContextType,
  UserProfile,
  PublicUserProfile,
  SellerProfileData,
  DeliveryProfileData,
  Reputation,
  SellerType,
  SavedAddress,
  BuyerProfileData,
  UserRole,
} from "@/types";
import {
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  updateDoc,
  writeBatch,
  Timestamp,
  arrayRemove,
} from "firebase/firestore";
import { nanoid } from "nanoid";

export const UserContext = createContext<UserContextType | undefined>(undefined);

async function updateSession(idToken: string | null) {
  await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
}

const sanitizeForFirestore = (obj: any): any => {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore).filter((v) => v !== undefined);
  }

  if (obj instanceof Timestamp) {
    return obj;
  }

  const sanitized: { [key: string]: any } = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const value = obj[key];
      if (value !== undefined) {
        sanitized[key] = sanitizeForFirestore(value);
      }
    }
  }
  return sanitized;
};

const syncPublicProfile = async (uid: string, data: Partial<UserProfile>) => {
  const publicProfileRef = doc(db, "publicUsers", uid);

  const publicData: Partial<PublicUserProfile> = {
    id: uid,
    name: data.name,
    roles: data.roles ?? ["buyer"],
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
};

/**
 * ✅ FIX CRÍTICO: Función para comparar objetos profundamente
 * Evita re-renders innecesarios cuando los datos no cambian realmente
 */
const deepEqual = (obj1: any, obj2: any): boolean => {
  if (obj1 === obj2) return true;
  
  if (typeof obj1 !== 'object' || typeof obj2 !== 'object' || obj1 === null || obj2 === null) {
    return false;
  }
  
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);
  
  if (keys1.length !== keys2.length) return false;
  
  for (const key of keys1) {
    if (!keys2.includes(key)) return false;
    if (!deepEqual(obj1[key], obj2[key])) return false;
  }
  
  return true;
};

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // ✅ FIX CRÍTICO: Ref para almacenar el último perfil y evitar re-renders innecesarios
  const lastProfileRef = useRef<UserProfile | null>(null);

  const handleAuthError = (err: any) => {
    if (err?.code === "auth/popup-closed-by-user") {
      setAuthError(null);
      return;
    }
    console.error("Firebase Auth Error:", err?.code, err?.message);
    switch (err?.code) {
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
        setAuthError("Ocurrió un error inesperado. Por favor, intenta de nuevo.");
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
        lastProfileRef.current = null;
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
    }

    const userRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(
      userRef,
      async (docSnap) => {
        if (docSnap.exists()) {
          const profileData = { id: docSnap.id, ...(docSnap.data() as any) } as UserProfile;
          
          // ✅ FIX CRÍTICO: Solo actualizar el estado si los datos realmente cambiaron
          // Esto previene re-renders innecesarios que cierran los Sheets
          if (!deepEqual(lastProfileRef.current, profileData)) {
            lastProfileRef.current = profileData;
            setUserProfile(profileData);
            await syncPublicProfile(user.uid, profileData);
          }
        } else {
          const newProfileData: Partial<UserProfile> = {
            name: user.displayName || user.email?.split("@")[0] || "Nuevo Usuario",
            email: user.email ?? "",
            phone: user.phoneNumber || "",
            avatar: user.photoURL || "",
            roles: ["buyer"],
            buyerReputation: { average: 0, count: 0 },
            buyerProfile: {
              savedAddresses: [],
              favoriteProducts: [],
              favoriteSellers: [],
            },
          };
          await setDoc(userRef, sanitizeForFirestore({ ...newProfileData, createdAt: serverTimestamp() }));
        }
        setIsLoading(false);
        setIsLoaded(true);
      },
      (error) => {
        console.error("Error listening to user profile:", error);
        setUserProfile(null);
        lastProfileRef.current = null;
        setIsLoading(false);
        setIsLoaded(true);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const loginWithEmail = async (email: string, pass: string): Promise<FirebaseUser | null> => {
    setAuthError(null);
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, pass);
      return userCredential.user;
    } catch (e) {
      handleAuthError(e);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const registerWithEmail = async (email: string, pass: string): Promise<FirebaseUser | null> => {
    setAuthError(null);
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      return userCredential.user;
    } catch (e) {
      handleAuthError(e);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (): Promise<FirebaseUser | null> => {
    setAuthError(null);
    setIsLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } catch (e) {
      handleAuthError(e);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    await signOut(auth);
    setUser(null);
    setUserProfile(null);
    lastProfileRef.current = null;
    await updateSession(null);
    setIsLoading(false);
  };

  const updateUserProfile = useCallback(
    async (dataToUpdate: Partial<UserProfile>) => {
      if (!user) {
        console.error("No hay usuario autenticado para actualizar el perfil.");
        return;
      }

      const baseProfile = userProfile ? JSON.parse(JSON.stringify(userProfile)) : {};
      const userRef = doc(db, "users", user.uid);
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
          ...updatedData.deliveryProfile,
        };
      }
      if (updatedData.buyerProfile) {
        updatedData.buyerProfile = {
          ...baseProfile.buyerProfile,
          ...updatedData.buyerProfile,
        };
      }

      if (!updatedData.buyerProfile) {
        updatedData.buyerProfile = baseProfile.buyerProfile || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] };
      }

      const updatedDataWithTimestamp = { ...updatedData, updatedAt: serverTimestamp() };

      await updateDoc(userRef, sanitizeForFirestore(updatedDataWithTimestamp));
    },
    [user, userProfile]
  );

  const addRoleToUser = useCallback(
    async (role: UserRole, profileData: Partial<SellerProfileData> | Partial<DeliveryProfileData> = {}) => {
      if (!user || !userProfile) return;

      const currentRoles = Array.isArray(userProfile.roles) ? userProfile.roles : [];

      if (currentRoles.includes(role)) return;

      const updatedRoles = [...currentRoles, role];
      let dataToUpdate: Partial<UserProfile> = { roles: updatedRoles };

      const defaultReputation: Reputation = { average: 0, count: 0 };

      if (role === "seller") {
        dataToUpdate.sellerProfile = {
          reputation: defaultReputation,
          ...(profileData as Partial<SellerProfileData>),
        };
      } else if (role === "delivery_person") {
        dataToUpdate.deliveryProfile = {
          reputation: defaultReputation,
          ...(profileData as Partial<DeliveryProfileData>),
        };
      }

      await updateUserProfile(dataToUpdate);
    },
    [user, userProfile, updateUserProfile]
  );

  const addSavedAddress = useCallback(
    async (address: Omit<SavedAddress, "id" | 'isDefault' | "address"> & { isDefault?: boolean }) => {
      if (!user || !userProfile) return;

      const userRef = doc(db, "users", user.uid);

      const newAddress: SavedAddress = {
        ...address,
        id: nanoid(),
        address: `${address.street} ${address.streetNumber}`,
        isDefault: address.isDefault ?? false,
      };

      const currentBuyerProfile = userProfile.buyerProfile || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] };
      
      let updatedAddresses = [...currentBuyerProfile.savedAddresses, newAddress];

      if (newAddress.isDefault || updatedAddresses.length === 1) {
          updatedAddresses = updatedAddresses.map(addr => ({ ...addr, isDefault: addr.id === newAddress.id }));
      }
      
      await updateDoc(userRef, {
        "buyerProfile.savedAddresses": updatedAddresses,
      });
    },
    [user, userProfile]
  );

  const removeSavedAddress = useCallback(
    async (addressId: string) => {
      if (!user || !userProfile?.buyerProfile) return;
      const userRef = doc(db, "users", user.uid);
      const updatedAddresses = userProfile.buyerProfile.savedAddresses.filter((a) => a.id !== addressId);
      await updateDoc(userRef, {
        "buyerProfile.savedAddresses": updatedAddresses,
      });
    },
    [user, userProfile]
  );

  const setDefaultAddress = useCallback(
    async (addressId: string) => {
      if (!user || !userProfile?.buyerProfile) return;
      const userRef = doc(db, "users", user.uid);
      const updatedAddresses = userProfile.buyerProfile.savedAddresses.map((addr) => ({
        ...addr,
        isDefault: addr.id === addressId,
      }));
      await updateDoc(userRef, {
        "buyerProfile.savedAddresses": updatedAddresses,
      });
    },
    [user, userProfile]
  );

  // ✅ FIX CRÍTICO: Optimización de favoritos con actualización local
  const addFavoriteProduct = useCallback(
    async (compositeProductId: string) => {
      if (!user) return;
      
      // Actualización optimista del estado local
      if (userProfile?.buyerProfile && !userProfile.buyerProfile.favoriteProducts.includes(compositeProductId)) {
        const updatedProfile = {
          ...userProfile,
          buyerProfile: {
            ...userProfile.buyerProfile,
            favoriteProducts: [...userProfile.buyerProfile.favoriteProducts, compositeProductId]
          }
        };
        lastProfileRef.current = updatedProfile;
        setUserProfile(updatedProfile);
      }
      
      // Actualizar Firestore en background
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        "buyerProfile.favoriteProducts": arrayUnion(compositeProductId),
      });
    },
    [user, userProfile]
  );

  const removeFavoriteProduct = useCallback(
    async (compositeProductId: string) => {
      if (!user) return;
      
      // Actualización optimista del estado local
      if (userProfile?.buyerProfile) {
        const updatedProfile = {
          ...userProfile,
          buyerProfile: {
            ...userProfile.buyerProfile,
            favoriteProducts: userProfile.buyerProfile.favoriteProducts.filter(id => id !== compositeProductId)
          }
        };
        lastProfileRef.current = updatedProfile;
        setUserProfile(updatedProfile);
      }
      
      // Actualizar Firestore en background
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        "buyerProfile.favoriteProducts": arrayRemove(compositeProductId),
      });
    },
    [user, userProfile]
  );

  const addFavoriteSeller = useCallback(
    async (sellerId: string) => {
      if (!user) return;
      
      // Actualización optimista del estado local
      if (userProfile?.buyerProfile && !userProfile.buyerProfile.favoriteSellers.includes(sellerId)) {
        const updatedProfile = {
          ...userProfile,
          buyerProfile: {
            ...userProfile.buyerProfile,
            favoriteSellers: [...userProfile.buyerProfile.favoriteSellers, sellerId]
          }
        };
        lastProfileRef.current = updatedProfile;
        setUserProfile(updatedProfile);
      }
      
      // Actualizar Firestore en background
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        "buyerProfile.favoriteSellers": arrayUnion(sellerId),
      });
    },
    [user, userProfile]
  );

  const removeFavoriteSeller = useCallback(
    async (sellerId: string) => {
      if (!user) return;
      
      // Actualización optimista del estado local
      if (userProfile?.buyerProfile) {
        const updatedProfile = {
          ...userProfile,
          buyerProfile: {
            ...userProfile.buyerProfile,
            favoriteSellers: userProfile.buyerProfile.favoriteSellers.filter(id => id !== sellerId)
          }
        };
        lastProfileRef.current = updatedProfile;
        setUserProfile(updatedProfile);
      }
      
      // Actualizar Firestore en background
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        "buyerProfile.favoriteSellers": arrayRemove(sellerId),
      });
    },
    [user, userProfile]
  );
  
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
      user, userProfile, isLoaded, isLoading, authError, 
      updateUserProfile, addRoleToUser, addSavedAddress, removeSavedAddress, setDefaultAddress,
      addFavoriteProduct, removeFavoriteProduct, addFavoriteSeller, removeFavoriteSeller
  ]);

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};