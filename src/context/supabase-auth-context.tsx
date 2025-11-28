
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User as SupabaseUser, AuthError, Session } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import type { UserContextType, UserRole, UserProfile, SellerProfileData, BuyerProfileData, SavedAddress } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { nanoid } from 'nanoid'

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
      const sessionUser = session?.user ?? null;
      console.log('[onAuthStateChange] Evento:', event, 'User ID:', sessionUser?.id);
      
      if (sessionUser) {
        console.log('[Auth] 🔍 Buscando perfil para:', sessionUser.id);
        
        try {
          const { data: profileData, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', sessionUser.id)
            .single();

          if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
              console.error('[Auth] ❌ Error buscando el perfil:', error);
              setProfile(null);
          } else {
              console.log('[Auth] ✅ Perfil encontrado y cargado:', profileData);
              setProfile(profileData);
          }
        } catch(err) {
            console.error('[Auth] ❌ Excepción capturada:', err);
            setProfile(null);
        }
        
        console.log('[Auth] 🔧 Actualizando estado user:', sessionUser.id);
        setUser(sessionUser);

      } else {
        console.log('[Auth] ℹ️ No hay usuario autenticado');
        setProfile(null);
        setUser(null);
      }
      
      console.log('[Auth] ✅ Finalizando carga');
      setIsLoading(false);
      setIsLoaded(true);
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
      } finally {
        setIsLoading(false);
      }
    },
    [supabase, handleAuthError]
  );
  
  const registerWithEmail = useCallback(async (email: string, password: string, roles: UserRole[] = ['buyer']): Promise<{user: SupabaseUser | null, error: AuthError | null}> => {
      setAuthError(null);
      setIsLoading(true);
      try {
        console.log('Enviando metadata a Supabase:', { roles });
        const { data, error } = await supabase.auth.signUp({ 
            email, 
            password,
            options: {
                data: {
                    roles: roles
                }
            }
        });
        if (error) { 
          handleAuthError(error); 
          return { user: null, error };
        }
        if (!data.user) { 
          setAuthError("No se pudo crear el usuario."); 
          return { user: null, error: { name: "CustomError", message: "No se pudo crear el usuario." } as AuthError };
        }
        toast({ title: "¡Revisa tu correo!", description: "Te enviamos un enlace para verificar tu cuenta." });
        return { user: data.user, error: null };
      } catch (error: any) { 
        handleAuthError(error); 
        return { user: null, error };
      } finally { 
        setIsLoading(false); 
      }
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
        return data.user;
    } catch (error: any) {
        handleAuthError(error);
        return null;
    }
}, [supabase, handleAuthError]);


  const logout = useCallback(async () => {
    setIsLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setIsLoading(false);
  }, [supabase]);

  const refreshProfile = async () => {
    if (!user) {
      console.log('[Auth] ⚠️ No hay usuario para refrescar');
      return;
    }
    
    console.log('[Auth] 🔄 Refrescando perfil del usuario:', user.id);
    
    try {
      const { data: profileData, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (error) {
        console.error('[Auth] ❌ Error al refrescar perfil:', error);
        return;
      }
      
      if (profileData) {
        console.log('[Auth] ✅ Perfil refrescado exitosamente:', {
          id: profileData.id,
          email: profileData.email,
          roles: profileData.roles
        });
        setProfile(profileData);
      }
    } catch (err) {
      console.error('[Auth] ❌ Excepción al refrescar perfil:', err);
    }
  };

 const updateUserProfile = useCallback(async (data: Partial<UserProfile>) => {
    if (!user || !profile) {
      console.error("updateUserProfile: No hay usuario o perfil para actualizar.");
      return;
    }
    
    setIsLoading(true);
    
    const updatePayload: { [key: string]: any } = {};
    if (data.name !== undefined) updatePayload.display_name = data.name;
    if (data.phone !== undefined) updatePayload.phone_number = data.phone;
    if (data.avatar !== undefined) updatePayload.avatar_url = data.avatar;
    if (data.roles !== undefined) updatePayload.roles = data.roles;
    if (data.address !== undefined) updatePayload.address = data.address;

    if (data.seller_profile) {
        const currentSellerProfile = (profile.seller_profile as SellerProfileData) || {};
        const mergedSellerProfile = { ...currentSellerProfile, ...data.seller_profile };
        updatePayload.seller_profile = mergedSellerProfile;
    }
    
    if (data.buyer_profile) {
        const currentBuyerProfile = (profile.buyer_profile as BuyerProfileData) || {};
        updatePayload.buyer_profile = { ...currentBuyerProfile, ...data.buyer_profile };
    }

    if (Object.keys(updatePayload).length === 0) {
        console.warn("updateUserProfile: no hay datos para actualizar.");
        setIsLoading(false);
        return;
    }
    
    console.log("[updateUserProfile] Payload para actualizar:", updatePayload);
    
    try {
        const { error } = await supabase.from('users').update(updatePayload).eq('id', user.id);
        if (error) {
            console.error("Error updating profile:", error);
            toast({ variant: "destructive", title: "Error al actualizar", description: error.message });
        } else {
            const { data: updatedProfile, error: fetchError } = await supabase.from('users').select('*').eq('id', user.id).single();
            if (fetchError) {
               console.error("Error refetching profile after update:", fetchError);
            } else {
               setProfile(updatedProfile);
            }
        }
    } catch (err: any) {
        console.error("Exception in updateUserProfile:", err);
        toast({ variant: "destructive", title: "Error inesperado", description: err.message });
    } finally {
        setIsLoading(false);
    }
  }, [user, profile, supabase, toast]);

  const addRoleToUser = useCallback(async (role: UserRole) => {
    if (!profile) {
        console.error("addRoleToUser: Perfil no cargado.");
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo cargar tu perfil para añadir el rol.'});
        return;
    };
    const currentRoles = Array.isArray(profile.roles) ? profile.roles : [];
    if (currentRoles.includes(role)) {
        console.log(`[Auth] El usuario ya tiene el rol: ${role}`);
        return;
    }

    const updatedRoles = [...currentRoles, role];
    await updateUserProfile({ roles: updatedRoles });
    console.log(`[Auth] Rol '${role}' añadido al perfil local.`);
  }, [profile, updateUserProfile, toast]);
  
  const addFavoriteProduct = useCallback(async (productId: string) => {
    if (!profile) return;
    const buyerProfile = (profile.buyer_profile as BuyerProfileData) || { favoriteProducts: [], favoriteSellers: [], savedAddresses: [] };
    const currentFavorites = buyerProfile.favoriteProducts || [];
    if (currentFavorites.includes(productId)) return;
    const updatedFavorites = [...currentFavorites, productId];
    await updateUserProfile({ buyer_profile: { ...buyerProfile, favoriteProducts: updatedFavorites } });
  }, [profile, updateUserProfile]);
  
  const removeFavoriteProduct = useCallback(async (productId: string) => {
    if (!profile) return;
    const buyerProfile = (profile.buyer_profile as BuyerProfileData) || { favoriteProducts: [], favoriteSellers: [], savedAddresses: [] };
    const currentFavorites = buyerProfile.favoriteProducts || [];
    const updatedFavorites = currentFavorites.filter((id: string) => id !== productId);
    await updateUserProfile({ buyer_profile: { ...buyerProfile, favoriteProducts: updatedFavorites } });
  }, [profile, updateUserProfile]);

  const addFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!profile) return;
    const buyerProfile = (profile.buyer_profile as BuyerProfileData) || { favoriteProducts: [], favoriteSellers: [], savedAddresses: [] };
    const currentFavorites = buyerProfile.favoriteSellers || [];
    if (currentFavorites.includes(sellerId)) return;
    const updatedFavorites = [...currentFavorites, sellerId];
    await updateUserProfile({ buyer_profile: { ...buyerProfile, favoriteSellers: updatedFavorites } });
  }, [profile, updateUserProfile]);
  
  const removeFavoriteSeller = useCallback(async (sellerId: string) => {
    if (!profile) return;
    const buyerProfile = (profile.buyer_profile as BuyerProfileData) || { favoriteProducts: [], favoriteSellers: [], savedAddresses: [] };
    const currentFavorites = buyerProfile.favoriteSellers || [];
    const updatedFavorites = currentFavorites.filter((id: string) => id !== sellerId);
    await updateUserProfile({ buyer_profile: { ...buyerProfile, favoriteSellers: updatedFavorites } });
  }, [profile, updateUserProfile]);

  const addSavedAddress = useCallback(async (address: Omit<SavedAddress, 'id' | 'isDefault'> & { isDefault?: boolean }) => {
    if (!profile) return;
    
    const newAddress: SavedAddress = {
        ...address,
        id: nanoid(),
        isDefault: address.isDefault || false,
    };
    
    const buyerProfile = (profile.buyer_profile as BuyerProfileData) || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] };
    const currentAddresses = buyerProfile.savedAddresses || [];

    let updatedAddresses = [...currentAddresses, newAddress];
    
    if (newAddress.isDefault) {
        updatedAddresses = updatedAddresses.map(addr => addr.id === newAddress.id ? addr : { ...addr, isDefault: false });
    }
    
    await updateUserProfile({ buyer_profile: { ...buyerProfile, savedAddresses: updatedAddresses } });
    toast({ title: "Dirección guardada", description: "Tu nueva dirección se ha añadido correctamente." });

  }, [profile, updateUserProfile, toast]);

  const removeSavedAddress = useCallback(async (addressId: string) => {
      if (!profile) return;
      const buyerProfile = (profile.buyer_profile as BuyerProfileData) || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] };
      const updatedAddresses = (buyerProfile.savedAddresses || []).filter(addr => addr.id !== addressId);
      await updateUserProfile({ buyer_profile: { ...buyerProfile, savedAddresses: updatedAddresses } });
      toast({ title: "Dirección eliminada" });
  }, [profile, updateUserProfile, toast]);
  
  const setDefaultAddress = useCallback(async (addressId: string) => {
      if (!profile) return;
      const buyerProfile = (profile.buyer_profile as BuyerProfileData) || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] };
      const updatedAddresses = (buyerProfile.savedAddresses || []).map(addr => ({
          ...addr,
          isDefault: addr.id === addressId
      }));
      await updateUserProfile({ buyer_profile: { ...buyerProfile, savedAddresses: updatedAddresses } });
      toast({ title: "Dirección principal actualizada" });
  }, [profile, updateUserProfile, toast]);

  const value: UserContextType = useMemo(() => {
    const firebaseStyleProfile = profile ? {
      id: profile.id,
      name: profile.display_name || '',
      email: profile.email,
      phone: profile.phone_number || '',
      avatar: profile.avatar_url || '',
      roles: profile.roles as UserRole[],
      createdAt: profile.created_at,
      seller_profile: (profile.seller_profile as SellerProfileData) || undefined,
      buyer_profile: (profile.buyer_profile as BuyerProfileData) || { savedAddresses: [], favoriteProducts: [], favoriteSellers: [] },
      address: profile.address || '',
    } : null;

    return {
      user: user as any, 
      userProfile: firebaseStyleProfile as any,
      isLoaded,
      isLoading,
      authError,
      setAuthError,
      loginWithEmail: loginWithEmail as any,
      registerWithEmail: registerWithEmail as any,
      loginWithGoogle,
      logout,
      updateUserProfile: updateUserProfile as any,
      addRoleToUser: addRoleToUser as any,
      addSavedAddress,
      removeSavedAddress,
      setDefaultAddress,
      addFavoriteProduct,
      removeFavoriteProduct,
      addFavoriteSeller,
      removeFavoriteSeller,
      refreshProfile,
    };
  }, [
      user, profile, isLoaded, isLoading, authError,
      loginWithEmail, registerWithEmail, loginWithGoogle, logout,
      updateUserProfile, addRoleToUser,
      addSavedAddress, removeSavedAddress, setDefaultAddress,
      addFavoriteProduct, removeFavoriteProduct, addFavoriteSeller, removeFavoriteSeller,
      refreshProfile
  ]);

  return (
    <SupabaseAuthContext.Provider value={value}>
      {children}
    </SupabaseAuthContext.Provider>
  );
};
