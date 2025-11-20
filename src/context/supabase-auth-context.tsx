
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User as SupabaseUser, AuthError } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import type { UserContextType, UserRole } from "@/types";

type Profile = Database['public']['Tables']['profiles']['Row'];

export const SupabaseAuthContext = createContext<UserContextType | undefined>(undefined);

export const SupabaseAuthProvider = ({ children }: { children: ReactNode }) => {
  const supabase = useMemo(createClient, []);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleAuthError = useCallback((err: AuthError) => {
    console.error("Supabase Auth Error:", err.name, err.message);
    switch (err.message) {
      case "Invalid login credentials":
        setAuthError("Email o contraseña incorrectos. Por favor, verifica tus datos.");
        break;
      case "User already registered":
        setAuthError("Ya existe una cuenta con este email. Por favor, intenta ingresar.");
        break;
      case "Email not confirmed":
         setAuthError("Por favor, confirma tu email para poder ingresar.");
         break;
      case "For security purposes, you can only request this after 5 seconds.":
         setAuthError("Estás intentando registrarte demasiado rápido. Por favor, espera unos segundos.");
         break;
      default:
        setAuthError("Ocurrió un error inesperado. Por favor, intenta de nuevo.");
        break;
    }
  }, []);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setIsLoading(true);
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);

      if (sessionUser) {
        const { data: profileData, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sessionUser.id)
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116: '0 rows'
          console.error("Error fetching profile:", error);
          setProfile(null);
        } else if (profileData) {
          setProfile(profileData);
        } else {
          // Si el perfil no existe, crear uno nuevo
          const { data: newProfile, error: insertError } = await supabase
            .from('profiles')
            .insert({
              id: sessionUser.id,
              email: sessionUser.email!,
              display_name: sessionUser.user_metadata?.full_name || sessionUser.email?.split('@')[0],
              avatar_url: sessionUser.user_metadata?.avatar_url,
              roles: ['buyer']
            })
            .select()
            .single();
          
          if (insertError) {
            console.error("Error creating profile:", insertError);
            setProfile(null);
          } else {
            setProfile(newProfile);
          }
        }
      } else {
        setProfile(null);
      }
      setIsLoading(false);
      setIsLoaded(true);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);
  
  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<SupabaseUser | null> => {
      setAuthError(null);
      setIsLoading(true);
      
      console.log('=== INICIO LOGIN DEBUG ===');
      console.log('1. Email recibido:', email);
      console.log('2. Password length:', password.length);
      console.log('3. Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
      console.log('4. Anon Key present:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
      
      const cleanEmail = email.trim().toLowerCase();
      console.log('5. Email limpio:', cleanEmail);
      
      try {
        console.log('6. Llamando a signInWithPassword...');
        
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: password,
        });

        console.log('7. Respuesta recibida');
        console.log('   - Error presente:', !!error);
        console.log('   - Error code:', error?.code);
        console.log('   - Error message:', error?.message);
        console.log('   - Error status:', error?.status);
        console.log('   - Data user presente:', !!data?.user);
        console.log('   - Data session presente:', !!data?.session);

        if (error) {
          console.error('8. Error detectado, llamando handleAuthError');
          handleAuthError(error);
          return null;
        }

        if (!data.user) {
          console.error('9. No hay usuario en la respuesta');
          setAuthError("No se pudo autenticar el usuario.");
          return null;
        }

        console.log('10. Login exitoso, usuario ID:', data.user.id);
        console.log('=== FIN LOGIN DEBUG ===');
        return data.user;
      } catch (error: any) {
        console.error('11. ERROR INESPERADO:', {
          message: error?.message,
          code: error?.code,
          stack: error?.stack
        });
        handleAuthError(error);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [supabase, handleAuthError]
  );
  
  const registerWithEmail = useCallback(
    async (email: string, password: string): Promise<SupabaseUser | null> => {
      setAuthError(null);
      setIsLoading(true);
      
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email,
          password: password,
        });

        if (error) {
          handleAuthError(error);
          return null;
        }

        if (!data.user) {
          setAuthError("No se pudo crear el usuario.");
          return null;
        }
        
        return data.user;
      } catch (error: any) {
        handleAuthError(error);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [supabase, handleAuthError]
  );

  const loginWithGoogle = useCallback(async (): Promise<SupabaseUser | null> => {
    setAuthError("Google OAuth aún no está configurado. Por favor, usa email/contraseña.");
    return null;
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setIsLoading(false);
  }, [supabase]);

  const updateUserProfile = useCallback(async (data: Partial<Profile>) => {
    if (!user) return;
    setIsLoading(true);
    const { error } = await supabase.from('profiles').update(data).eq('id', user.id);
    if (error) {
        console.error("Error updating profile:", error);
    } else {
        const { data: updatedProfile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        setProfile(updatedProfile);
    }
    setIsLoading(false);
  }, [user, supabase]);

  const addRoleToUser = useCallback(async (role: UserRole) => {
    if (!profile) return;
    const currentRoles = Array.isArray(profile.roles) ? profile.roles : [];
    if (currentRoles.includes(role)) return;

    const updatedRoles = [...currentRoles, role];
    await updateUserProfile({ roles: updatedRoles });
  }, [profile, updateUserProfile]);
  
  const addFavoriteProduct = useCallback(async (productId: string) => {
    if (!profile) return;
    const currentFavorites = (profile as any).favorite_products || [];
    if (currentFavorites.includes(productId)) return;
    const updatedFavorites = [...currentFavorites, productId];
    await updateUserProfile({ favorite_products: updatedFavorites } as any);
  }, [profile, updateUserProfile]);
  
  const removeFavoriteProduct = useCallback(async (productId: string) => {
    if (!profile) return;
    const updatedFavorites = ((profile as any).favorite_products || []).filter((id: string) => id !== productId);
    await updateUserProfile({ favorite_products: updatedFavorites } as any);
  }, [profile, updateUserProfile]);

  const addFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!profile) return;
    const currentFavorites = (profile as any).favorite_sellers || [];
    if (currentFavorites.includes(sellerId)) return;
    const updatedFavorites = [...currentFavorites, sellerId];
    await updateUserProfile({ favorite_sellers: updatedFavorites } as any);
  }, [profile, updateUserProfile]);
  
  const removeFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!profile) return;
    const updatedFavorites = ((profile as any).favorite_sellers || []).filter((id: string) => id !== sellerId);
    await updateUserProfile({ favorite_sellers: updatedFavorites } as any);
  }, [profile, updateUserProfile]);


  const value: UserContextType = useMemo(() => {
    const firebaseStyleProfile = profile ? {
      id: profile.id,
      name: profile.display_name || '',
      email: profile.email,
      phone: profile.phone_number || '',
      avatar: profile.avatar_url || '',
      roles: profile.roles as UserRole[],
      createdAt: profile.created_at,
      sellerProfile: profile.seller_business_name ? {
        storeName: profile.seller_business_name,
        bio: profile.seller_description || '',
        address: profile.address || '',
        avatar: profile.avatar_url || '',
        reputation: { average: profile.seller_reputation || 0, count: 0 },
        mp_access_token: profile.mp_access_token || undefined
      } : undefined,
      buyerProfile: {
          savedAddresses: [],
          favoriteProducts: (profile as any).favorite_products || [],
          favoriteSellers: (profile as any).favorite_sellers || [],
      }
    } : null;

    return {
      user: user as any, 
      userProfile: firebaseStyleProfile as any,
      isLoaded,
      isLoading,
      authError,
      setAuthError,
      loginWithEmail,
      registerWithEmail,
      loginWithGoogle,
      logout,
      updateUserProfile: updateUserProfile as any,
      addRoleToUser: addRoleToUser as any,
      addFavoriteProduct,
      removeFavoriteProduct,
      addFavoriteSeller,
      removeFavoriteSeller,
      addSavedAddress: async () => console.warn("addSavedAddress not implemented for Supabase"),
      removeSavedAddress: async () => console.warn("removeSavedAddress not implemented for Supabase"),
      setDefaultAddress: async () => console.warn("setDefaultAddress not implemented for Supabase"),
    };
  }, [
      user, profile, isLoaded, isLoading, authError,
      loginWithEmail, registerWithEmail, loginWithGoogle, logout,
      updateUserProfile, addRoleToUser,
      addFavoriteProduct, removeFavoriteProduct, addFavoriteSeller, removeFavoriteSeller
  ]);

  return (
    <SupabaseAuthContext.Provider value={value}>
      {children}
    </SupabaseAuthContext.Provider>
  );
};
