
"use client";

import { useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

const forgotPasswordSchema = z.object({
  email: z.string().email({ message: "Por favor, ingresa un email válido." }),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit: SubmitHandler<ForgotPasswordFormValues> = async (data) => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    const { error: supabaseError } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${window.location.origin}/reset-password`, // URL a la que será redirigido el usuario
    });

    if (supabaseError) {
      setError("No se pudo enviar el correo de recuperación. Verifica el email e intenta de nuevo.");
      console.error("Supabase Password Reset Error:", supabaseError);
    } else {
      setSuccess("Si existe una cuenta con ese email, recibirás un enlace para restablecer tu contraseña.");
    }
    
    setIsLoading(false);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-end p-4 sm:p-6 md:p-12 lg:pr-24 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url(/delivery.jpg)",
        }}
        data-ai-hint="food delivery"
      />
      <div className="absolute inset-0 bg-black/50" />

      <div className="relative z-10 w-full max-w-sm">
        <div className="bg-background/80 backdrop-blur-sm border border-border/20 p-6 sm:p-8 rounded-lg shadow-2xl">
          <div className="grid gap-2 text-center mb-4">
             <Link href="/" className="mb-2">
                <Image src="/logo-dark1.png" alt="SaborLocalRC" width={150} height={40} className="object-contain mx-auto hidden dark:block" />
                <Image src="/logo.png" alt="SaborLocalRC" width={150} height={40} className="object-contain mx-auto block dark:hidden" />
            </Link>
            <h1 className="text-xl font-semibold tracking-tight">Recuperar Contraseña</h1>
            <p className="text-balance text-muted-foreground text-sm">
              Ingresa tu email para recibir un enlace de recuperación.
            </p>
          </div>
          
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  placeholder="nombre@ejemplo.com"
                  type="email"
                  autoComplete="email"
                  disabled={isLoading}
                  {...register("email")}
                />
                {errors.email && <p className="text-sm text-destructive mt-1">{errors.email.message}</p>}
              </div>

              {success && (
                <div className="flex items-start text-sm text-green-500">
                  <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <p>{success}</p>
                </div>
              )}
              {error && (
                <div className="flex items-start text-sm text-red-500">
                  <AlertCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <Button type="submit" disabled={isLoading} className="mt-2 bg-primary hover:bg-primary/90">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enviar enlace
              </Button>
            </div>
          </form>

          <div className="mt-4 text-center text-sm">
            <Link href="/login" className="font-medium text-primary hover:underline">
              Volver a iniciar sesión
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
