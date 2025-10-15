
"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { Utensils, ShoppingBag, Bike, LogIn } from "lucide-react";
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
                className="rounded-full bg-neutral-card/50 text-white hover:bg-neutral-card/70 backdrop-blur-sm border border-neutral-border"
            >
                <LogIn className="w-4 h-4 mr-2" />
                Ingresar
            </Button>
        </div>
    )
}

function ActionCard({ icon, title, description, buttonText, onClick }: { icon: React.ReactNode, title: string, description: string, buttonText: string, onClick: () => void }) {
    return (
        <div className="bg-neutral-dark rounded-xl p-6 flex flex-col items-center text-center min-h-[280px] max-w-[360px] mx-auto transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-orange-500/10 h-full">
            <div className="text-brand-orange mb-4">{icon}</div>
            <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
            <p className="text-sm text-neutral-text mb-4 flex-grow">{description}</p>
            <Button 
                onClick={onClick} 
                className="w-full bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold py-2.5 px-4 rounded-lg transition-all duration-300 text-sm"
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

        <section className="w-full min-h-[40vh] flex flex-col items-center justify-center text-center px-4 pt-12 pb-8 md:pt-16">
            <div className="mb-10 flex justify-center">
              <Image 
                src="/logo-dark.svg" 
                alt="SaborLocal Logo"
                width={192}
                height={48}
                className="w-40 md:w-48 h-auto"
                priority
              />
            </div>
            
            <h1 className="text-4xl md:text-5xl font-bold mb-6 px-4 leading-tight">
              <span className="text-white">Tu comida casera,</span>
              <br className="md:hidden" />
              <span className="text-brand-orange"> cerca tuyo</span>
            </h1>

            <p className="text-base md:text-lg text-neutral-text max-w-2xl mx-auto px-4 mb-12">
              Conectamos a cocineros de tu barrio con quienes aman la buena comida.
            </p>
        </section>

        <section className="py-12 px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
              <ActionCard 
                  icon={<ShoppingBag className="w-10 h-10" />}
                  title="Quiero Comprar"
                  description="Descubrí sabores únicos cerca tuyo."
                  buttonText="Explorar Comidas"
                  onClick={() => handleNavigate('/')}
              />
              <ActionCard 
                  icon={<Utensils className="w-10 h-10" />}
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

        <section className="py-20 px-6 bg-neutral-darkest">
            <div className="max-w-5xl mx-auto">
                <h2 className="text-2xl md:text-3xl font-bold text-center text-white mb-12">
                    ¿Cómo funciona SaborLocal?
                </h2>
                <div className="space-y-10">
                    <div className="flex gap-4 items-start">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-orange to-brand-orange-hover flex items-center justify-center flex-shrink-0">
                            <ShoppingBag className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">Para el Comprador</h3>
                            <p className="text-neutral-text leading-relaxed">
                                Descubre y apoya a los emprendedores locales explorando una gran variedad de comidas caseras, postres y productos auténticos de tu ciudad. Compra de manera segura con Mercado Pago y elige la forma de entrega que prefieras.
                            </p>
                        </div>
                    </div>
                    <div className="h-px bg-gradient-to-r from-transparent via-neutral-border to-transparent" />
                    <div className="flex gap-4 items-start">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-orange to-brand-orange-hover flex items-center justify-center flex-shrink-0">
                            <Utensils className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">Para el Vendedor</h3>
                            <p className="text-neutral-text leading-relaxed">
                                Convierte tu pasión en un negocio digital sin complicaciones. Con SaborLocal-RC podés crear tu propia tienda online en minutos, subir fotos de tus platos, gestionar tu stock y mantener todo bajo control. Conecta tu cuenta de Mercado Pago y recibe tus ganancias de manera directa y segura.
                            </p>
                        </div>
                    </div>
                    <div className="h-px bg-gradient-to-r from-transparent via-neutral-border to-transparent" />
                    <div className="flex gap-4 items-start">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-orange to-brand-orange-hover flex items-center justify-center flex-shrink-0">
                            <Bike className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">Para el Repartidor</h3>
                            <p className="text-neutral-text leading-relaxed">
                                Si buscas una forma flexible de generar ingresos extra, SaborLocal te conecta con pedidos cerca de tu ubicación en tiempo real. Activa tu disponibilidad, elige los envíos que mejor se adapten a vos y gestiona tus entregas de manera sencilla desde la app.
                            </p>
                        </div>
                    </div>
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

    