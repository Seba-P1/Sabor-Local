
"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { UtensilsCrossed, ShoppingBag, Bike } from "lucide-react";
import Image from "next/image";

function LoginButton() {
    const router = useRouter();
    return (
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
            <Button size="lg" onClick={() => router.push('/login')} className="font-bold rounded-full shadow-lg hover:shadow-xl transition-shadow bg-white/80 hover:bg-white/100 text-foreground border border-border backdrop-blur-sm">
                Ingresar
            </Button>
        </div>
    )
}


export function PantallaDeOportunidad() {
  const router = useRouter();

  const handleNavigate = (path: string) => {
    router.push(`/login?redirect=${path}`);
  };

  return (
    <div 
      className="w-full relative min-h-screen flex flex-col items-center justify-center bg-cover bg-center p-4"
    >
        <div className="absolute inset-0 z-0">
             <Image 
                src="/fondo.jpg" 
                alt="Fondo de cocina" 
                fill 
                className="object-cover"
                data-ai-hint="chef kitchen"
                priority
            />
            {/* Overlay for central blur band */}
            <div 
              className="absolute inset-0"
              style={{
                backdropFilter: 'blur(8px)',
                maskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 70%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 70%, transparent 100%)',
              }}
            ></div>
        </div>
      
      <LoginButton />

      <div className="container mx-auto flex flex-col items-center justify-center text-center relative z-10">
        <div className="w-full max-w-4xl mb-8">
          <h1 className="text-4xl sm:text-6xl font-bold font-headline mb-4 text-gray-200" style={{ textShadow: '2px 2px 6px rgba(0,0,0,0.7)' }}>
            Bienvenidos a SaborLocal
          </h1>
          <p className="text-lg sm:text-xl text-gray-300" style={{ textShadow: '1px 1px 4px rgba(0,0,0,0.7)' }}>
            Conectamos a los cocineros locales con los amantes de la buena comida.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-12 mt-8 w-full max-w-5xl">
            <div 
              className="group w-full max-w-[280px] h-[320px] mx-auto rounded-[50px] bg-background/70 shadow-[8px_8px_16px_rgba(0,0,0,0.2),-8px_-8px_16px_rgba(255,255,255,0.1)] hover:shadow-[12px_12px_24px_rgba(0,0,0,0.25),-12px_-12px_24px_rgba(255,255,255,0.15)] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 backdrop-blur-sm"
              onClick={() => handleNavigate('/')}
            >
              <ShoppingBag className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
              <h2 className="text-xl font-bold font-headline mb-2 text-foreground">
                Quiero Comprar
              </h2>
              <p className="text-muted-foreground/90 mb-6 text-sm">
                Descubrí sabores únicos cerca tuyo.
              </p>
              <Button 
                size="lg" 
                className="w-full max-w-[200px] font-bold rounded-full shadow-lg hover:shadow-xl transition-shadow"
              >
                Explorar Comidas
              </Button>
            </div>
            <div 
               className="group w-full max-w-[280px] h-[320px] mx-auto rounded-[50px] bg-background/70 shadow-[8px_8px_16px_rgba(0,0,0,0.2),-8px_-8px_16px_rgba(255,255,255,0.1)] hover:shadow-[12px_12px_24px_rgba(0,0,0,0.25),-12px_-12px_24px_rgba(255,255,255,0.15)] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 backdrop-blur-sm"
              onClick={() => handleNavigate('/dashboard/vendedor')}
            >
              <UtensilsCrossed className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
              <h2 className="text-xl font-bold font-headline mb-2 text-foreground">
                Quiero Vender
              </h2>
              <p className="text-muted-foreground/90 mb-6 text-sm">
                Creá tu tienda online gratis y llegá a más clientes.
              </p>
               <Button 
                size="lg" 
                className="w-full max-w-[200px] font-bold rounded-full shadow-lg hover:shadow-xl transition-shadow"
              >
                Empezar a Vender
              </Button>
            </div>
            <div 
               className="group w-full max-w-[280px] h-[320px] mx-auto rounded-[50px] bg-background/70 shadow-[8px_8px_16px_rgba(0,0,0,0.2),-8px_-8px_16px_rgba(255,255,255,0.1)] hover:shadow-[12px_12px_24px_rgba(0,0,0,0.25),-12px_-12px_24px_rgba(255,255,255,0.15)] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 backdrop-blur-sm"
              onClick={() => handleNavigate('/dashboard/repartidor')}
            >
              <Bike className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
              <h2 className="text-xl font-bold font-headline mb-2 text-foreground">
                Soy Repartidor
              </h2>
              <p className="text-muted-foreground/90 mb-6 text-sm">
                Ganá dinero en tu tiempo libre entregando pedidos.
              </p>
               <Button 
                size="lg" 
                className="w-full max-w-[200px] font-bold rounded-full shadow-lg hover:shadow-xl transition-shadow"
              >
                Unirme al equipo
              </Button>
            </div>
          </div>
           <p className="text-sm text-muted-foreground/90 mt-16 max-w-md mx-auto text-white/80" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.7)' }}>
            No te preocupes, podrás cambiar de rol o explorar otras opciones más adelante desde tu perfil.
          </p>
        </div>
    </div>
  );
}
