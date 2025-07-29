
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './use-auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserProfile } from '@/types';

/**
 * Hook de sesión definitivo y robusto.
 * 1. Espera a que el estado de auth de Firebase se resuelva.
 * 2. Carga el perfil de usuario desde Firestore.
 * 3. Si el perfil NO existe, lo crea con un rol de 'buyer' por defecto. Esto previene bucles de redirección.
 * 4. Protege la ruta, redirigiendo a /login si no hay usuario.
 * 5. Devuelve el estado de carga y el perfil del usuario.
 */
export function useRequireProfile() {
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

    const profileRef = doc(db, 'users', user.uid);
    getDoc(profileRef).then(async (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      } else {
        // Perfil no encontrado, lo creamos con rol de 'buyer' por defecto.
        console.log(`No profile found for user ${user.uid}, creating default 'buyer' profile.`);
        const newUserProfile: UserProfile = {
            id: user.uid,
            name: user.displayName || user.email?.split('@')[0] || 'Usuario Anónimo',
            email: user.email!,
            phone: user.phoneNumber || '',
            role: 'buyer',
            reputation: { average: 0, count: 0 },
        };
        
        // Crear el documento 'users'
        await setDoc(profileRef, newUserProfile);
        
        // Crear el documento 'buyers' correspondiente
        await setDoc(doc(db, "buyers", user.uid), {
            id: user.uid,
            name: newUserProfile.name,
            email: user.email,
            phone: '',
            role: 'buyer',
            reputation: { average: 0, count: 0 }
        });

        setProfile(newUserProfile);
      }
    }).catch(error => {
      console.error("Error fetching or creating user profile:", error);
      setProfile(null);
      router.push('/login');
    }).finally(() => {
      setProfileLoading(false);
    });

  }, [user, authLoading, router]);

  return { 
    userProfile: profile, 
    isLoading: authLoading || profileLoading 
  };
}
