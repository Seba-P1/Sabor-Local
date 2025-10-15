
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
                className="rounded-full bg-neutral-dark/50 text-white hover:bg-neutral-card/70 backdrop-blur-sm border border-neutral-border"
            >
                <LogIn className="w-4 h-4 mr-2" />
                Ingresar
            </Button>
        </div>
    )
}

function InfoCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
    return (
        <div className="bg-neutral-dark rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-4 mb-4">
                <div className="text-brand-orange">{icon}</div>
                <h3 className="font-bold text-lg sm:text-xl text-white">{title}</h3>
            </div>
            <p className="text-neutral-text text-sm sm:text-base leading-relaxed">{description}</p>
        </div>
    )
}

function ActionCard({ icon, title, description, buttonText, onClick }: { icon: React.ReactNode, title: string, description: string, buttonText: string, onClick: () => void }) {
    return (
        <div className="bg-[#1a1a1a] rounded-xl p-6 flex flex-col items-center text-center min-h-[280px] max-w-[360px] mx-auto transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-orange-500/10">
            <div className="text-brand-orange mb-4">{icon}</div>
            <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
            <p className="text-sm text-[#a1a1a1] mb-4 flex-grow">{description}</p>
            <Button 
                onClick={onClick} 
                className="w-full bg-[#ff6b35] hover:bg-[#ff8555] text-white font-semibold py-2.5 px-4 rounded-lg transition-all duration-300 text-sm"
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
    <div className="w-full bg-neutral-darkest text-white selection:bg-brand-orange/30">
      
      <div className="absolute top-0 left-0 w-full h-screen bg-gradient-radial from-brand-orange/5 via-neutral-darkest to-neutral-darkest -z-0"></div>

      <div className="relative z-10">

        <LoginButton />

        <section className="w-full min-h-[40vh] flex flex-col items-center justify-center text-center px-5 pt-12 pb-8 md:pt-16">
           <div className="relative inline-flex items-center justify-center p-8 mb-6">
              <div className="absolute inset-0 -m-12 bg-gradient-radial from-black via-black/90 to-transparent blur-3xl" />
              <div className="absolute inset-0 -m-20 bg-gradient-radial from-black/50 via-black/30 to-transparent blur-[100px]" />
              <Image 
                src="/logo-dark1.png" 
                alt="SaborLocal Logo" 
                width={200}
                height={50}
                className="relative z-10 h-auto max-w-[150px] md:max-w-[200px]"
                style={{
                  filter: 'drop-shadow(0 0 40px rgba(0, 0, 0, 0.8))',
                }}
              />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold font-headline mb-4 max-w-[90%] leading-tight text-textPrimary">
                Tu comida casera, <span className="text-brand-orange">cerca tuyo</span>
            </h1>
            <p className="text-base md:text-xl text-textSecondary max-w-[90%] md:max-w-3xl mx-auto leading-relaxed">
                Conectamos a cocineros de tu barrio con quienes aman la buena comida.
            </p>
        </section>

        <section className="px-4 md:px-8 lg:px-12 py-12">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-6 max-w-6xl mx-auto px-6">
                <ActionCard 
                    icon={<ShoppingBag className="w-10 h-10" />}
                    title="Quiero Comprar"
                    description="Descubrí sabores únicos cerca tuyo."
                    buttonText="Explorar Comidas"
                    onClick={() => handleNavigate('/')}
                />
                <ActionCard 
                    icon={<UtensilsCrossed className="w-10 h-10" />}
                    title="Quiero Vender"
                    description="Publicá tus platos y gestioná tu tienda."
                    buttonText="Acceder al Panel"
                    onClick={() => handleNavigate('/dashboard/vendedor')}
                />
                <ActionCard 
                    icon={<Bike className="w-10 h-10" />}
                    title="Quiero Repartir"
                    description="Generá ingresos en tu tiempo libre."
                    buttonText="Ver Envíos Disponibles"
                    onClick={() => handleNavigate('/dashboard/repartidor')}
                />
            </div>
        </section>

        <section className="w-full bg-neutral-dark border-t border-b border-neutral-border/30 py-12 md:py-24">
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

        <footer className="w-full text-center p-8 bg-neutral-darkest">
            <div className="container mx-auto text-sm text-neutral-text">
                <div className="flex justify-center items-center gap-4 mb-3">
                    <Link href="/legal/terminos" className="hover:text-brand-orange transition-colors">Términos y Condiciones</Link>
                    <span className='text-textMuted'>•</span>
                    <Link href="/legal/privacidad" className="hover:text-brand-orange transition-colors">Política de Privacidad</Link>
                    <span className='text-textMuted'>•</span>
                    <Link href="/legal" className="hover:text-brand-orange transition-colors">Ayuda</Link>
                </div>
                <p>&copy; 2025 SaborLocal-RC. Todos los derechos reservados.</p>
            </div>
        </footer>
      </div>
    </div>
  );
}
