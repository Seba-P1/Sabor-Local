
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './use-auth';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserProfile } from '@/types';

/**
 * Hook de sesión definitivo.
 * 1. Espera a que el estado de auth de Firebase se resuelva.
 * 2. Carga el perfil de usuario desde Firestore.
 * 3. Protege la ruta, redirigiendo si es necesario.
 * 4. Devuelve el estado de carga y el perfil del usuario.
 */
export function useRequireProfile() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    if (authLoading) {
      // Aún esperando la respuesta de Firebase Auth, no hacer nada.
      return;
    }

    if (!user) {
      // No hay usuario autenticado en Firebase, redirigir a login.
      router.push('/login');
      return;
    }

    // Hay un usuario de Firebase, buscar su perfil en Firestore.
    const profileRef = doc(db, 'users', user.uid);
    getDoc(profileRef).then(docSnap => {
      if (docSnap.exists()) {
        // El perfil existe, lo guardamos en el estado.
        setProfile(docSnap.data() as UserProfile);
      } else {
        // No hay perfil, redirigir a la página de bienvenida para crearlo.
        setProfile(null);
        router.push('/welcome');
      }
    }).catch(error => {
      console.error("Error fetching user profile:", error);
      // En caso de error, tratar como si no tuviera perfil.
      setProfile(null);
      router.push('/login');
    }).finally(() => {
      // La carga del perfil ha terminado.
      setProfileLoading(false);
    });

  }, [user, authLoading, router]);

  return { 
    userProfile: profile, 
    isLoading: authLoading || profileLoading 
  };
}
