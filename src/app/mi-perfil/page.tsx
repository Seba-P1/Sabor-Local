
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
import { User as UserIcon } from 'lucide-react';
import React from 'react';

const profileSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  phone: z.string().min(8, "El teléfono debe tener al menos 8 caracteres.").or(z.literal('')),
  avatar: z.any().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function MiPerfilPage() {
  const { userProfile, updateUserProfile, isLoaded } = useUser();
  const { toast } = useToast();
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      phone: ''
    }
  });

  React.useEffect(() => {
    if (userProfile) {
      reset({
        name: userProfile.name || '',
        phone: userProfile.phone || '',
      });
      setAvatarPreview(userProfile.avatar || null);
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

  const onSubmit = async (data: ProfileFormValues) => {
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
    <div className="px-4 py-6 md:px-6 md:py-8 max-w-2xl mx-auto">
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-6 pt-12 md:pt-0">
        Mi Perfil
      </h1>
      
      <div className="bg-neutral-900 rounded-2xl p-4 sm:p-6">
        <h2 className="text-xl sm:text-2xl font-bold text-white mb-3">
          Información Personal
        </h2>
        <p className="text-sm sm:text-base text-gray-400 leading-relaxed mb-6">
          Gestiona tu información personal y preferencias.
        </p>

        <div className="flex flex-col items-center mb-8">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-neutral-800 mb-4 flex items-center justify-center overflow-hidden">
                {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                    <UserIcon className="w-12 h-12 sm:w-14 sm:h-14 text-gray-500"/>
                )}
            </div>
            <Controller
                name="avatar"
                control={control}
                render={({ field }) => (
                    <>
                    <Button type="button" variant="outline" size="sm" className="text-xs sm:text-sm" onClick={() => avatarInputRef.current?.click()}>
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-white">Nombre</label>
            <Input
              {...register('name')}
              className="bg-neutral-800 border-neutral-700 text-white"
              placeholder="Tu nombre completo"
            />
            {errors.name && (
              <p className="text-xs text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white">Teléfono</label>
            <Input
              {...register('phone')}
              className="bg-neutral-800 border-neutral-700 text-white"
              placeholder="2931234567"
            />
            {errors.phone && (
              <p className="text-xs text-red-500">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white">Email</label>
            <Input
              value={userProfile?.email || ''}
              disabled
              className="bg-neutral-800/50 border-neutral-700 text-gray-400"
            />
            <p className="text-xs text-gray-500">
              El email no se puede modificar
            </p>
          </div>

          <Button
            type="submit"
            className="w-full bg-orange-600 hover:bg-orange-700 text-white"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Guardando...' : 'Guardar Cambios'}
          </Button>
        </form>
      </div>
    </div>
  );
}
