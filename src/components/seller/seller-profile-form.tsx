"use client";

import React, { useRef } from "react";
import { Controller } from "react-hook-form";
import { useSellerForm } from "@/hooks/use-seller-form";
import type { UserProfile } from "@/types";
import Image from "next/image";

// UI Components & Icons
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { 
    Loader2, 
    User as UserIcon, 
    Pencil, 
    Upload, 
    Store,
    BookText,
    Mail, 
    MapPin, 
    Edit, 
    Trash2, 
    Instagram,
    Facebook,
    Twitter,
    Storefront,
    Person,
    ImagePlus
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SellerProfileFormProps {
  initialData: UserProfile;
}

const socialLinksConfig = [
  { id: 'instagram', label: 'Instagram', icon: <Instagram className="w-6 h-6 text-white/50"/>, placeholder: 'https://instagram.com/usuario' },
  { id: 'facebook', label: 'Facebook', icon: <Facebook className="w-6 h-6 text-white/50"/>, placeholder: 'https://facebook.com/pagina' },
  { id: 'twitter', label: 'Twitter / X', icon: <Twitter className="w-6 h-6 text-white/50"/>, placeholder: 'https://twitter.com/usuario' },
] as const;


export function SellerProfileForm({ initialData }: SellerProfileFormProps) {
  const { 
    form, 
    isUploading, 
    avatarPreview, 
    setAvatarPreview, 
    onSellerSubmit, 
    handleBannerChange,
    user 
  } = useSellerForm(initialData);

  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = form;
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center p-8 gap-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="text-muted-foreground">Cargando sesión de usuario...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSellerSubmit)} className="flex flex-col gap-8 pb-32">
      {/* Sección de Avatar */}
      <section className="flex flex-col gap-4 items-center">
        <div className="relative">
          <Controller
            name="avatar"
            control={control}
            render={({ field }) => (
              <>
                <div 
                  className="bg-white/10 flex items-center justify-center bg-center bg-no-repeat aspect-square bg-cover rounded-full h-32 w-32 ring-2 ring-primary/50" 
                  style={{backgroundImage: avatarPreview ? `url(${avatarPreview})` : undefined}}
                  data-alt="Vendor profile picture placeholder"
                  onClick={() => avatarInputRef.current?.click()}
                >
                  {!avatarPreview && <Storefront className="text-6xl text-white/50" />}
                </div>
                <label 
                  className="absolute bottom-0 right-0 bg-primary text-white rounded-full h-10 w-10 flex items-center justify-center border-4 border-background-dark cursor-pointer hover:bg-primary/90 transition-colors" 
                  htmlFor="profile-upload"
                >
                  <Edit className="text-xl" />
                  <input 
                    type="file"
                    className="hidden"
                    id="profile-upload"
                    ref={avatarInputRef}
                    accept="image/png, image/jpeg, image/webp"
                    onChange={(e) => {
                       const file = e.target.files?.[0];
                       if (file) {
                          setAvatarPreview(URL.createObjectURL(file));
                          field.onChange(file);
                       }
                    }}
                  />
                </label>
              </>
            )}
          />
        </div>
        <label className="text-primary font-bold cursor-pointer hover:underline" htmlFor="profile-upload">
          Cambiar imagen
        </label>
      </section>

      {/* Sección Descripción */}
      <section className="flex flex-col gap-2">
        <Label htmlFor="store-description" className="text-sm font-medium text-white/70 px-4">Descripción / Historia de la tienda</Label>
        <Textarea 
            id="store-description" 
            {...register("bio")}
            placeholder="Cuenta la historia de tu negocio, qué te hace especial..." 
            rows={5}
            className="w-full resize-none rounded-xl text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-white/20 bg-white/5 focus:border-primary/50 placeholder:text-white/40 p-4 text-base font-normal leading-normal"
        />
        {errors.bio && <p className="text-destructive text-xs px-4">{errors.bio.message}</p>}
      </section>

      {/* Sección Galería */}
      <section className="flex flex-col gap-4 bg-white/5 p-4 rounded-xl">
        <h2 className="text-lg font-bold text-white">Galería de la Tienda</h2>
        <div className="grid grid-cols-3 gap-3">
          {/* Aquí irían las imágenes de la galería */}
          <label className="flex flex-col items-center justify-center aspect-square border-2 border-dashed border-white/30 rounded-lg cursor-pointer hover:bg-white/10 hover:border-white/50 transition-colors" htmlFor="gallery-upload">
            <Upload className="text-3xl text-white/50" />
            <span className="text-sm text-white/60 mt-1 text-center">Añadir imagen</span>
            <input className="hidden" id="gallery-upload" multiple name="gallery-upload" type="file" />
          </label>
        </div>
      </section>

      {/* Sección Redes Sociales */}
      <section className="flex flex-col gap-4 bg-white/5 p-4 rounded-xl">
        <h2 className="text-lg font-bold text-white">Redes Sociales</h2>
        {socialLinksConfig.map(social => (
            <div key={social.id} className="relative flex flex-col min-w-40 flex-1">
                <Label className="text-sm font-medium text-white/70 absolute left-12 top-2" htmlFor={`${social.id}-link`}>{social.label}</Label>
                <div className="flex items-center gap-3">
                    {social.icon}
                    <Input 
                        id={`${social.id}-link`}
                        {...register(`socialLinks.${social.id}`)}
                        placeholder={social.placeholder} 
                        type="url"
                        className="flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-white/20 bg-transparent focus:border-primary/50 h-16 placeholder:text-white/40 pt-7 p-3 text-base font-normal leading-normal"
                    />
                </div>
            </div>
        ))}
      </section>

      {/* Secciones de Información */}
      <div className="grid md:grid-cols-2 gap-8">
        <section className="flex flex-col gap-4 bg-white/5 p-4 rounded-xl">
          <h2 className="text-lg font-bold text-white">Información Personal</h2>
          <div className="relative flex flex-col">
            <Label className="text-sm font-medium text-white/70 absolute left-12 top-2" htmlFor="vendor-name">Nombre del Vendedor</Label>
            <div className="flex items-center gap-3">
                <Person className="text-white/50"/>
                <Input {...register("name")} id="vendor-name" className="h-16 pt-7 p-3" />
            </div>
             {errors.name && <p className="text-destructive text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div className="relative flex flex-col">
            <Label className="text-sm font-medium text-white/70 absolute left-12 top-2" htmlFor="vendor-email">Email de Contacto</Label>
            <div className="flex items-center gap-3">
                <Mail className="text-white/50"/>
                <Input id="vendor-email" value={user.email || ''} readOnly disabled className="h-16 pt-7 p-3" />
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4 bg-white/5 p-4 rounded-xl">
          <h2 className="text-lg font-bold text-white">Detalles de la Tienda</h2>
          <div className="relative flex flex-col">
            <Label className="text-sm font-medium text-white/70 absolute left-12 top-2" htmlFor="store-name">Nombre de la Tienda</Label>
            <div className="flex items-center gap-3">
                <Store className="text-white/50"/>
                <Input {...register("storeName")} id="store-name" className="h-16 pt-7 p-3" />
            </div>
            {errors.storeName && <p className="text-destructive text-xs mt-1">{errors.storeName.message}</p>}
          </div>
          <div className="relative flex flex-col">
            <Label className="text-sm font-medium text-white/70 absolute left-12 top-2" htmlFor="store-address">Dirección</Label>
            <div className="flex items-center gap-3">
                <MapPin className="text-white/50"/>
                <Input {...register("address")} id="store-address" className="h-16 pt-7 p-3" />
            </div>
            {errors.address && <p className="text-destructive text-xs mt-1">{errors.address.message}</p>}
          </div>
        </section>
      </div>

       {/* Sección Estado de la Tienda */}
       <section className="flex flex-col gap-4 bg-white/5 p-4 rounded-xl">
            <h2 className="text-lg font-bold text-white">Estado de la Tienda</h2>
             <Controller
                name="manualStatus"
                control={control}
                render={({ field }) => (
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                        <Label htmlFor="store-status-toggle" className="font-medium text-white cursor-pointer">Tienda Abierta</Label>
                        <span className="text-sm text-white/60">Los clientes pueden hacer pedidos</span>
                    </div>
                    <Switch
                        id="store-status-toggle"
                        checked={field.value === 'open'}
                        onCheckedChange={(checked) => field.onChange(checked ? 'open' : 'closed')}
                    />
                  </div>
                )}
            />
        </section>

      {/* Footer Fijo */}
      <footer className="fixed bottom-0 left-0 right-0 z-10 p-4 bg-background-dark border-t border-white/10">
        <Button 
          type="submit" 
          className="flex w-full items-center justify-center gap-2.5 rounded-full bg-primary px-6 py-4 text-center font-bold text-white shadow-lg transition-all hover:bg-primary/90 h-auto"
          disabled={isSubmitting || isUploading}
        >
          {(isSubmitting || isUploading) && <Loader2 className="animate-spin" />}
          Guardar Cambios
        </Button>
      </footer>
    </form>
  );
}
