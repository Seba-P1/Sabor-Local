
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
  Clock 
} from 'lucide-react';

// 1. Definición de Tipos (TypeScript Strict)
interface SocialLinks {
  instagram?: string;
  facebook?: string;
  twitter?: string;
}

interface SellerProfileData {
  storeName: string;
  storeDescription: string;
  vendorName: string;
  email: string; // Readonly habitualmente
  address: string;
  openingHours: string; // Podría ser un objeto complejo, simplificado a string por UI
  isOpen: boolean;
  socials: SocialLinks;
}

// Mock inicial para visualización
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
    name: any; // Se puede mejorar con tipos genéricos de RHF
    readOnly?: boolean;
    type?: string;
  }
  
  function SocialInput({ icon, label, placeholder, register, name }: InputProps) {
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
    )
  }
  
export function SellerProfileForm() {
  // Hook Form Configuration
  const { control, handleSubmit, register, formState: { errors } } = useForm<SellerProfileData>({
    defaultValues,
    mode: "onBlur"
  });

  const onSubmit = (data: SellerProfileData) => {
    console.log("Saving Data:", data);
    // Aquí iría la llamada a tu API
  };

  return (
    <form 
      onSubmit={handleSubmit(onSubmit)} 
      className="relative flex min-h-screen w-full flex-col bg-[#f8f6f6] dark:bg-[#0A0A0A] text-[#111] dark:text-[#E0E0E0] font-sans"
    >
      {/* --- HEADER (Sticky) --- */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-black/5 dark:border-white/10 bg-white dark:bg-[#0A0A0A] p-4 pb-2 backdrop-blur-md">
        <button 
          type="button" 
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-gray-600 hover:bg-black/5 dark:text-white dark:hover:bg-white/10 transition-colors"
          aria-label="Volver atrás"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>
        <h1 className="flex-1 text-center text-xl font-bold leading-tight">Perfil del Vendedor</h1>
        <div className="w-10"></div> {/* Spacer para centrar título */}
      </header>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 px-4 py-6 flex flex-col gap-8 max-w-5xl mx-auto w-full">
        
        {/* SECCIÓN 1: FOTO DE PERFIL (Centrado) */}
        <section className="flex flex-col items-center gap-4">
          <div className="relative group">
            <div className="flex h-32 w-32 items-center justify-center rounded-full bg-gray-200 dark:bg-white/10 ring-4 ring-primary/20 dark:ring-[#ec3013]/50 overflow-hidden">
               <Store className="h-16 w-16 text-gray-400 dark:text-white/50" />
            </div>
            <label 
              htmlFor="profile-upload" 
              className="absolute bottom-0 right-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#ec3013] text-white shadow-lg transition-transform hover:scale-110 border-4 border-[#f8f6f6] dark:border-[#0A0A0A]"
            >
              <Edit2 className="h-4 w-4" />
              <input id="profile-upload" type="file" className="hidden" accept="image/*" />
            </label>
          </div>
          <button type="button" className="text-[#ec3013] font-bold hover:underline">
            Cambiar imagen
          </button>
        </section>

        {/* LAYOUT RESPONSIVE: Grid de 1 columna en móvil, 2 columnas en Tablet/PC  */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-x-12">
          
          {/* COLUMNA IZQUIERDA (O SUPERIOR EN MÓVIL) */}
          <div className="flex flex-col gap-8">
            
            {/* SECCIÓN 2: DESCRIPCIÓN */}
            <section className="flex flex-col gap-3">
              <label htmlFor="storeDescription" className="px-1 text-sm font-medium text-gray-600 dark:text-white/70">
                Descripción / Historia de la tienda
              </label>
              <textarea
                {...register("storeDescription")}
                id="storeDescription"
                rows={5}
                className="w-full resize-none rounded-xl border border-black/10 dark:border-white/20 bg-white dark:bg-white/5 p-4 text-base focus:border-[#ec3013] focus:outline-none focus:ring-2 focus:ring-[#ec3013]/50 transition-all placeholder:text-gray-400"
                placeholder="Cuenta la historia de tu negocio, qué te hace especial..."
              />
            </section>

            {/* SECCIÓN 3: GALERÍA (Grid 3 columnas) */}
            <section className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-white/5 dark:shadow-none border border-black/5 dark:border-transparent">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Galería de la Tienda</h2>
              <div className="grid grid-cols-3 gap-3">
                {/* Mocks de imágenes existentes */}
                {[1, 2, 3].map((i) => (
                  <div key={i} className="relative aspect-square group rounded-lg overflow-hidden bg-gray-100 dark:bg-black/20">
                     <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 dark:from-white/10 dark:to-white/5" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <button type="button" className="rounded-full bg-white/20 p-2 text-white hover:bg-white/40 backdrop-blur-sm">
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
                
                {/* Botón Añadir Imagen */}
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 dark:border-white/30 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors">
                  <ImagePlus className="h-8 w-8 text-gray-400 dark:text-white/50" />
                  <span className="mt-1 text-xs text-gray-500 dark:text-white/60">Añadir</span>
                  <input type="file" multiple className="hidden" accept="image/*" />
                </label>
              </div>
            </section>

             {/* SECCIÓN 4: REDES SOCIALES */}
             <section className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-white/5 dark:shadow-none border border-black/5 dark:border-transparent">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Redes Sociales</h2>
              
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

          {/* COLUMNA DERECHA (O INFERIOR EN MÓVIL) */}
          <div className="flex flex-col gap-8">
            
            {/* SECCIÓN 5: INFORMACIÓN PERSONAL */}
            <section className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-white/5 dark:shadow-none border border-black/5 dark:border-transparent">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Información Personal</h2>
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

            {/* SECCIÓN 6: DETALLES TIENDA */}
            <section className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-white/5 dark:shadow-none border border-black/5 dark:border-transparent">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Detalles de la Tienda</h2>
              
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

            {/* SECCIÓN 7: ESTADO DE LA TIENDA (Toggle) */}
            <section className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-white/5 dark:shadow-none border border-black/5 dark:border-transparent">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Estado de la Tienda</h2>
              
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-medium text-gray-900 dark:text-white">Tienda Abierta</span>
                  <span className="text-sm text-gray-500 dark:text-white/60">Los clientes pueden hacer pedidos</span>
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
                      <div className="peer h-8 w-14 rounded-full bg-gray-200 dark:bg-white/20 after:absolute after:start-[4px] after:top-1 after:h-6 after:w-6 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-[#ec3013] peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none"></div>
                    </label>
                  )}
                />
              </div>
            </section>

          </div>
        </div>

        <div className="flex-grow"></div>
      </main>

      {/* --- FOOTER (Sticky) --- */}
      <footer className="sticky bottom-0 z-20 border-t border-black/5 dark:border-white/10 bg-white dark:bg-[#0A0A0A] p-4 backdrop-blur-md">
        <button
          type="submit"
          className="w-full rounded-full bg-[#ec3013] px-6 py-4 text-center font-bold text-white shadow-lg shadow-orange-500/20 transition-all hover:bg-[#d92910] hover:shadow-orange-500/30 active:scale-[0.98] md:w-auto md:min-w-[300px] md:mx-auto md:block"
        >
          Guardar Cambios
        </button>
      </footer>
    </form>
  );
}
