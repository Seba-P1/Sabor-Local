
"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { UtensilsCrossed, ShoppingBag, Bike, LogIn } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

function LoginButton() {
    const router = useRouter();
    return (
        <div className="absolute top-4 right-4 z-20">
             <Button 
                variant="ghost" 
                size="sm"
                onClick={() => router.push('/login')}
                className="rounded-full bg-slate-800/50 text-slate-100 hover:bg-slate-700/70 backdrop-blur-sm border border-slate-700"
            >
                <LogIn className="w-4 h-4 mr-2" />
                Ingresar
            </Button>
        </div>
    )
}

function InfoCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
    return (
        <div className="bg-surface rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-4 mb-4">
                <div className="text-primary">{icon}</div>
                <h3 className="font-bold text-lg sm:text-xl text-textPrimary">{title}</h3>
            </div>
            <p className="text-textSecondary text-sm sm:text-base leading-relaxed">{description}</p>
        </div>
    )
}

function ActionCard({ icon, title, description, buttonText, onClick }: { icon: React.ReactNode, title: string, description: string, buttonText: string, onClick: () => void }) {
    return (
        <div className="w-full bg-surface border border-surfaceLight/30 rounded-2xl p-6 md:p-8 text-center flex flex-col items-center transition-transform transform hover:scale-[1.02] hover:shadow-2xl hover:shadow-primary/10">
            <div className="text-primary mb-5">{icon}</div>
            <h3 className="text-2xl md:text-2xl font-bold text-textPrimary mb-3">{title}</h3>
            <p className="text-base text-textSecondary leading-relaxed mb-6 flex-grow max-w-[280px]">{description}</p>
            <Button 
                onClick={onClick} 
                className="w-full max-w-[280px] h-[52px] text-base font-semibold bg-primary hover:bg-primaryHover rounded-xl shadow-[0_4px_12px_rgba(255,107,53,0.25)] transition-all duration-300 ease-in-out hover:shadow-lg hover:shadow-primary/40 hover:-translate-y-0.5 active:scale-98"
            >
                {buttonText}
            </Button>
        </div>
    );
}

export function PantallaDeOportunidad() {
  const router = useRouter();

  const handleNavigate = (path: string) => {
    router.push(`/login?redirect=${encodeURIComponent(path)}`);
  };

  return (
    <div className="w-full bg-background text-textPrimary selection:bg-primary/30">
      
      {/* Background radial gradient */}
      <div className="absolute top-0 left-0 w-full h-screen bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(255,107,53,0.1),rgba(255,255,255,0))] -z-0"></div>

      {/* Main Container */}
      <div className="relative z-10">

        <LoginButton />

        {/* Hero Section */}
        <section className="w-full min-h-[40vh] flex flex-col items-center justify-center text-center px-5 pt-12 pb-8">
            <Image src="/logo-dark1.png" alt="SaborLocal Logo" width={200} height={50} className="max-w-[150px] h-auto mb-6" />
            <h1 className="text-3xl md:text-5xl font-bold font-headline mb-4 max-w-[90%] leading-tight text-textPrimary">
                Tu comida casera, <span className="text-primary">cerca tuyo</span>
            </h1>
            <p className="text-base md:text-xl text-textSecondary max-w-[90%] md:max-w-3xl mx-auto leading-relaxed">
                Conectamos a cocineros de tu barrio con quienes aman la buena comida.
            </p>
        </section>

        {/* Action Cards Section */}
        <section className="px-5 pb-12">
            <div className="container mx-auto flex flex-col md:grid md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 max-w-6xl">
                <ActionCard 
                    icon={<ShoppingBag className="w-12 h-12" />}
                    title="Quiero Comprar"
                    description="Descubrí sabores únicos cerca tuyo."
                    buttonText="Explorar Comidas"
                    onClick={() => handleNavigate('/')}
                />
                <ActionCard 
                    icon={<UtensilsCrossed className="w-12 h-12" />}
                    title="Quiero Vender"
                    description="Publicá tus platos y gestioná tu tienda."
                    buttonText="Acceder al Panel"
                    onClick={() => handleNavigate('/dashboard/vendedor')}
                />
                <ActionCard 
                    icon={<Bike className="w-12 h-12" />}
                    title="Quiero Repartir"
                    description="Generá ingresos en tu tiempo libre."
                    buttonText="Ver Envíos Disponibles"
                    onClick={() => handleNavigate('/dashboard/repartidor')}
                />
            </div>
        </section>

        {/* Informational Section */}
        <section className="w-full bg-background border-t border-b border-surfaceLight/30 py-12 md:py-24">
            <div className="container mx-auto px-5 max-w-7xl">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
                    <InfoCard 
                        icon={<ShoppingBag className="w-8 h-8" />}
                        title="Para el Comprador"
                        description="Descubre y apoya a los emprendedores locales. Explora una gran variedad de comidas, postres y productos auténticos. Compra de manera segura con Mercado Pago y elige la forma de entrega que prefieras."
                    />
                    <InfoCard 
                        icon={<UtensilsCrossed className="w-8 h-8" />}
                        title="Para el Vendedor"
                        description="Convierte tu pasión en un negocio digital. Crea tu tienda online, sube fotos de tus platos y gestiona tu stock. Conecta tu cuenta de Mercado Pago y recibe tus ganancias de manera directa y segura."
                    />
                    <InfoCard 
                        icon={<Bike className="w-8 h-8" />}
                        title="Para el Repartidor"
                        description="Si buscas una forma flexible de generar ingresos, SaborLocal te conecta con pedidos cerca de tu ubicación. Elige los envíos que mejor se adapten a vos y gestiona tus entregas de manera sencilla."
                    />
                </div>
            </div>
        </section>

        {/* Footer */}
        <footer className="w-full text-center p-8 bg-background">
            <div className="container mx-auto text-sm text-textSecondary">
                <div className="flex justify-center items-center gap-4 mb-3">
                    <Link href="/legal/terminos" className="hover:text-primary transition-colors">Términos y Condiciones</Link>
                    <span className='text-textMuted'>•</span>
                    <Link href="/legal/privacidad" className="hover:text-primary transition-colors">Política de Privacidad</Link>
                    <span className='text-textMuted'>•</span>
                    <Link href="/legal" className="hover:text-primary transition-colors">Ayuda</Link>
                </div>
                <p>&copy; 2025 SaborLocal-RC. Todos los derechos reservados.</p>
            </div>
        </footer>
      </div>
    </div>
  );
}

    