"use client";

import * as React from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useUser } from "@/hooks/use-user";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";
import { toast } from "@/hooks/use-toast";
import type { UserRole } from "@/types";

const authSchema = z.object({
  email: z.string().email({ message: "Por favor, ingresa un email válido." }),
  password: z.string().min(6, { message: "La contraseña debe tener al menos 6 caracteres." }),
});

type AuthFormValues = z.infer<typeof authSchema>;

export function UserAuthForm() {
  const {
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    authError,
    setAuthError,
    isLoading,
    refreshProfile,
    addRoleToUser // Usaremos esta función del contexto
  } = useUser();
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [activeTab, setActiveTab] = React.useState('login');
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema),
  });

  const getRoleFromRedirect = (redirect: string): UserRole | null => {
    if (redirect.includes('/vendedor')) return 'seller';
    if (redirect.includes('/repartidor')) return 'delivery_person';
    if (redirect.includes('/tienda') || redirect === '/') return 'buyer';
    return null;
  };

  // Función simplificada para usar el hook
  const assignRoleIfNeeded = async (redirect: string) => {
    const roleToAdd = getRoleFromRedirect(redirect);

    if (!roleToAdd || roleToAdd === 'buyer') {
      console.log('[Auth] No se necesita asignar un rol especial.');
      return;
    }

    console.log('[Auth] 🎯 Intentando asignar rol:', roleToAdd);

    try {
      // La lógica ahora está centralizada en el hook.
      await addRoleToUser(roleToAdd);
      console.log('[Auth] ✅ Solicitud para añadir rol enviada.');
      // Refrescamos el perfil para asegurarnos de que la UI tenga el último estado
      await refreshProfile();
      router.refresh();
      
    } catch (err) {
      console.error('[Auth] ❌ Fallo al asignar rol:', err);
      toast({
        variant: 'destructive',
        title: 'Error de Permisos',
        description: 'No se pudo asignar el nuevo rol a tu perfil.'
      })
    }
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setAuthError(null);
    reset();
  };

  const onSubmit: SubmitHandler<AuthFormValues> = async (data) => {
    const isLogin = activeTab === 'login';
    const redirect = searchParams.get('redirect') || "/";

    try {
      if (isLogin) {
        const user = await loginWithEmail(data.email, data.password);
        if (!user) return;
      } else {
        const { user } = await registerWithEmail(data.email, data.password);
        if (!user && authError?.includes("already registered")) {
          toast({
            title: "Cuenta existente",
            description: "Tu cuenta ya existe. Iniciando sesión...",
          });

          const loginUser = await loginWithEmail(data.email, data.password);
          if (!loginUser) {
            setAuthError("El usuario existe pero la contraseña es incorrecta.");
            return;
          }
        } else if (!user) {
          return; 
        }
      }

      toast({ title: "¡Bienvenido!", description: "Configurando tu perfil..." });

      await assignRoleIfNeeded(redirect);

      await new Promise(r => setTimeout(r, 800));
      
      router.push(redirect);

    } catch (error: any) {
      console.error("Submit error:", error);
    }
  };

  const handleGoogleLogin = async () => {
    await loginWithGoogle();
  }

  const isFormDisabled = isSubmitting || isLoading;

  return (
    <div className="grid gap-6">
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-neutral-800">
          <TabsTrigger value="login" className="data-[state=active]:bg-background">Ingresar</TabsTrigger>
          <TabsTrigger value="register" className="data-[state=active]:bg-background">Registrarse</TabsTrigger>
        </TabsList>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mt-4 grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-muted-foreground">Email</Label>
              <Input id="email" placeholder="tu@email.com" type="email" autoComplete="email" disabled={isFormDisabled} {...register("email")} className="bg-neutral-800 border-neutral-700"/>
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <div className="grid gap-2">
               <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-muted-foreground">Contraseña</Label>
                {activeTab === 'login' && (
                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary hover:text-primary/80 underline-offset-4 hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                )}
              </div>
              <Input id="password" type="password" disabled={isFormDisabled} {...register("password")} className="bg-neutral-800 border-neutral-700"/>
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>
            <Button type="submit" disabled={isFormDisabled} className="mt-2 w-full bg-primary hover:bg-primary/90">
              {isFormDisabled && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {activeTab === 'login' ? 'Ingresar' : 'Continuar'}
            </Button>
          </div>
        </form>
      </Tabs>

      {authError && (
        <Alert variant="destructive" className="mt-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Atención</AlertTitle>
          <AlertDescription>{authError}</AlertDescription>
        </Alert>
      )}

      <div className="relative mt-6">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-neutral-700" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-neutral-darkest/80 px-2 text-muted-foreground">
            O continuar con
          </span>
        </div>
      </div>
      <Button variant="outline" type="button" disabled={isFormDisabled} onClick={handleGoogleLogin} className="bg-neutral-800 border-neutral-700 hover:bg-neutral-700 text-primary-foreground">
        {isLoading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path>
            <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path>
            <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path>
            <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.19,5.238C39.99,35.533,44,30.138,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path>
          </svg>
        )}{" "}
        Google
      </Button>
    </div>
  );
}
