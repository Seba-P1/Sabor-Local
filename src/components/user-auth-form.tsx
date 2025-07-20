
"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
  type User,
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter, useSearchParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Skeleton } from "./ui/skeleton";
import type { UserProfile } from "@/types";

const loginSchema = z.object({
  email: z.string().email({ message: "Por favor, ingresa un email válido." }),
  password: z.string().min(6, { message: "La contraseña debe tener al menos 6 caracteres." }),
});

const registerSchema = z.object({
  email: z.string().email({ message: "Por favor, ingresa un email válido." }),
  password: z.string().min(6, { message: "La contraseña debe tener al menos 6 caracteres." }),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

export function UserAuthForm() {
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [isGoogleLoading, setIsGoogleLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isClient, setIsClient] = React.useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  React.useEffect(() => {
    setIsClient(true);
    
    // Check for redirect result when component mounts
    const checkRedirectResult = async () => {
        setIsLoading(true); // Show a general loader
        try {
            const result = await getRedirectResult(auth);
            if (result) {
                await handleAuthSuccess(result.user);
            }
        } catch (err: any) {
            handleAuthError(err);
        } finally {
            setIsLoading(false);
        }
    };
    checkRedirectResult();
  }, []);

  const {
    register: registerLogin,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const {
    register: registerRegister,
    handleSubmit: handleRegisterSubmit,
    formState: { errors: registerErrors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const handleAuthSuccess = async (user: User) => {
    const userRef = doc(db, "users", user.uid);
    const docSnap = await getDoc(userRef);
    
    const idToken = await user.getIdToken();
    await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
    });

    if (docSnap.exists()) {
      const userProfile = docSnap.data() as UserProfile;
      const redirectUrl = searchParams.get('redirect');
      if (redirectUrl) {
          router.push(redirectUrl);
      } else {
          switch (userProfile.role) {
            case 'seller':
              router.push('/dashboard/vendedor');
              break;
            case 'delivery':
              router.push('/dashboard/repartidor');
              break;
            case 'buyer':
            default:
              router.push('/dashboard/comprador');
              break;
          }
      }
    } else {
      const redirect = searchParams.get('redirect') || '/';
      router.push(`/welcome?redirect=${encodeURIComponent(redirect)}`);
    }
    router.refresh();
  }


  const handleAuthError = (err: any) => {
    if (err.code === "auth/popup-closed-by-user") {
      return;
    }

    console.error("Firebase Auth Error:", err.code, err.message);

    switch (err.code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        setError("Email o contraseña incorrectos.");
        break;
      case "auth/email-already-in-use":
        setError("Ya existe una cuenta con este email.");
        break;
      case 'auth/operation-not-allowed':
        setError("El método de inicio de sesión no está habilitado. Por favor, activa el proveedor (Email/Contraseña o Google) en la consola de Firebase.");
        break;
      case 'auth/configuration-not-found':
        setError("Error de configuración de Firebase. Asegúrate de haber establecido un 'Support Email' en la configuración de tu proyecto de Firebase.");
        break;
      case 'auth/unauthorized-domain':
        setError(`Este dominio no está autorizado. Por favor, añade el dominio de esta página a la lista de 'Dominios autorizados' en la configuración de autenticación de tu consola de Firebase.`);
        break;
      default:
        setError(`Ocurrió un error. Por favor, intenta de nuevo. (Código: ${err.code})`);
        break;
    }
  };

  const onLogin = async (data: LoginFormValues) => {
    setIsLoading(true);
    setError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      await handleAuthSuccess(userCredential.user);
    } catch (err) {
      handleAuthError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const onRegister = async (data: RegisterFormValues) => {
    setIsLoading(true);
    setError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      await handleAuthSuccess(userCredential.user);
    } catch (err) {
      handleAuthError(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setError(null);
    const provider = new GoogleAuthProvider();
    await signInWithRedirect(auth, provider);
  };

  if (!isClient) {
    return (
        <div className="grid gap-6">
            <div className="grid grid-cols-2 border rounded-md p-1">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
            </div>
            <div className="space-y-4 mt-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <Skeleton className="w-full h-px" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
            <Skeleton className="h-10 w-full" />
        </div>
    );
  }
  
  return (
    <div className="grid gap-6">
       <Tabs defaultValue="login" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="login">Ingresar</TabsTrigger>
          <TabsTrigger value="register">Registrarse</TabsTrigger>
        </TabsList>
        <TabsContent value="login">
          <form onSubmit={handleLoginSubmit(onLogin)}>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email-login">Email</Label>
                <Input id="email-login" placeholder="nombre@ejemplo.com" type="email" autoComplete="email" disabled={isLoading} {...registerLogin("email")} />
                {loginErrors.email && <p className="text-sm text-destructive">{loginErrors.email.message}</p>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password-login">Contraseña</Label>
                <Input id="password-login" type="password" disabled={isLoading} {...registerLogin("password")} />
                {loginErrors.password && <p className="text-sm text-destructive">{loginErrors.password.message}</p>}
              </div>
              <Button disabled={isLoading || isGoogleLoading} className="mt-2">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Ingresar
              </Button>
            </div>
          </form>
        </TabsContent>
        <TabsContent value="register">
          <form onSubmit={handleRegisterSubmit(onRegister)}>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email-register">Email</Label>
                <Input id="email-register" placeholder="nombre@ejemplo.com" type="email" autoComplete="email" disabled={isLoading} {...registerRegister("email")} />
                {registerErrors.email && <p className="text-sm text-destructive">{registerErrors.email.message}</p>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password-register">Contraseña</Label>
                <Input id="password-register" type="password" disabled={isLoading} {...registerRegister("password")} />
                {registerErrors.password && <p className="text-sm text-destructive">{registerErrors.password.message}</p>}
              </div>
              <Button disabled={isLoading || isGoogleLoading} className="mt-2">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Crear cuenta
              </Button>
            </div>
          </form>
        </TabsContent>
      </Tabs>
      
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error de autenticación</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            O continuar con
          </span>
        </div>
      </div>
      <Button variant="outline" type="button" disabled={isLoading || isGoogleLoading} onClick={handleGoogleSignIn}>
        {isGoogleLoading ? (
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
