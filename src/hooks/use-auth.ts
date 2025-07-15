
"use client";

import { useContext, useEffect } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/context/auth-context";
import { auth } from "@/lib/firebase";

async function updateSession(idToken: string | null) {
  try {
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });

    if (!res.ok) {
      // Si el servidor falla en crear la sesión, deslogueamos al usuario del cliente
      // para evitar un estado inconsistente.
      if(auth) await auth.signOut();
    }
  } catch (error) {
    console.error("Error updating session:", error);
    if(auth) await auth.signOut();
  }
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  const router = useRouter();

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  useEffect(() => {
    if (auth) {
        // Este listener se dispara al iniciar y cada vez que cambia el token del usuario (login/logout).
        const unsubscribe = onIdTokenChanged(auth, async (user) => {
        if (user) {
            const idToken = await user.getIdToken();
            await updateSession(idToken);
        } else {
            await updateSession(null);
        }
        // Forzamos un refresh del router para que los componentes de servidor
        // re-evalúen el estado de autenticación.
        router.refresh();
        });

        // Limpiamos el listener cuando el componente se desmonta.
        return () => unsubscribe();
    }
  }, [router]);

  return context;
};
