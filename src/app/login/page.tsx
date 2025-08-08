import Link from "next/link";
import { UserAuthForm } from "@/components/user-auth-form";
import Image from "next/image";

export default function LoginPage() {
  return (
    <div className="w-full lg:grid lg:min-h-screen lg:grid-cols-2">
      <div className="hidden bg-muted lg:flex lg:items-center lg:justify-center relative p-10 flex-col text-white dark:border-r">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage:
                "url(/delivery.jpg)",
            }}
            data-ai-hint="food delivery"
          />
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
          <div className="relative z-20 flex items-center text-lg font-medium self-start">
            <Image src="/logo-dark.svg" alt="SaborLocalRC" width={180} height={40} className="object-contain" />
          </div>
          <div className="relative z-20 mt-auto self-start">
            <blockquote className="space-y-2">
              <p className="text-xl font-medium" style={{ textShadow: '1px 1px 4px rgba(0,0,0,0.7)' }}>
                &ldquo;La mejor comida de la ciudad, a la puerta de tu casa. Rápido, fácil y delicioso.&rdquo;
              </p>
              <footer className="text-sm" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.7)' }}>El equipo de SaborLocalRC</footer>
            </blockquote>
          </div>
      </div>
      <div className="flex items-center justify-center py-12 min-h-screen bg-muted/40 lg:bg-background">
        <div className="mx-auto grid w-full max-w-sm gap-6 bg-card p-6 sm:p-8 rounded-lg shadow-2xl border">
          <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold">Ingresar</h1>
            <p className="text-balance text-muted-foreground">
              Usa tu email o cuenta de Google para continuar
            </p>
          </div>
          <UserAuthForm />
          <div className="mt-4 text-center text-sm">
             Al continuar, aceptas nuestros{" "}
            <Link href="/legal/terminos" className="underline">
              Términos de Servicio
            </Link>{" "}
            y{" "}
            <Link href="/legal/privacidad" className="underline">
              Política de Privacidad
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  )
}
