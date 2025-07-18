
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
    <div className="container mx-auto flex flex-col items-center justify-center min-h-[70vh] p-4 text-center">
      <div className="w-full max-w-4xl">
        <h1 className="text-3xl sm:text-5xl font-bold font-headline mb-4">
          Bienvenido a SaborLocalRC
        </h1>
        <p className="text-lg sm:text-xl text-muted-foreground mb-12">
          Conectamos a los cocineros locales con los amantes de la buena comida.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div 
            className="group p-8 border rounded-xl hover:bg-card hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col items-center"
            onClick={() => handleNavigate('/')}
          >
            <ShoppingBag className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
            <h2 className="text-2xl font-bold font-headline mb-2">
              Quiero Comprar
            </h2>
            <p className="text-muted-foreground mb-6">
              Descubrí sabores únicos cerca tuyo.
            </p>
            <Button size="lg" className="w-full font-bold">
              Explorar Comidas
            </Button>
          </div>
          <div 
            className="group p-8 border rounded-xl hover:bg-card hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col items-center"
            onClick={() => handleNavigate('/dashboard/vendedor')}
          >
            <UtensilsCrossed className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
            <h2 className="text-2xl font-bold font-headline mb-2">
              Quiero Vender
            </h2>
            <p className="text-muted-foreground mb-6">
              Creá tu tienda online gratis y llegá a más clientes.
            </p>
            <Button size="lg" className="w-full font-bold">
              Empezar a Vender
            </Button>
          </div>
          <div 
            className="group p-8 border rounded-xl hover:bg-card hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col items-center"
            onClick={() => handleNavigate('/dashboard/repartidor')}
          >
            <Bike className="h-12 w-12 text-primary mb-4 transition-transform group-hover:scale-110" />
            <h2 className="text-2xl font-bold font-headline mb-2">
              Soy Repartidor
            </h2>
            <p className="text-muted-foreground mb-6">
              Ganá dinero en tu tiempo libre entregando pedidos.
            </p>
            <Button size="lg" className="w-full font-bold">
              Unirme al equipo
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
