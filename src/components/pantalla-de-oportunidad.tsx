
"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { UtensilsCrossed, ShoppingBag, Bike, LogIn } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

function LoginButton() {
    const router = useRouter();
    return (
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
            <button
                onClick={() => router.push('/login')}
                className="group relative cursor-pointer"
            >
                <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 opacity-30 blur-lg transition-all duration-500 group-hover:opacity-70 group-hover:blur-xl"></div>
                <div className="relative flex h-full w-full items-center justify-center gap-0 lg:gap-3 rounded-lg bg-gradient-to-b from-gray-900 via-gray-950 to-black px-2 py-2 lg:px-6 lg:py-3 text-sm font-bold text-white border border-white/10">
                    <LogIn className="h-5 w-5 lg:h-5 lg:w-5" />
                    <span className="hidden lg:inline text-xs lg:text-sm">Ingresar</span>
                </div>
            </button>
        </div>
    )
}

function InfoCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
    return (
        <div className="bg-[#111827] rounded-2xl shadow-lg shadow-black/40 p-8 transition-all transform hover:scale-105 hover:shadow-orange-500/20">
            <div className="flex items-center gap-4 mb-4">
                <div className="text-orange-500 text-3xl">{icon}</div>
                <h3 className="font-bold text-xl text-white">{title}</h3>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">{description}</p>
        </div>
    )
}

export function PantallaDeOportunidad() {
  const router = useRouter();

  const handleNavigate = (path: string) => {
    router.push(`/login?redirect=${encodeURIComponent(path)}`);
  };

  return (
    <div className="w-full bg-gray-950 flex flex-col">
      {/* Main Hero Section */}
      <div className="w-full min-h-screen relative flex flex-col">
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
            className="absolute inset-0 bg-black/70 bg-gradient-to-b from-black/80 via-black/50 to-transparent"
          ></div>
        </div>
        
        <LoginButton />
        
        <div className="container mx-auto flex flex-col items-center justify-center text-center relative z-10 flex-grow p-4">
          <div className="w-full max-w-4xl">
            <h1 className="text-4xl sm:text-6xl font-bold font-headline mb-4 text-gray-200" style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.8)' }}>
              SaborLocal – Tu comida casera, cerca tuyo
            </h1>
            <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto mb-12" style={{ textShadow: '1px 1px 4px rgba(0,0,0,0.7)' }}>
              Conectamos a cocineros de tu barrio con quienes aman la buena comida.
            </p>
          </div>

          {/* Action Cards */}
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full">
              <Card className="bg-gray-900/60 backdrop-blur-sm border-white/10 text-white p-6 rounded-lg text-center flex flex-col">
                <CardHeader>
                  <ShoppingBag className="mx-auto h-10 w-10 text-orange-500 mb-4" />
                  <CardTitle>Soy Comprador</CardTitle>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="mb-4 text-gray-300">Apoya a cocineros locales y recibí comida casera en minutos.</p>
                </CardContent>
                <CardContent>
                  <Button onClick={() => handleNavigate('/')} className="w-full bg-orange-500 hover:bg-orange-600">Explorar Productos</Button>
                </CardContent>
              </Card>
              <Card className="bg-gray-900/60 backdrop-blur-sm border-white/10 text-white p-6 rounded-lg text-center flex flex-col">
                <CardHeader>
                  <UtensilsCrossed className="mx-auto h-10 w-10 text-orange-500 mb-4" />
                  <CardTitle>Soy Vendedor</CardTitle>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="mb-4 text-gray-300">Abrí tu tienda gratis y empezá a cobrar hoy mismo con Mercado Pago.</p>
                </CardContent>
                 <CardContent>
                  <Button onClick={() => handleNavigate('/dashboard/vendedor')} className="w-full bg-orange-500 hover:bg-orange-600">Acceder al Panel</Button>
                </CardContent>
              </Card>
              <Card className="bg-gray-900/60 backdrop-blur-sm border-white/10 text-white p-6 rounded-lg text-center flex flex-col">
                <CardHeader>
                  <Bike className="mx-auto h-10 w-10 text-orange-500 mb-4" />
                  <CardTitle>Soy Repartidor</CardTitle>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="mb-4 text-gray-300">Elegí tus horarios, entregá pedidos y ganá en tu tiempo libre.</p>
                </CardContent>
                 <CardContent>
                  <Button onClick={() => handleNavigate('/dashboard/repartidor')} className="w-full bg-orange-500 hover:bg-orange-600">Ver Envíos Disponibles</Button>
                </CardContent>
              </Card>
            </div>
        </div>
      </div>

      {/* Informational Section */}
      <section className="w-full min-h-screen flex flex-col justify-center bg-[#0f172a] py-20">
        <div className="container mx-auto px-6 max-w-7xl">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <InfoCard 
                    icon={<ShoppingBag />}
                    title="Para el Comprador"
                    description="Descubre y apoya a los emprendedores locales explorando una gran variedad de comidas caseras, postres y productos auténticos de tu ciudad. Compra de manera segura con Mercado Pago y elige la forma de entrega que prefieras: a domicilio o retirando en el local. Además, podés dejar reseñas y calificaciones que ayudan a otros vecinos a elegir mejor y fortalecen la confianza dentro de la comunidad."
                />
                 <InfoCard 
                    icon={<UtensilsCrossed />}
                    title="Para el Vendedor"
                    description="Convierte tu pasión en un negocio digital sin complicaciones. Con SaborLocal-RC podés crear tu propia tienda online en minutos, subir fotos de tus platos, gestionar tu stock y mantener todo bajo control. Conectá tu cuenta de Mercado Pago y recibí tus ganancias de manera directa y segura. Además, vas a poder avisar fácilmente a los repartidores cuando un pedido esté listo para enviar, optimizando tus tiempos y mejorando tu servicio."
                />
                 <InfoCard 
                    icon={<Bike />}
                    title="Para el Repartidor"
                    description="Si buscás una forma flexible de generar ingresos extra, SaborLocal te conecta con pedidos cerca de tu ubicación en tiempo real. Activá tu disponibilidad, elegí los envíos que mejor se adapten a vos y gestioná tus entregas de manera sencilla desde la app. Gana dinero en tu tiempo libre y recibí calificaciones positivas por tu buen servicio, construyendo tu propia reputación como repartidor de confianza."
                />
            </div>
        </div>
      </section>

      {/* Footer integrado */}
       <footer className="w-full text-center p-6 bg-[#0f172a]">
          <div className="container mx-auto text-sm text-gray-400">
          <div className="flex justify-center items-center gap-4 mb-2">
              <Link href="/legal/terminos" className="hover:text-orange-500 transition-colors">Términos y Condiciones</Link>
              <span className='text-gray-600'>•</span>
              <Link href="/legal/privacidad" className="hover:text-orange-500 transition-colors">Política de Privacidad</Link>
              <span className='text-gray-600'>•</span>
              <Link href="/legal" className="hover:text-orange-500 transition-colors">Ayuda</Link>
          </div>
          <p>&copy; 2025 SaborLocal-RC. Todos los derechos reservados.</p>
          </div>
      </footer>
    </div>
  );
}
