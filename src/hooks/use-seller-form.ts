"use client";

import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sellerSchema, type SellerFormValues } from "@/lib/validators/seller";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { uploadAndProcessImage } from "@/lib/actions/image-actions";
import { UserProfile } from "@/types";

export const useSellerForm = (initialData: UserProfile) => {
  const { user, updateUserProfile } = useUser();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    initialData.seller_profile?.avatar || initialData.avatar || null
  );

  const form = useForm<SellerFormValues>({
    resolver: zodResolver(sellerSchema),
    defaultValues: {
      name: initialData.name || "",
      sellerType: initialData.seller_profile?.sellerType || "cocinero",
      bio: initialData.seller_profile?.bio || "",
      phone: initialData.phone || "",
      street: initialData.seller_profile?.address?.split(" ")[0] || "",
      streetNumber: initialData.seller_profile?.address?.split(" ").slice(1).join(" ") || "",
      shippingPrice: initialData.seller_profile?.shippingPrice || 0,
      avatar: initialData.seller_profile?.avatar || initialData.avatar,
    },
  });

  // Función auxiliar mejorada para manejar la respuesta del Server Action
  const uploadImage = useCallback(async (file: File, pathPrefix: string): Promise<string> => {
    if (!user?.id) throw new Error("Usuario no autenticado. Recarga la página.");
    
    const formData = new FormData();
    formData.append("image", file);
    formData.append("path", `${pathPrefix}/${user.id}`);
    
    const result = await uploadAndProcessImage(formData);

    if (!result.success || !result.imageUrl) {
      // Lanzamos el error con el mensaje específico que nos devolvió el servidor
      throw new Error(result.message || "Error al subir imagen");
    }
    
    return result.imageUrl;
  }, [user]);

  const onSellerSubmit = useCallback(async (data: SellerFormValues) => {
    if (!user) {
      toast({ variant: "destructive", title: "Error", description: "No hay sesión activa." });
      return;
    }
    
    setIsUploading(true);
    
    try {
      let finalAvatarUrl = data.avatar;
      
      // Lógica clara para detectar si hay nueva imagen
      if (data.avatar instanceof File) {
        console.log("[useSellerForm] Subiendo nuevo avatar...");
        finalAvatarUrl = await uploadImage(data.avatar, "avatars");
      }
      
      const fullAddress = `${data.street || ""} ${data.streetNumber || ""}`.trim();
      
      const sellerProfileUpdate = {
        storeName: data.name,
        sellerType: data.sellerType,
        bio: data.bio,
        address: fullAddress,
        shippingPrice: data.shippingPrice,
        avatar: finalAvatarUrl as string,
        bannerUrl: initialData.seller_profile?.bannerUrl,
      };

      await updateUserProfile({
        name: data.name,
        phone: data.phone,
        avatar: finalAvatarUrl as string,
        roles: initialData.roles,
        seller_profile: sellerProfileUpdate,
      });

      toast({ title: "Perfil actualizado correctamente" });
      
    } catch (error: any) {
      console.error("[onSellerSubmit] Error:", error);
      toast({
        variant: "destructive",
        title: "Error al guardar",
        description: error.message || "Ocurrió un error inesperado."
      });
    } finally {
      setIsUploading(false);
    }
  }, [user, initialData, updateUserProfile, toast, uploadImage]);

  const handleBannerChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    setIsUploading(true);
    
    try {
      const imageUrl = await uploadImage(file, "banners");

      await updateUserProfile({
        seller_profile: {
          ...(initialData.seller_profile || {}),
          bannerUrl: imageUrl
        } as any
      });

      toast({ title: "Banner actualizado" });
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Error al subir banner", 
        description: error.message 
      });
    } finally {
      setIsUploading(false);
    }
  }, [user, initialData.seller_profile, updateUserProfile, toast, uploadImage]);

  return {
    form,
    isUploading,
    avatarPreview,
    setAvatarPreview,
    onSellerSubmit,
    handleBannerChange,
    user
  };
};