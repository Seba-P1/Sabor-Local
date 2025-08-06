
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './use-auth';

/**
 * Hook simplificado para proteger rutas.
 * Su única responsabilidad es verificar el estado de autenticación del `useAuth` hook.
 * Si el usuario no está autenticado, redirige a /login.
 * Ya no maneja la creación de perfiles, esa lógica se delega a los componentes de los paneles.
 */
export function useRequireProfile() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // No hacer nada mientras el estado de autenticación se está resolviendo.
    if (authLoading) {
      return;
    }

    // Si la autenticación se resolvió y no hay usuario, redirigir a login.
    if (!user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  // Devuelve el estado de carga para que el componente que lo usa pueda mostrar un loader.
  return { isLoading: authLoading || !user };
}
