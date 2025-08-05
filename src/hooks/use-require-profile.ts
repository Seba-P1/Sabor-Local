
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './use-auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserProfile, UserRole } from '@/types';

interface UseRequireProfileOptions {
  requiredRole?: UserRole;
}

/**
 * Hook de sesión robusto y seguro.
 * 1. Espera a que el estado de auth de Firebase se resuelva.
 * 2. Carga el perfil del usuario desde la colección de su rol (`sellers`, `buyers`, `deliveryPersons`).
 * 3. Si el perfil NO existe en ninguna colección, crea un perfil de 'buyer' por defecto, que es la acción más segura.
 * 4. NUNCA sobrescribe un perfil existente.
 * 5. Protege la ruta, redirigiendo a /login si no hay usuario.
 */
export function useRequireProfile(options: UseRequireProfileOptions = {}) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      router.push('/login');
      return;
    }

    const findOrCreateProfile = async () => {
      // 1. Intentar encontrar el perfil en las colecciones de roles existentes
      const sellerRef = doc(db, 'sellers', user.uid);
      const buyerRef = doc(db, 'buyers', user.uid);
      const deliveryRef = doc(db, 'deliveryPersons', user.uid);

      const [sellerSnap, buyerSnap, deliverySnap] = await Promise.all([
        getDoc(sellerRef),
        getDoc(buyerRef),
        getDoc(deliveryRef),
      ]);

      if (sellerSnap.exists()) {
        setProfile({ role: 'seller', ...sellerSnap.data() } as UserProfile);
        return;
      }
      if (buyerSnap.exists()) {
        setProfile({ role: 'buyer', ...buyerSnap.data() } as UserProfile);
        return;
      }
      if (deliverySnap.exists()) {
        setProfile({ role: 'delivery', ...deliverySnap.data() } as UserProfile);
        return;
      }

      // 2. Si NO existe en ningún lado, es un usuario nuevo de verdad.
      // Crear un perfil de comprador por defecto como la acción más segura.
      console.log(`No profile found for user ${user.uid}. Creating a new default 'buyer' profile.`);
      const newBuyerProfile: Omit<UserProfile, 'role'> = {
        id: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Nuevo Comprador',
        email: user.email!,
        phone: user.phoneNumber || '',
        reputation: { average: 0, count: 0 },
      };

      await setDoc(buyerRef, newBuyerProfile);
      setProfile({ ...newBuyerProfile, role: 'buyer' });
    };

    findOrCreateProfile()
      .catch(error => {
        console.error("Error fetching or creating user profile:", error);
        setProfile(null);
        router.push('/login'); // Fallback en caso de error
      })
      .finally(() => {
        setProfileLoading(false);
      });

  }, [user, authLoading, router]);

  return { 
    userProfile: profile, 
    isLoading: authLoading || profileLoading 
  };
}
