
"use client";

import React, { useState, useCallback, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sellerSchema, type SellerFormValues } from "@/lib/validators/seller";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { uploadAndProcessImage } from "@/lib/actions/image-actions";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types";
import Image from "next/image";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

// Icons
import { Loader2, User as UserIcon, Pencil, Upload, Trash2, ImageIcon, Star } from "lucide-react";

// ========================================
// CONSTANTS & TYPES
// ========================================

const SELLER_TYPES = [
  { value: 'cocinero', label: 'Cocinero Particular' },
  { value: 'cocinera', label: 'Cocinera Particular' },
  { value: 'restaurante', label: 'Restaurante' },
  { value: 'bar', label: 'Bar' },
  { value: 'local', label: 'Local de Comida' }
];

interface SellerProfileFormProps {
  initialData: UserProfile;
}

// ========================================
// PROFILE FORM COMPONENT
// ========================================

export function SellerProfileForm({ initialData }: SellerProfileFormProps) {
  const { user, updateUserProfile } = useUser();
  const { toast } = useToast();
  
  const [isUploading, setIsUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(initialData.seller_profile?.avatar || initialData.avatar || null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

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

  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = form;

  const onSellerSubmit = useCallback(async (data: SellerFormValues) => {
    if (!user) return;
    setIsUploading(true);

    try {
        let finalAvatarUrl = data.avatar;
        if (data.avatar instanceof File) {
            console.log('[onSellerSubmit] Subiendo avatar...');
            const formData = new FormData();
            formData.append('image', data.avatar);
            formData.append('userId', user.id);
            formData.append('path', `avatars/${user.id}`);
            
            const result = await uploadAndProcessImage(formData);
            if (!result.success || !result.imageUrl) throw new Error(result.message || 'Error al subir avatar');
            finalAvatarUrl = result.imageUrl;
            console.log('[onSellerSubmit] Avatar subido:', finalAvatarUrl);
        }

        const fullAddress = `${data.street || ''} ${data.streetNumber || ''}`.trim();
        
        await updateUserProfile({
            name: data.name,
            phone: data.phone,
            avatar: finalAvatarUrl as string,
            seller_profile: {
                ...(initialData.seller_profile || {}),
                storeName: data.name,
                sellerType: data.sellerType,
                bio: data.bio,
                address: fullAddress,
                shippingPrice: data.shippingPrice,
                avatar: finalAvatarUrl as string,
            },
            // Este campo es crucial para que el vendedor aparezca en el feed público
            seller_is_active: true,
        });
        toast({ title: "Perfil actualizado" });
    } catch (error: any) {
        toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
        setIsUploading(false);
    }
  }, [user, initialData, updateUserProfile, toast]);

  const handleBannerChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) return;
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('userId', user.id);
      formData.append('path', `banners/${user.id}`);
      
      const result = await uploadAndProcessImage(formData);
      if (!result.success || !result.imageUrl) throw new Error(result.message);

      await updateUserProfile({ seller_profile: { bannerUrl: result.imageUrl } });
      toast({ title: "Banner actualizado" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  }, [user, updateUserProfile, toast]);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSellerSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Información Pública</CardTitle>
            <CardDescription>Así te verán tus clientes en la app.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Avatar */}
            <div className="flex items-center gap-6">
                <div className="relative group cursor-pointer" onClick={() => avatarInputRef.current?.click()}>
                    <Avatar className="h-24 w-24 border-2"><AvatarImage src={avatarPreview || undefined} /><AvatarFallback><UserIcon /></AvatarFallback></Avatar>
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100"><Pencil className="w-6 h-6 text-white" /></div>
                </div>
                <div>
                    <h4 className="font-medium text-sm mb-1">Foto de Perfil</h4>
                    <p className="text-xs text-muted-foreground mb-3">Recomendado: 500x500px.</p>
                     <Controller
                        name="avatar"
                        control={control}
                        render={({ field }) => (
                           <Input
                              type="file"
                              className="hidden"
                              ref={avatarInputRef}
                              accept="image/*"
                              onChange={(e) => {
                                 const file = e.target.files?.[0];
                                 if (file) {
                                    setAvatarPreview(URL.createObjectURL(file));
                                    field.onChange(file); // Pasar el objeto File directamente
                                 }
                              }}
                           />
                        )}
                     />
                    <Button type="button" variant="outline" size="sm" onClick={() => avatarInputRef.current?.click()}>Cambiar imagen</Button>
                </div>
            </div>
            
            {/* Banner */}
            <div className="space-y-2">
              <Label>Imagen de Portada</Label>
              <div className="relative w-full h-40 bg-muted rounded-xl overflow-hidden border group">
                 {initialData.seller_profile?.bannerUrl ? <Image src={initialData.seller_profile.bannerUrl} alt="Banner" fill className="object-cover" /> : <div className="flex flex-col items-center justify-center h-full text-muted-foreground"><ImageIcon className="w-8 h-8 mb-2 opacity-50"/><span className="text-xs">Sin portada</span></div>}
                 <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2">
                     <label className="cursor-pointer"><Input type="file" className="hidden" accept="image/*" onChange={handleBannerChange} disabled={isUploading} /><div className="bg-white text-black px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2"><Upload className="w-3 h-3"/> Cambiar</div></label>
                 </div>
              </div>
           </div>

            {/* Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2"><Label htmlFor="sellerName">Nombre de la Tienda</Label><Input id="sellerName" {...register("name")} />{errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}</div>
              <div className="space-y-2"><Label htmlFor="sellerType">Categoría del Negocio</Label><Controller name="sellerType" control={control} render={({ field }) => (<Select onValueChange={field.onChange} defaultValue={field.value}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{SELLER_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent></Select>)}/>{errors.sellerType && <p className="text-destructive text-xs">{errors.sellerType.message}</p>}</div>
            </div>
            <div className="space-y-2"><Label htmlFor="sellerBio">Biografía</Label><Textarea id="sellerBio" {...register("bio")} />{errors.bio && <p className="text-destructive text-xs">{errors.bio.message}</p>}</div>
            <Separator/>
            <div className="space-y-4">
              <h4 className="font-medium">Datos Privados (Contacto y Retiro)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2"><Label htmlFor="sellerPhone">Teléfono</Label><Input id="sellerPhone" {...register("phone")} />{errors.phone && <p className="text-destructive text-xs">{errors.phone.message}</p>}</div>
                 <div className="flex gap-2">
                     <div className="space-y-2 flex-1"><Label htmlFor="street">Calle</Label><Input id="street" {...register("street")} /></div>
                     <div className="space-y-2 w-24"><Label htmlFor="streetNumber">Altura</Label><Input id="streetNumber" {...register("streetNumber")} /></div>
                 </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="bg-muted/30 border-t py-4"><Button type="submit" className="ml-auto" disabled={isSubmitting || isUploading}>{ (isSubmitting || isUploading) && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Guardar Cambios</Button></CardFooter>
        </Card>
      </form>
      <Card>
         <CardHeader><CardTitle>Mi Reputación</CardTitle></CardHeader>
         <CardContent>
            <div className="flex items-center gap-3">
               <div className="bg-yellow-100 dark:bg-yellow-900/30 p-3 rounded-full"><Star className="w-8 h-8 text-yellow-500 fill-yellow-500"/></div>
               <div>
                  <div className="text-3xl font-bold">{initialData.seller_profile?.reputation?.average.toFixed(1) || "0.0"}</div>
                  <div className="text-sm text-muted-foreground">{initialData.seller_profile?.reputation?.count || 0} calificaciones</div>
               </div>
            </div>
         </CardContent>
      </Card>
    </div>
  );
}
