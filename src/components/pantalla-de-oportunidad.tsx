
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
    <div className="w-full bg-[#f0f0f0]">
      <div className="container mx-auto flex flex-col items-center justify-center min-h-[70vh] p-4 text-center pb-20">
        <div className="w-full max-w-4xl">
          <h1 className="text-3xl sm:text-5xl font-bold font-headline mb-4">
            Bienvenido a SaborLocalRC
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground mb-12">
            Conectamos a los cocineros locales con los amantes de la buena comida.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-12">
            <div 
              className="group w-[240px] h-[320px] rounded-[50px] bg-[#f0f0f0] shadow-[8px_8px_16px_#d1d1d1,-8px_-8px_16px_#ffffff] hover:shadow-[12px_12px_24px_#d1d1d1,-12px_-12px_24px_#ffffff] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 mx-auto"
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
                className="w-48 font-bold rounded-[50px] bg-[#e0e0e0] text-[#4d4d4d] border-2 border-[rgb(206,206,206)] shadow-[inset_4px_4px_10px_#bcbcbc,inset_-4px_-4px_10px_#ffffff] hover:shadow-[inset_2px_2px_5px_#bcbcbc,inset_-2px_-2px_5px_#ffffff,2px_2px_5px_#bcbcbc,-2px_-2px_5px_#ffffff] hover:bg-[#e0e0e0] active:shadow-[inset_2px_2px_5px_#bcbcbc,inset_-2px_-2px_5px_#ffffff] transition-all duration-200"
              >
                Explorar Comidas
              </Button>
            </div>
            <div 
               className="group w-[240px] h-[320px] rounded-[50px] bg-[#f0f0f0] shadow-[8px_8px_16px_#d1d1d1,-8px_-8px_16px_#ffffff] hover:shadow-[12px_12px_24px_#d1d1d1,-12px_-12px_24px_#ffffff] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 mx-auto"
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
                className="w-48 font-bold rounded-[50px] bg-[#e0e0e0] text-[#4d4d4d] border-2 border-[rgb(206,206,206)] shadow-[inset_4px_4px_10px_#bcbcbc,inset_-4px_-4px_10px_#ffffff] hover:shadow-[inset_2px_2px_5px_#bcbcbc,inset_-2px_-2px_5px_#ffffff,2px_2px_5px_#bcbcbc,-2px_-2px_5px_#ffffff] hover:bg-[#e0e0e0] active:shadow-[inset_2px_2px_5px_#bcbcbc,inset_-2px_-2px_5px_#ffffff] transition-all duration-200"
              >
                Empezar a Vender
              </Button>
            </div>
            <div 
               className="group w-[240px] h-[320px] rounded-[50px] bg-[#f0f0f0] shadow-[8px_8px_16px_#d1d1d1,-8px_-8px_16px_#ffffff] hover:shadow-[12px_12px_24px_#d1d1d1,-12px_-12px_24px_#ffffff] transition-all duration-300 cursor-pointer flex flex-col items-center justify-center p-6 mx-auto"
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
                className="w-48 font-bold rounded-[50px] bg-[#e0e0e0] text-[#4d4d4d] border-2 border-[rgb(206,206,206)] shadow-[inset_4px_4px_10px_#bcbcbc,inset_-4px_-4px_10px_#ffffff] hover:shadow-[inset_2px_2px_5px_#bcbcbc,inset_-2px_-2px_5px_#ffffff,2px_2px_5px_#bcbcbc,-2px_-2px_5px_#ffffff] hover:bg-[#e0e0e0] active:shadow-[inset_2px_2px_5px_#bcbcbc,inset_-2px_-2px_5px_#ffffff] transition-all duration-200"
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
