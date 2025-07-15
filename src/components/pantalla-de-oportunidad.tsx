
"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";

export function PantallaDeOportunidad() {
  const router = useRouter();

  const handleNavigateToSellerDashboard = () => {
    router.push("/dashboard/vendedor");
  };
  
  const handleNavigateToLogin = () => {
    router.push("/login");
  };

  return (
    <div className="text-center flex flex-col items-center justify-center min-h-[60vh] bg-muted/20 p-8 container mx-auto">
      <h1 className="text-4xl font-extrabold text-primary mb-4">
        Cocinando para vos...
      </h1>
      <p className="max-w-2xl text-lg text-muted-foreground mb-12">
        SaborLocalRC está naciendo. Muy pronto, aquí encontrarás las mejores
        comidas caseras de la ciudad, hechas por tus vecinos.
      </p>

      <div className="bg-card p-8 rounded-xl shadow-2xl border w-full max-w-2xl">
        <h2 className="text-2xl font-bold text-card-foreground mb-2">
          ¿Cocinás y querés vender?
        </h2>
        <p className="text-muted-foreground mb-6">
          Sé uno de los primeros en tener tu tienda virtual. Gana visibilidad,
          organiza tus pedidos y llega a más clientes que nunca. El registro es
          gratis.
        </p>
        <Button
          size="lg"
          className="w-full text-lg font-bold py-6 transition-transform transform hover:scale-105"
          onClick={handleNavigateToSellerDashboard}
        >
          ¡Quiero Vender Ahora!
        </Button>
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        ¿Solo quieres comprar? Vuelve a visitarnos pronto o{" "}
        <button onClick={handleNavigateToLogin} className="text-primary hover:underline font-medium">
          regrístrate
        </button>
        {" "} para ser el primero en enterarte de las novedades.
      </p>
    </div>
  );
}
