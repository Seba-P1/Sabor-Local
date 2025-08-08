
import { UserAuthForm } from "@/components/user-auth-form";
import Image from "next/image";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="relative min-h-screen w-full flex items-center justify-center lg:justify-end p-4 lg:pr-24">
      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-right-center"
        style={{
          backgroundImage: "url(/delivery.jpg)",
        }}
        data-ai-hint="food delivery"
      />
      
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/50" />

      {/* Login Form Container */}
      <div className="relative z-10 w-full max-w-md">
        <div className="bg-background/80 backdrop-blur-sm border border-border/20 p-6 sm:p-8 rounded-lg shadow-2xl">
          <div className="grid gap-2 text-center mb-6">
            <Link href="/" className="mb-4">
                <Image src="/logo-dark.svg" alt="SaborLocalRC" width={180} height={40} className="object-contain mx-auto" />
            </Link>
            <h1 className="text-3xl font-bold text-foreground">Ingresar</h1>
            <p className="text-balance text-muted-foreground">
              Usa tu email o cuenta de Google para continuar
            </p>
          </div>
          <UserAuthForm />
          <div className="mt-4 text-center text-sm text-muted-foreground">
             Al continuar, aceptas nuestros{" "}
            <Link href="/legal/terminos" className="underline hover:text-primary">
              Términos de Servicio
            </Link>{" "}
            y{" "}
            <Link href="/legal/privacidad" className="underline hover:text-primary">
              Política de Privacidad
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  )
}
