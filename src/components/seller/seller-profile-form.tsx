"use client";

import React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { 
  ArrowLeft, 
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
  Storefront
} from 'lucide-react'; // [cite: 1] Importación explícita para evitar error "Element type is invalid"
import type { UserProfile } from '@/types';

// Definición de Tipos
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
}

// Valores por defecto
const defaultValues: SellerProfileData = {
  storeName: "Sabores de María",
  storeDescription: "",
  vendorName: "Maria Gonzalez",
  email: "maria.g@tienda.com",
  address: "Av. Siempre Viva 742",
  openingHours: "09:00 AM - 08:00 PM",
  isOpen: true,
  socials: { instagram: "", facebook: "", twitter: "" }
};

// Componentes auxiliares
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
  if (!icon) return null; // Protección defensiva extra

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

export function SellerProfileForm({ initialData }: { initialData: UserProfile }) {
  const { control, handleSubmit, register } = useForm<SellerProfileData>({
    defaultValues: {
      ...defaultValues,
      storeName: initialData.seller_profile?.storeName || initialData.name || '',
      storeDescription: initialData.seller_profile?.bio || '',
      vendorName: initialData.name || '',
      email: initialData.email || '',
      address: initialData.seller_profile?.address || '',
      socials: initialData.seller_profile?.socialLinks || { instagram: '', facebook: '', twitter: ''},
      isOpen: initialData.seller_profile?.manualStatus === 'open',
    },
    mode: "onBlur"
  });
  
  const [avatarPreview, setAvatarPreview] = React.useState(initialData.avatar || null);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);

  const onSubmit = (data: SellerProfileData) => {
    console.log("Saving Data:", data);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="relative flex min-h-screen w-full flex-col bg-background text-foreground font-sans"
    >
      <main className="flex-1 px-4 py-6 flex flex-col gap-8">
        
        {/* SECCIÓN 1: FOTO DE PERFIL */}
        <section className="flex flex-col gap-4 items-center">
          <div className="relative group">
            <div 
              className="bg-muted flex items-center justify-center bg-center bg-no-repeat aspect-square bg-cover rounded-full h-32 w-32 ring-2 ring-primary/50"
              onClick={() => avatarInputRef.current?.click()}
            >
               {!avatarPreview && <Storefront className="text-6xl text-muted-foreground" />}
            </div>
            <label 
              className="absolute bottom-0 right-0 bg-primary text-white rounded-full h-10 w-10 flex items-center justify-center border-4 border-background cursor-pointer hover:bg-primary/90 transition-colors" 
              htmlFor="profile-upload"
            >
              <Edit2 className="h-4 w-4" />
              <input id="profile-upload" type="file" className="hidden" accept="image/*" />
            </label>
          </div>
          <label className="text-primary font-bold cursor-pointer hover:underline" htmlFor="profile-upload">Cambiar imagen</label>
        </section>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-x-12">
          
          {/* COLUMNA IZQUIERDA */}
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
              <h2 className="text-lg font-bold text-foreground">Galería de la Tienda</h2>
              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="relative aspect-square group rounded-lg overflow-hidden bg-muted">
                     <div className="w-full h-full bg-gradient-to-br from-muted to-background" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <button type="button" className="rounded-full bg-white/20 p-2 text-white hover:bg-white/40 backdrop-blur-sm">
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
                
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border hover:bg-muted/50 transition-colors">
                  <ImagePlus className="h-8 w-8 text-muted-foreground" />
                  <span className="mt-1 text-xs text-muted-foreground">Añadir</span>
                  <input type="file" multiple className="hidden" accept="image/*" />
                </label>
              </div>
            </section>

             <section className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-sm border">
              <h2 className="text-lg font-bold text-foreground">Redes Sociales</h2>
              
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

          {/* COLUMNA DERECHA */}
          <div className="flex flex-col gap-8">
            
            <section className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-sm border">
              <h2 className="text-lg font-bold text-foreground">Información Personal</h2>
              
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
              <h2 className="text-lg font-bold text-foreground">Detalles de la Tienda</h2>
              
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
                    readOnly
                 />
              </div>
            </section>

            <section className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-sm border">
              <h2 className="text-lg font-bold text-foreground">Estado de la Tienda</h2>
              
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-medium text-foreground">Tienda Abierta</span>
                  <span className="text-sm text-muted-foreground">Los clientes pueden hacer pedidos</span>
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
            className="w-full rounded-full bg-primary px-6 py-4 text-center font-bold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
            Guardar Cambios
            </button>
        </div>
        <div className="flex-grow"></div>
      </main>
    </form>
  );
}
