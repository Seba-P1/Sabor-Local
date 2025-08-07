
"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { UtensilsCrossed, ShoppingBag, Bike, LogIn, ChevronRight } from "lucide-react";
import Image from "next/image";

function LoginButton() {
    const router = useRouter();
    return (
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
            <button
                onClick={() => router.push('/login')}
                className="group relative cursor-pointer"
            >
                <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 opacity-30 blur-lg transition-all duration-500 group-hover:opacity-70 group-hover:blur-xl"></div>
                <div className="relative flex h-full w-full items-center justify-center gap-2 sm:gap-3 rounded-lg bg-gradient-to-b from-gray-900 via-gray-950 to-black px-4 py-2 sm:px-6 sm:py-3 text-sm font-bold text-white border border-white/10">
                    <LogIn className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span className="text-xs sm:text-sm">Ingresar</span>
                </div>
            </button>
        </div>
    )
}

function InfoCard({ icon, title, points }: { icon: React.ReactNode, title: string, points: string[] }) {
    return (
        <div className="bg-white/5 backdrop-blur-sm p-6 rounded-lg border border-white/10 h-full transition-all duration-300 hover:-translate-y-2 hover:border-orange-500/50">
            <div className="flex items-center gap-3 mb-4">
                <div className="text-orange-400">{icon}</div>
                <h3 className="font-bold text-lg text-white">{title}</h3>
            </div>
            <ul className="space-y-3 text-sm text-gray-400">
                {points.map((point, i) => (
                    <li key={i} className="flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 mt-0.5 text-orange-500 flex-shrink-0" />
                        <span>{point}</span>
                    </li>
                ))}
            </ul>
        </div>
    )
}


export function PantallaDeOportunidad() {
  const router = useRouter();

  const handleNavigate = (path: string) => {
    router.push(`/login?redirect=${path}`);
  };

  return (
    <div className="w-full bg-gray-950 flex flex-col min-h-screen">
        <div 
          className="w-full relative flex flex-col items-center justify-center bg-cover bg-center p-4 flex-grow"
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
                <div 
                  className="absolute inset-0"
                  style={{
                    backdropFilter: 'blur(8px)',
                    maskImage: 'linear-gradient(to bottom, transparent 0%, black 25%, black 75%, transparent 100%)',
                    WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 25%, black 75%, transparent 100%)',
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

                {/* Card 1: Comprar */}
                <div className="group relative" onClick={() => handleNavigate('/')}>
                    <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 opacity-30 blur-lg transition-all duration-500 group-hover:opacity-70 group-hover:blur-xl"></div>
                    <div className="relative cursor-pointer rounded-lg bg-gradient-to-b from-gray-900 via-gray-950 to-black px-6 py-8 shadow-xl flex flex-col items-center justify-center max-w-[280px] h-[320px] mx-auto border border-white/10">
                        <div className="absolute inset-x-0 top-px h-px bg-gradient-to-r from-transparent via-rose-500 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                        <div className="absolute inset-x-0 bottom-px h-px bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                        
                        <ShoppingBag className="h-12 w-12 text-orange-500 mb-4 transition-transform group-hover:scale-110" />
                        <h2 className="text-xl font-bold font-headline mb-2 text-white">
                            Quiero Comprar
                        </h2>
                        <p className="text-gray-400 mb-6 text-sm">
                            Descubrí sabores únicos cerca tuyo.
                        </p>
                        <Button 
                            size="lg" 
                            variant="default"
                            className="w-full max-w-[200px] font-bold rounded-full shadow-lg bg-orange-500 hover:bg-orange-600 text-white transition-shadow"
                        >
                            Explorar Comidas
                        </Button>
                    </div>
                </div>

                {/* Card 2: Vender */}
                <div className="group relative" onClick={() => handleNavigate('/dashboard/vendedor')}>
                    <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 opacity-30 blur-lg transition-all duration-500 group-hover:opacity-70 group-hover:blur-xl"></div>
                    <div className="relative cursor-pointer rounded-lg bg-gradient-to-b from-gray-900 via-gray-950 to-black px-6 py-8 shadow-xl flex flex-col items-center justify-center max-w-[280px] h-[320px] mx-auto border border-white/10">
                        <div className="absolute inset-x-0 top-px h-px bg-gradient-to-r from-transparent via-rose-500 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                        <div className="absolute inset-x-0 bottom-px h-px bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>

                        <UtensilsCrossed className="h-12 w-12 text-orange-500 mb-4 transition-transform group-hover:scale-110" />
                        <h2 className="text-xl font-bold font-headline mb-2 text-white">
                            Quiero Vender
                        </h2>
                        <p className="text-gray-400 mb-6 text-sm">
                            Creá tu tienda online gratis y llegá a más clientes.
                        </p>
                        <Button 
                            size="lg" 
                            variant="default"
                            className="w-full max-w-[200px] font-bold rounded-full shadow-lg bg-orange-500 hover:bg-orange-600 text-white transition-shadow"
                        >
                            Empezar a Vender
                        </Button>
                    </div>
                </div>

                {/* Card 3: Repartidor */}
                <div className="group relative" onClick={() => handleNavigate('/dashboard/repartidor')}>
                     <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 opacity-30 blur-lg transition-all duration-500 group-hover:opacity-70 group-hover:blur-xl"></div>
                     <div className="relative cursor-pointer rounded-lg bg-gradient-to-b from-gray-900 via-gray-950 to-black px-6 py-8 shadow-xl flex flex-col items-center justify-center max-w-[280px] h-[320px] mx-auto border border-white/10">
                        <div className="absolute inset-x-0 top-px h-px bg-gradient-to-r from-transparent via-rose-500 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                        <div className="absolute inset-x-0 bottom-px h-px bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                        
                        <Bike className="h-12 w-12 text-orange-500 mb-4 transition-transform group-hover:scale-110" />
                        <h2 className="text-xl font-bold font-headline mb-2 text-white">
                            Soy Repartidor
                        </h2>
                        <p className="text-gray-400 mb-6 text-sm">
                            Ganá dinero en tu tiempo libre entregando pedidos.
                        </p>
                        <Button 
                            size="lg" 
                            variant="default"
                            className="w-full max-w-[200px] font-bold rounded-full shadow-lg bg-orange-500 hover:bg-orange-600 text-white transition-shadow"
                        >
                            Unirme al equipo
                        </Button>
                    </div>
                </div>

            </div>
          </div>
        </div>

        <section className="w-full py-16 sm:py-24 bg-gray-950/80 backdrop-blur-md flex-shrink-0">
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <InfoCard 
                        icon={<ShoppingBag className="h-7 w-7"/>}
                        title="Para el Comprador"
                        points={[
                            "Explora una variedad de productos locales, desde platos caseros hasta postres.",
                            "Paga de forma segura con Mercado Pago y elige entre envío a domicilio o retiro en local.",
                            "Califica tu experiencia para ayudar a otros miembros de la comunidad."
                        ]}
                    />
                     <InfoCard 
                        icon={<UtensilsCrossed className="h-7 w-7"/>}
                        title="Para el Vendedor"
                        points={[
                            "Crea tu tienda digital, publica productos y gestiona tu stock fácilmente.",
                            "Conecta tu cuenta de Mercado Pago para recibir tus ganancias de forma directa y segura.",
                            "Notifica a los repartidores cuando un pedido de envío está listo para despachar."
                        ]}
                    />
                     <InfoCard 
                        icon={<Bike className="h-7 w-7"/>}
                        title="Para el Repartidor"
                        points={[
                            "Activa tu disponibilidad y recibe alertas de envíos cercanos en tiempo real.",
                            "Acepta los envíos que más te convengan y gestiona tus entregas.",
                            "Gana dinero extra en tu tiempo libre y recibe calificaciones por tu servicio."
                        ]}
                    />
                </div>
            </div>
        </section>
    </div>
  );
}
