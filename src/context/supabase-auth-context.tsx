

"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User as SupabaseUser, AuthError, Session } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import type { UserContextType, UserRole, UserProfile, SellerProfileData, BuyerProfileData } from "@/types";
import { useToast } from "@/hooks/use-toast";

type DbProfile = Database['public']['Tables']['users']['Row'];

export const SupabaseAuthContext = createContext<UserContextType | undefined>(undefined);

export const SupabaseAuthProvider = ({ children }: { children: ReactNode }) => {
  const supabase = useMemo(createClient, []);
  const { toast } = useToast();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<DbProfile | null>(null);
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
       case "Database error saving new user":
         setAuthError("Error de base de datos al crear el usuario. Revisa las restricciones de la tabla.");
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
      console.log('[onAuthStateChange] Evento:', event, 'User ID:', sessionUser?.id);
      setUser(sessionUser);

      if (sessionUser) {
        if (session) {
          await supabase.auth.setSession(session);
        }

        try {
            const { data: profileData, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', sessionUser.id)
            .single();

            if (error && error.code !== 'PGRST116') { // PGRST116: no rows found
                console.error("Error fetching profile:", error);
                throw error;
            }

            if (profileData) {
                setProfile(profileData);
            } else {
                // User exists in auth but not in users table, let's create it.
                const { data: newProfile, error: upsertError } = await supabase
                    .from('users')
                    .upsert({
                        id: sessionUser.id,
                        email: sessionUser.email!,
                        display_name: sessionUser.user_metadata?.full_name || sessionUser.email?.split('@')[0],
                        avatar_url: sessionUser.user_metadata?.avatar_url,
                        roles: ['buyer'],
                        // Proporcionar valores predeterminados para columnas NOT NULL
                        seller_is_active: false,
                        delivery_is_active: false,
                        seller_reputation: 0,
                        buyer_reputation: 0,
                        delivery_reputation: 0,
                        sellerProfile: {},
                        buyerProfile: {},
                        phone_number: '',
                        address: ''
                    }, { onConflict: 'id' })
                    .select()
                    .single();

                if (upsertError) {
                    console.error("Error creating/upserting profile:", upsertError);
                    throw upsertError;
                }
                setProfile(newProfile);
            }
        } catch (error) {
            console.error("Error during profile fetching or creation:", error);
            setProfile(null);
        } finally {
            setIsLoading(false);
            setIsLoaded(true);
        }
      } else {
        setProfile(null);
        setIsLoading(false);
        setIsLoaded(true);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase]);
  
  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<SupabaseUser | null> => {
      setAuthError(null);
      setIsLoading(true);
      
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password: password,
        });
        
        console.log('[loginWithEmail] Respuesta de Supabase:', { data, error });

        if (error) {
          handleAuthError(error);
          return null;
        }

        if (!data.user) {
          setAuthError("No se pudo autenticar el usuario.");
          return null;
        }
        return data.user;
      } catch (error: any) {
        handleAuthError(error);
        return null;
      }
    },
    [supabase, handleAuthError]
  );
  
  const registerWithEmail = useCallback(async (email: string, password: string): Promise<SupabaseUser | null> => {
      setAuthError(null);
      setIsLoading(true);
      try {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) { handleAuthError(error); return null; }
        if (!data.user) { setAuthError("No se pudo crear el usuario."); return null; }
        toast({ title: "¡Revisa tu correo!", description: "Te enviamos un enlace para verificar tu cuenta." });
        return data.user;
      } catch (error: any) { handleAuthError(error); return null;
      } finally { setIsLoading(false); }
    }, [supabase, handleAuthError, toast]
  );

  const loginWithGoogle = useCallback(async (): Promise<SupabaseUser | null> => {
    setAuthError(null);
    setIsLoading(true);
    try {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/api/auth/callback`,
            },
        });
        if (error) { handleAuthError(error); return null; }
        // The user will be redirected, so we don't expect a user object here.
        return data.user;
    } catch (error: any) {
        handleAuthError(error);
        return null;
    } finally {
        setIsLoading(false);
    }
}, [supabase, handleAuthError]);


  const logout = useCallback(async () => {
    setIsLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setIsLoading(false);
  }, [supabase]);

 const updateUserProfile = useCallback(async (data: Partial<UserProfile>) => {
    if (!user || !profile) {
      console.error("updateUserProfile: No hay usuario o perfil para actualizar.");
      return;
    }
    
    setIsLoading(true);
    
    const updatePayload: { [key: string]: any } = {};

    // Mapeo de campos de nivel raíz
    if (data.name !== undefined) updatePayload.display_name = data.name;
    if (data.phone !== undefined) updatePayload.phone_number = data.phone;
    if (data.avatar !== undefined) updatePayload.avatar_url = data.avatar;
    if (data.roles !== undefined) updatePayload.roles = data.roles;
    if (data.address !== undefined) updatePayload.address = data.address;
    
    // Fusión inteligente de objetos JSONB
    if (data.sellerProfile) {
        const currentSellerProfile = (profile.sellerProfile as SellerProfileData) || {};
        updatePayload.sellerProfile = { ...currentSellerProfile, ...data.sellerProfile };
    }
     if (data.buyerProfile) {
        const currentBuyerProfile = (profile.buyerProfile as BuyerProfileData) || {};
        updatePayload.buyerProfile = { ...currentBuyerProfile, ...data.buyerProfile };
    }

    try {
        const { error } = await supabase.from('users').update(updatePayload).eq('id', user.id);
        if (error) {
            console.error("Error updating profile:", error);
            toast({ variant: "destructive", title: "Error al actualizar", description: error.message });
        } else {
            const { data: updatedProfile } = await supabase.from('users').select('*').eq('id', user.id).single();
            setProfile(updatedProfile);
        }
    } catch (err: any) {
        console.error("Exception in updateUserProfile:", err);
        toast({ variant: "destructive", title: "Error inesperado", description: err.message });
    } finally {
        setIsLoading(false);
    }
  }, [user, profile, supabase, toast]);

  const addRoleToUser = useCallback(async (role: UserRole) => {
    if (!profile) return;
    const currentRoles = Array.isArray(profile.roles) ? profile.roles : [];
    if (currentRoles.includes(role)) return;

    const updatedRoles = [...currentRoles, role];
    await updateUserProfile({ roles: updatedRoles });
  }, [profile, updateUserProfile]);
  
  const addFavoriteProduct = useCallback(async (productId: string) => {
    if (!profile) return;
    const buyerProfile = (profile.buyerProfile as BuyerProfileData) || { favoriteProducts: [], favoriteSellers: [], savedAddresses: [] };
    const currentFavorites = buyerProfile.favoriteProducts || [];
    if (currentFavorites.includes(productId)) return;
    const updatedFavorites = [...currentFavorites, productId];
    await updateUserProfile({ buyerProfile: { ...buyerProfile, favoriteProducts: updatedFavorites } });
  }, [profile, updateUserProfile]);
  
  const removeFavoriteProduct = useCallback(async (productId: string) => {
    if (!profile) return;
    const buyerProfile = (profile.buyerProfile as BuyerProfileData) || { favoriteProducts: [], favoriteSellers: [], savedAddresses: [] };
    const currentFavorites = buyerProfile.favoriteProducts || [];
    const updatedFavorites = currentFavorites.filter((id: string) => id !== productId);
    await updateUserProfile({ buyerProfile: { ...buyerProfile, favoriteProducts: updatedFavorites } });
  }, [profile, updateUserProfile]);

  const addFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!profile) return;
    const buyerProfile = (profile.buyerProfile as BuyerProfileData) || { favoriteProducts: [], favoriteSellers: [], savedAddresses: [] };
    const currentFavorites = buyerProfile.favoriteSellers || [];
    if (currentFavorites.includes(sellerId)) return;
    const updatedFavorites = [...currentFavorites, sellerId];
    await updateUserProfile({ buyerProfile: { ...buyerProfile, favoriteSellers: updatedFavorites } });
  }, [profile, updateUserProfile]);
  
  const removeFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!profile) return;
    const buyerProfile = (profile.buyerProfile as BuyerProfileData) || { favoriteProducts: [], favoriteSellers: [], savedAddresses: [] };
    const currentFavorites = buyerProfile.favoriteSellers || [];
    const updatedFavorites = currentFavorites.filter((id: string) => id !== sellerId);
    await updateUserProfile({ buyerProfile: { ...buyerProfile, favoriteSellers: updatedFavorites } });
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
      sellerProfile: (profile.sellerProfile as SellerProfileData) || undefined,
      buyerProfile: (profile.buyerProfile as BuyerProfileData) || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] },
      address: profile.address || '',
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
      addSavedAddress: async () => console.warn("addSavedAddress not implemented"),
      removeSavedAddress: async () => console.warn("removeSavedAddress not implemented"),
      setDefaultAddress: async () => console.warn("setDefaultAddress not implemented"),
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
