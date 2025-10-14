
'use client';

import { useUser } from '@/hooks/use-user';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { AuthLoader } from '@/components/auth-loader';
import { User } from 'lucide-react';
import React from 'react';

const profileSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  phone: z.string().min(8, "El teléfono debe tener al menos 8 caracteres.").or(z.literal('')),
  avatar: z.any().optional(),
});

export default function MiPerfilPage() {
  const { userProfile, updateUserProfile, isLoaded } = useUser();
  const { toast } = useToast();
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control } = useForm({
    resolver: zodResolver(profileSchema),
  });

  React.useEffect(() => {
    if (userProfile) {
      reset({
        name: userProfile.name,
        phone: userProfile.phone,
      });
      setAvatarPreview(userProfile.avatar);
    }
  }, [userProfile, reset]);

  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const onSubmit = async (data: z.infer<typeof profileSchema>) => {
    let avatarUrl = userProfile?.avatar || '';
    if (data.avatar && data.avatar[0] instanceof File) {
        avatarUrl = await readFileAsDataURL(data.avatar[0]);
    }
    await updateUserProfile({ name: data.name, phone: data.phone, avatar: avatarUrl });
    toast({ title: "Perfil actualizado" });
  };

  if (!isLoaded || !userProfile) {
    return <AuthLoader />;
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-2xl">
      <h1 className="text-3xl font-bold text-white mb-6 pt-12 md:pt-0">
        Mi Perfil
      </h1>
      
      <div className="bg-neutral-900 rounded-2xl p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="flex flex-col items-center mb-6">
              <Avatar className="w-24 h-24 mb-4">
                <AvatarImage src={avatarPreview || userProfile?.avatar} />
                <AvatarFallback className="text-4xl"><User/></AvatarFallback>
              </Avatar>
              <Controller
                  name="avatar"
                  control={control}
                  render={({ field }) => (
                      <>
                        <Button type="button" variant="outline" size="sm" onClick={() => avatarInputRef.current?.click()}>
                            Cambiar foto
                        </Button>
                        <Input
                            type="file"
                            className="hidden"
                            ref={avatarInputRef}
                            onBlur={field.onBlur}
                            name={field.name}
                            onChange={(e) => {
                                const files = e.target.files;
                                if (files && files[0]) {
                                    field.onChange(files);
                                    setAvatarPreview(URL.createObjectURL(files[0]));
                                }
                            }}
                            accept="image/png, image/jpeg, image/webp"
                        />
                      </>
                  )}
              />
            </div>
          
            <div className="space-y-2">
              <Label htmlFor="name">Nombre</Label>
              <Input id="name" {...register('name')} />
              {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono</Label>
              <Input id="phone" {...register('phone')} />
              {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={userProfile?.email} disabled />
              <p className="text-xs text-gray-500">El email no se puede modificar.</p>
            </div>
            
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
        </form>
      </div>
    </div>
  );
}
