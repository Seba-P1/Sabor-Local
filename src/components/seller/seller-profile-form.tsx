"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { 
  Store, 
  Edit2, 
  Trash2, 
  ImagePlus, 
  Instagram, 
  Facebook, 
  Twitter, 
  User, 
  Mail, 
  MapPin, 
  Clock,
  Camera,
  Loader2,
  Save
} from 'lucide-react';

import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { uploadAndProcessImage } from '@/lib/actions/image-actions';

// Definición de Tipos (Mantenidos para la estructura del formulario)
interface SocialLinks {
  instagram?: string;
  facebook?: string;
  twitter?: string;
}

interface SellerProfileData {
  storeName: string;
  storeDescription: string;
  vendorName: string;
  email: string;
  address: string;
  openingHours: string;
  isOpen: boolean;
  socials: SocialLinks;
  avatar_url?: string;
  banner_url?: string;
}

// Componentes auxiliares (Inputs)
interface InputProps {
  icon: React.ReactNode;
  label: string;
  placeholder?: string;
  register: any;
  name: string;
  readOnly?: boolean;
  type?: string;
}

function SocialInput({ icon, label, placeholder, register, name }: InputProps) {
  if (!icon) return null; 
  return (
    <div className="relative flex flex-col pt-1">
      <label htmlFor={name} className="absolute left-12 top-3 z-10 text-xs font-medium text-gray-500 dark:text-white/70">
        {label}
      </label>
      <div className="relative flex items-center">
        <div className="absolute left-3 text-gray-400 dark:text-white/50 pointer-events-none">
          {icon}
        </div>
        <input
          {...register(name)}
          id={name}
          type="url"
          placeholder={placeholder}
          className="h-16 w-full rounded-lg border border-black/10 dark:border-white/20 bg-transparent pl-12 pt-5 pr-4 text-base text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-[#ec3013] focus:outline-none focus:ring-2 focus:ring-[#ec3013]/50 transition-all"
        />
      </div>
    </div>
  );
}

function StandardInput({ icon, label, register, name, readOnly, type = "text" }: InputProps) {
  return (
    <div className="relative flex flex-col pt-1">
      <label htmlFor={name} className="absolute left-12 top-3 z-10 text-xs font-medium text-gray-500 dark:text-white/70">
        {label}
      </label>
      <div className="relative flex items-center">
        <div className="absolute left-3 text-gray-400 dark:text-white/50 pointer-events-none">
          {icon}
        </div>
        <input
          {...register(name)}
          id={name}
          type={type}
          readOnly={readOnly}
          className={`h-16 w-full rounded-lg border border-black/10 dark:border-white/20 bg-transparent pl-12 pt-5 pr-4 text-base text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-[#ec3013] focus:outline-none focus:ring-2 focus:ring-[#ec3013]/50 transition-all ${readOnly ? 'cursor-not-allowed opacity-80' : ''}`}
        />
      </div>
    </div>
  );
}

export function SellerProfileForm() {
  const { user, userProfile, updateUserProfile } = useUser();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const { control, handleSubmit, register, setValue, watch, reset } = useForm<SellerProfileData>({
    mode: "onBlur",
    defaultValues: {
        isOpen: true,
        socials: { instagram: "", facebook: "", twitter: "" }
    }
  });

  const avatarUrl = watch('avatar_url');
  const bannerUrl = watch('banner_url');

  useEffect(() => {
    if (userProfile) {
      const profile = userProfile.seller_profile || {};
      reset({
        storeName: profile.storeName || "",
        storeDescription: profile.bio || "",
        vendorName: userProfile.name || "",
        email: userProfile.email || "",
        address: profile.address || "",
        openingHours: profile.openingHours || "09:00 AM - 08:00 PM",
        isOpen: profile.isOpen ?? true,
        socials: profile.socials || { instagram: "", facebook: "", twitter: "" },
        avatar_url: profile.avatar || userProfile.avatar,
        banner_url: profile.bannerUrl
      });
    }
  }, [userProfile, reset]);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, field: 'avatar_url' | 'banner_url') => {
    if (!event.target.files || event.target.files.length === 0 || !user) return;
      
    setIsUploading(true);
    try {
      const file = event.target.files[0];
      const formData = new FormData();
      formData.append('image', file);
      formData.append('path', field === 'avatar_url' ? 'avatars' : 'banners');

      const result = await uploadAndProcessImage(formData);

      if (!result.success || !result.imageUrl) {
        throw new Error(result.message || "Error al subir la imagen");
      }
      
      setValue(field, result.imageUrl);
      
      // Actualizar la DB inmediatamente
      const profileField = field === 'avatar_url' ? 'avatar' : 'bannerUrl';
      await updateUserProfile({
          seller_profile: { [profileField]: result.imageUrl }
      });

      toast({
        title: "Imagen actualizada",
        description: `Tu ${field === 'avatar_url' ? 'foto de perfil' : 'banner'} ha sido cambiado.`,
      });

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error al subir imagen",
        description: error.message
      });
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit = async (data: SellerProfileData) => {
    if (!user) return;
    setIsLoading(true);

    try {
        const updates = {
            name: data.vendorName,
            seller_profile: {
                storeName: data.storeName,
                bio: data.storeDescription,
                address: data.address,
                openingHours: data.openingHours,
                isOpen: data.isOpen,
                socials: data.socials,
                avatar: data.avatar_url,
                bannerUrl: data.banner_url
            }
        };

        await updateUserProfile(updates);

        toast({
            title: "¡Perfil Actualizado!",
            description: "Los cambios son visibles en toda la app.",
            className: "bg-green-500 text-white border-none"
        });

    } catch (error: any) {
        toast({
            variant: "destructive",
            title: "Error al guardar",
            description: error.message
        });
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="relative flex min-h-screen w-full flex-col bg-background text-foreground"
    >
      <main className="flex-1 px-4 py-6 flex flex-col gap-8">
        
        <section className="relative w-full h-40 md:h-52 rounded-xl overflow-hidden group bg-muted border border-dashed border-border/50">
            {bannerUrl ? (
                <img 
                    src={bannerUrl} 
                    alt="Banner Tienda" 
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                />
            ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                    <ImagePlus className="h-10 w-10 mb-2 opacity-50" />
                    <span className="text-sm font-medium">Subir Banner de Tienda</span>
                    <span className="text-xs opacity-70">(Visible en perfil público)</span>
                </div>
            )}
            
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <label htmlFor="banner-upload" className="cursor-pointer bg-white/20 backdrop-blur-md text-white px-4 py-2 rounded-full flex items-center gap-2 hover:bg-white/30 transition-all">
                    <Camera className="h-5 w-5" />
                    <span>{bannerUrl ? "Cambiar Banner" : "Subir Banner"}</span>
                    <input 
                        id="banner-upload" 
                        type="file" 
                        className="hidden" 
                        accept="image/*" 
                        onChange={(e) => handleImageUpload(e, 'banner_url')}
                        disabled={isUploading}
                    />
                </label>
            </div>
            {isUploading && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-white"/></div>}
        </section>


        <section className="flex flex-col gap-4 items-center -mt-16 relative z-10">
          <div className="relative group">
            <div 
              className="bg-card flex items-center justify-center overflow-hidden aspect-square rounded-full h-32 w-32 ring-4 ring-background shadow-lg"
            >
               {avatarUrl ? (
                   <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
               ) : (
                   <Store className="h-16 w-16 text-muted-foreground" />
               )}
            </div>
            <label 
              htmlFor="profile-upload" 
              className="absolute bottom-0 right-0 bg-primary text-white rounded-full h-10 w-10 flex items-center justify-center border-4 border-background cursor-pointer hover:bg-primary/90 transition-colors shadow-sm"
            >
              <Edit2 className="h-4 w-4" />
              <input 
                id="profile-upload" 
                type="file" 
                className="hidden" 
                accept="image/*" 
                onChange={(e) => handleImageUpload(e, 'avatar_url')}
                disabled={isUploading}
              />
            </label>
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold">{watch('storeName') || "Tu Tienda"}</h2>
            <p className="text-sm text-muted-foreground">Configura tu apariencia pública</p>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-x-12">
          
          <div className="flex flex-col gap-8">
            
            <section className="flex flex-col gap-3">
              <label htmlFor="storeDescription" className="px-1 text-sm font-medium text-muted-foreground">
                Descripción / Historia de la tienda
              </label>
              <textarea
                {...register("storeDescription")}
                id="storeDescription"
                rows={5}
                className="w-full resize-none rounded-xl border border-input bg-card p-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-muted-foreground"
                placeholder="Cuenta la historia de tu negocio, qué te hace especial..."
              />
            </section>

             <section className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-sm border">
              <h2 className="text-lg font-bold">Redes Sociales</h2>
              
              <div className="space-y-4">
                <SocialInput 
                  icon={<Instagram className="h-5 w-5" />} 
                  label="Instagram" 
                  placeholder="https://instagram.com/usuario"
                  register={register}
                  name="socials.instagram"
                />
                <SocialInput 
                  icon={<Facebook className="h-5 w-5" />} 
                  label="Facebook" 
                  placeholder="https://facebook.com/pagina"
                  register={register}
                  name="socials.facebook"
                />
                <SocialInput 
                  icon={<Twitter className="h-5 w-5" />} 
                  label="Twitter / X" 
                  placeholder="https://twitter.com/usuario"
                  register={register}
                  name="socials.twitter"
                />
              </div>
            </section>
          </div>

          <div className="flex flex-col gap-8">
            
            <section className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-sm border">
              <h2 className="text-lg font-bold">Información Personal</h2>
              
              <div className="space-y-4">
                 <StandardInput 
                    icon={<User className="h-5 w-5" />} 
                    label="Nombre del Vendedor" 
                    register={register}
                    name="vendorName"
                 />
                 <StandardInput 
                    icon={<Mail className="h-5 w-5" />} 
                    label="Email de Contacto" 
                    register={register}
                    name="email"
                    readOnly
                 />
              </div>
            </section>

            <section className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-sm border">
              <h2 className="text-lg font-bold">Detalles de la Tienda</h2>
              
              <div className="space-y-4">
                <StandardInput 
                    icon={<Store className="h-5 w-5" />} 
                    label="Nombre de la Tienda" 
                    register={register}
                    name="storeName"
                 />
                 <StandardInput 
                    icon={<MapPin className="h-5 w-5" />} 
                    label="Dirección" 
                    register={register}
                    name="address"
                 />
                 <StandardInput 
                    icon={<Clock className="h-5 w-5" />} 
                    label="Horarios de Apertura" 
                    register={register}
                    name="openingHours"
                 />
              </div>
            </section>

            <section className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-sm border">
              <h2 className="text-lg font-bold">Estado de la Tienda</h2>
              
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-medium">
                      {watch('isOpen') ? "Tienda Abierta" : "Tienda Cerrada"}
                  </span>
                  <span className="text-sm text-muted-foreground">
                      {watch('isOpen') ? "Los clientes pueden hacer pedidos" : "No se reciben pedidos actualmente"}
                  </span>
                </div>
                
                <Controller
                  name="isOpen"
                  control={control}
                  render={({ field: { onChange, value } }) => (
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input 
                        type="checkbox" 
                        className="peer sr-only" 
                        checked={value} 
                        onChange={onChange} 
                      />
                      <div className="peer h-8 w-14 rounded-full bg-input after:absolute after:start-[4px] after:top-1 after:h-6 after:w-6 after:rounded-full after:border after:border-border after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none"></div>
                    </label>
                  )}
                />
              </div>
            </section>
          </div>
        </div>
        
        <div className="mt-8 md:w-auto md:min-w-[300px] md:mx-auto">
            <button
            type="submit"
            disabled={isLoading || isUploading}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-center font-bold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
            >
            {isLoading ? <Loader2 className="animate-spin" /> : <Save className="h-5 w-5" />}
            {isLoading ? "Guardando..." : "Guardar Cambios"}
            </button>
        </div>
        <div className="flex-grow"></div>
      </main>
    </form>
  );
}
