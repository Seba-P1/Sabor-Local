import Link from "next/link";
import { UserAuthForm } from "@/components/user-auth-form";
import Image from "next/image";

export default function LoginPage() {
  return (
    <div className="container relative min-h-screen flex-col items-center justify-center grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <div className="relative hidden h-full flex-col bg-muted p-10 text-white dark:border-r lg:flex">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url(/icon-1200x800.png)",
          }}
          data-ai-hint="food delivery"
        />
        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
        <div className="relative z-20 flex items-center text-lg font-medium">
          <Image src="/logo-dark.svg" alt="SaborLocalRC" width={180} height={40} className="object-contain" />
        </div>
        <div className="relative z-20 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-xl font-medium" style={{ textShadow: '1px 1px 4px rgba(0,0,0,0.7)' }}>
              &ldquo;La mejor comida de la ciudad, a la puerta de tu casa. Rápido, fácil y delicioso.&rdquo;
            </p>
            <footer className="text-sm" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.7)' }}>El equipo de SaborLocalRC</footer>
          </blockquote>
        </div>
      </div>
      <div className="lg:p-8 flex items-center justify-center py-12">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px] bg-card p-8 rounded-lg shadow-2xl border">
          <div className="flex flex-col space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              Crea una cuenta o ingresa
            </h1>
            <p className="text-sm text-muted-foreground">
              Usa tu email o cuenta de Google para continuar
            </p>
          </div>
          <UserAuthForm />
          <p className="px-8 text-center text-sm text-muted-foreground">
            Al continuar, aceptas nuestros{" "}
            <Link
              href="/legal/terminos"
              className="underline underline-offset-4 hover:text-primary"
            >
              Términos de Servicio
            </Link>{" "}
            y{" "}
            <Link
              href="/legal/privacidad"
              className="underline underline-offset-4 hover:text-primary"
            >
              Política de Privacidad
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
