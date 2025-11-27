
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
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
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
    refreshProfile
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
    if (redirect.includes('/dashboard/vendedor') || redirect.includes('/vendedor')) {
      return 'seller';
    }
    if (redirect.includes('/dashboard/repartidor') || redirect.includes('/repartidor')) {
      return 'delivery_person';
    }
    if (redirect.includes('/tienda') || redirect === '/') {
      return 'buyer';
    }
    return null;
  };

  const assignRoleIfNeeded = async (redirect: string) => {
    const roleToAdd = getRoleFromRedirect(redirect);
    
    if (!roleToAdd) {
      console.log('[Auth] No se detectó rol en redirect:', redirect);
      return;
    }

    console.log('[Auth] 🎯 Asignando rol automáticamente:', roleToAdd, 'desde redirect:', redirect);

    try {
      // 🚨 CRÍTICO: Asegurar que la sesión está cargada antes de llamar a la BD
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        console.log('[Auth] 🔄 Sesión no detectada, forzando refresco...');
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        if (refreshError || !refreshData.session) {
           throw new Error("No se pudo establecer la sesión para asignar el rol.");
        }
      }

      // Nota: El RPC 'add_user_role' debe existir en tu DB.
      const { data, error } = await supabase.rpc('add_user_role', {
        role_to_add: roleToAdd
      });

      console.log('[Auth] 📊 Respuesta de add_user_role:', { data, error });

      if (error) {
        console.error('[Auth] ❌ Error al asignar rol:', error);
        throw error;
      }
      
      if (data && data.success === false) {
          console.error('[Auth] ❌ Función RPC retornó error:', data.error);
          // No lanzamos error para no bloquear el login, pero lo logueamos.
          return;
      }

      console.log('[Auth] ✅ Rol asignado exitosamente');
      
      // Refrescar el perfil para obtener el nuevo rol en el frontend.
      await refreshProfile();
      
    } catch (err) {
      console.error('[Auth] ❌ Excepción al llamar RPC:', err);
      // No lanzamos el error para no bloquear el login.
    }
  };


  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setAuthError(null);
    reset();
  };

  const onSubmit: SubmitHandler<AuthFormValues> = async (data) => {
    const isLogin = activeTab === 'login';
    const redirect = searchParams.get('redirect');

    try {
      if (isLogin) {
        // Lógica de Login normal
        const user = await loginWithEmail(data.email, data.password);
        if (!user) return; // loginWithEmail ya maneja el authError
      } else {
        // Lógica de Registro
        const user = await registerWithEmail(data.email, data.password);

        // MANEJO DE USUARIO YA REGISTRADO
        if (!user && authError?.includes("User already registered")) {
           toast({
             title: "Cuenta existente detectada",
             description: "Iniciando sesión para agregar el nuevo perfil...",
           });

           // Intentamos loguear
           const loginUser = await loginWithEmail(data.email, data.password);
           
           if (!loginUser) {
             // Si falla el login (ej: contraseña incorrecta), lanzamos el error original de registro o el de login
             setAuthError("El usuario ya existe. Por favor inicia sesión con tu contraseña correcta.");
             return;
           }
           
           // Si el login funciona, continuamos al flujo de asignar rol
        } else if (!user) {
           // Otro tipo de error de registro
           return;
        }
      }

      // --- FLUJO DE ÉXITO COMÚN (Login o Registro recuperado) ---
      
      toast({
        title: "¡Bienvenido!",
        description: "Accediendo a tu cuenta...",
      });

      const finalRedirect = redirect || "/";
      
      // Asignar rol basado en la redirección (La función que creamos antes)
      await assignRoleIfNeeded(finalRedirect);
      
      // Pequeña espera y redirección
      await new Promise(resolve => setTimeout(resolve, 500));
      router.push(finalRedirect);

    } catch (error: any) {
        console.error("Submit error:", error);
        // El authError ya debería estar seteado por las funciones del hook useUser
    }
  };


  const handleGoogleLogin = async () => {
    const result = await loginWithGoogle();
    // La redirección de Google se maneja con la URL de callback,
    // pero el rol se asignará al recargar la página gracias al redirect en la URL original.
  }

  React.useEffect(() => {
    return () => {
      setAuthError(null);
    };
  }, [setAuthError]);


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
              <Input id="email" placeholder="nombre@ejemplo.com" type="email" autoComplete="email" disabled={isFormDisabled} {...register("email")} className="bg-neutral-800 border-neutral-700"/>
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
            <Button type="submit" disabled={isFormDisabled} className="mt-2 bg-primary hover:bg-primary/90 text-primary-foreground">
              {isFormDisabled && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {activeTab === 'login' ? 'Ingresar' : 'Crear cuenta'}
            </Button>
          </div>
      </form>
        </Tabs>
      
      {authError && (
        <Alert variant="destructive" className="mt-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error de autenticación</AlertTitle>
          <AlertDescription>{authError}</AlertDescription>
        </Alert>
      )}

      <div className="relative">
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
