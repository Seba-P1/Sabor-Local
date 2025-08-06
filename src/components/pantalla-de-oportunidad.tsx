
"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { UtensilsCrossed, ShoppingBag, Bike } from "lucide-react";

export function PantallaDeOportunidad() {
  const router = useRouter();

  const handleNavigate = (path: string) => {
    router.push(`/login?redirect=${path}`);
  };

  return (
    <div 
      className="w-full relative" 
      style={{
          backgroundImage: "url('/background-cocina.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
      }}
      data-ai-hint="chef kitchen"
    >
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm"></div>
      <div className="container mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-80px)] p-4 text-center pb-20 relative z-10">
        <div className="w-full max-w-4xl">
          <h1 className="text-3xl sm:text-5xl font-bold font-headline mb-4">
            Bienvenido a SaborLocalRC
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground mb-12">
            Conectamos a los cocineros locales con los amantes de la buena comida.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-12">
            <div 
              className="group w-[240px] h-[320px] rounded-[50px] bg-background/70 shadow-[8px_8px_16px_rgba(0,0,0,0.2),-8px_-8px_16px_rgba(255,255,255,0.1)] hover:shadow-[12px_12px_24px_rgba(0,0,0,0.25),-12px_-12px_24px_rgba(255,255,255,0.15)] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 mx-auto"
              onClick={() => handleNavigate('/')}
            >
              <ShoppingBag className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
              <h2 className="text-2xl font-bold font-headline mb-2 text-foreground">
                Quiero Comprar
              </h2>
              <p className="text-muted-foreground/80 mb-6 text-sm">
                Descubrí sabores únicos cerca tuyo.
              </p>
              <Button 
                size="lg" 
                className="w-48 font-bold rounded-[50px] bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-shadow"
              >
                Explorar Comidas
              </Button>
            </div>
            <div 
               className="group w-[240px] h-[320px] rounded-[50px] bg-background/70 shadow-[8px_8px_16px_rgba(0,0,0,0.2),-8px_-8px_16px_rgba(255,255,255,0.1)] hover:shadow-[12px_12px_24px_rgba(0,0,0,0.25),-12px_-12px_24px_rgba(255,255,255,0.15)] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 mx-auto"
              onClick={() => handleNavigate('/dashboard/vendedor')}
            >
              <UtensilsCrossed className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
              <h2 className="text-2xl font-bold font-headline mb-2 text-foreground">
                Quiero Vender
              </h2>
              <p className="text-muted-foreground/80 mb-6 text-sm">
                Creá tu tienda online gratis y llegá a más clientes.
              </p>
               <Button 
                size="lg" 
                className="w-48 font-bold rounded-[50px] bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-shadow"
              >
                Empezar a Vender
              </Button>
            </div>
            <div 
               className="group w-[240px] h-[320px] rounded-[50px] bg-background/70 shadow-[8px_8px_16px_rgba(0,0,0,0.2),-8px_-8px_16px_rgba(255,255,255,0.1)] hover:shadow-[12px_12px_24px_rgba(0,0,0,0.25),-12px_-12px_24px_rgba(255,255,255,0.15)] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 mx-auto"
              onClick={() => handleNavigate('/dashboard/repartidor')}
            >
              <Bike className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
              <h2 className="text-2xl font-bold font-headline mb-2 text-foreground">
                Soy Repartidor
              </h2>
              <p className="text-muted-foreground/80 mb-6 text-sm">
                Ganá dinero en tu tiempo libre entregando pedidos.
              </p>
               <Button 
                size="lg" 
                className="w-48 font-bold rounded-[50px] bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-shadow"
              >
                Unirme al equipo
              </Button>
            </div>
          </div>
           <p className="text-sm text-muted-foreground/90 mt-16 max-w-md mx-auto">
            No te preocupes, podrás cambiar de rol o explorar otras opciones más adelante desde tu perfil.
          </p>
        </div>
      </div>
    </div>
  );
}
