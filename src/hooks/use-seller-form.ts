"use client";

import { useState, useCallback, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sellerSchema, type SellerFormValues } from "@/lib/validators/seller";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { uploadAndProcessImage } from "@/lib/actions/image-actions";
import type { UserProfile, SellerProfileData } from "@/types";

export const useSellerForm = (initialData: UserProfile) => {
  const { user, userProfile, updateUserProfile } = useUser();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    initialData.seller_profile?.avatar || initialData.avatar || null
  );

  const form = useForm<SellerFormValues>({
    resolver: zodResolver(sellerSchema),
    defaultValues: {
      name: initialData.name || "",
      bio: initialData.seller_profile?.bio || "",
      phone: initialData.phone || "",
      // Nuevos campos del formulario
      storeName: initialData.seller_profile?.storeName || initialData.name || "",
      address: initialData.seller_profile?.address || "",
      socialLinks: initialData.seller_profile?.socialLinks || { instagram: '', facebook: '', twitter: ''},
      manualStatus: initialData.seller_profile?.manualStatus || 'closed',
      avatar: initialData.seller_profile?.avatar || initialData.avatar,
    },
  });
  
  useEffect(() => {
    if (initialData) {
        form.reset({
            name: initialData.name || "",
            bio: initialData.seller_profile?.bio || "",
            phone: initialData.phone || "",
            storeName: initialData.seller_profile?.storeName || initialData.name || "",
            address: initialData.seller_profile?.address || "",
            socialLinks: initialData.seller_profile?.socialLinks || { instagram: '', facebook: '', twitter: ''},
            manualStatus: initialData.seller_profile?.manualStatus || 'closed',
            avatar: initialData.seller_profile?.avatar || initialData.avatar,
        })
        setAvatarPreview(initialData.seller_profile?.avatar || initialData.avatar || null)
    }
  }, [initialData, form]);

  const onSellerSubmit = useCallback(async (data: SellerFormValues) => {
    if (!user) {
        toast({ variant: "destructive", title: "Error", description: "No hay sesión activa." });
        return;
    }

    setIsUploading(true);
    try {
      let finalAvatarUrl = data.avatar;

      if (data.avatar instanceof File) {
        const formData = new FormData();
        formData.append("image", data.avatar);
        formData.append("path", `avatars/${user.id}`);
        
        const result = await uploadAndProcessImage(formData);
        if (!result.success) throw new Error(result.message);
        finalAvatarUrl = result.imageUrl;
      }

      const sellerProfileUpdate: Partial<SellerProfileData> = {
        storeName: data.storeName,
        bio: data.bio,
        address: data.address,
        avatar: finalAvatarUrl as string,
        socialLinks: data.socialLinks,
        manualStatus: data.manualStatus,
        gallery: userProfile?.seller_profile?.gallery || [],
      };

      await updateUserProfile({
        name: data.name,
        phone: data.phone,
        avatar: finalAvatarUrl as string,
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
  }, [user, userProfile, updateUserProfile, toast]);

  const handleBannerChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // Esta lógica podría adaptarse para la galería en el futuro
  };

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
