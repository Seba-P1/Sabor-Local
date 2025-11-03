
import { UserAuthForm } from "@/components/user-auth-form";
import Image from "next/image";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="relative h-screen w-full flex items-center justify-center sm:justify-end p-4 sm:p-6 md:p-12 lg:pr-24 overflow-hidden">
      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url(/delivery.jpg)",
        }}
        data-ai-hint="food delivery"
      />
      
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/50" />

      {/* Login Form Container */}
      <div className="relative z-10 w-full max-w-sm">
        <div className="bg-neutral-darkest/80 backdrop-blur-sm border border-border/20 p-6 sm:py-8 rounded-lg shadow-2xl">
          <div className="grid gap-2 text-center mb-4">
            <Link href="/" className="mb-1">
                <Image src="/logo-dark.svg" alt="SaborLocalRC" width={150} height={40} className="object-contain mx-auto" />
            </Link>
            <p className="text-balance text-muted-foreground text-sm">
              Usa tu email o cuenta de Google para continuar
            </p>
          </div>
          <UserAuthForm />
          <div className="mt-4 text-center text-xs text-muted-foreground">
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
