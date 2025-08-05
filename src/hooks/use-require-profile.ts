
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
 * Hook de sesión definitivo y robusto.
 * 1. Espera a que el estado de auth de Firebase se resuelva.
 * 2. Carga el perfil de usuario desde Firestore.
 * 3. Si el perfil NO existe, lo crea con el rol solicitado o 'buyer' por defecto.
 * 4. Protege la ruta, redirigiendo a /login si no hay usuario.
 * 5. Devuelve el estado de carga y el perfil del usuario.
 */
export function useRequireProfile(options: UseRequireProfileOptions = {}) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  
  const { requiredRole = 'buyer' } = options;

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
        // Perfil no encontrado, lo creamos con el rol solicitado.
        console.log(`No profile found for user ${user.uid}, creating new profile with role: ${requiredRole}.`);
        const commonData = {
            id: user.uid,
            name: user.displayName || user.email?.split('@')[0] || 'Usuario Anónimo',
            email: user.email!,
            phone: user.phoneNumber || '',
            reputation: { average: 0, count: 0 },
        };

        const newUserProfile: UserProfile = {
            ...commonData,
            role: requiredRole,
        };
        
        // Crear el documento base en 'users'
        await setDoc(profileRef, newUserProfile);

        // Crear el documento específico del rol
        if (requiredRole === 'buyer') {
             await setDoc(doc(db, "buyers", user.uid), { ...commonData, role: 'buyer' });
        } else if (requiredRole === 'seller') {
            await setDoc(doc(db, "sellers", user.uid), { 
                ...commonData, 
                role: 'seller', 
                sellerType: 'cocinero', 
                avatar: user.photoURL || '',
                address: '',
                bio: ''
            });
        } else if (requiredRole === 'delivery') {
            await setDoc(doc(db, "deliveryPersons", user.uid), {
                ...commonData,
                role: 'delivery',
                avatar: user.photoURL || '',
                isAvailable: false
            });
        }

        setProfile(newUserProfile);
      }
    }).catch(error => {
      console.error("Error fetching or creating user profile:", error);
      setProfile(null);
      // Opcional: Redirigir a una página de error en lugar de login.
      router.push('/login'); 
    }).finally(() => {
      setProfileLoading(false);
    });

  }, [user, authLoading, router, requiredRole]);

  return { 
    userProfile: profile, 
    isLoading: authLoading || profileLoading 
  };
}

