
"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { Utensils, ShoppingBag, Bike, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import React, { useRef, useState, useEffect } from "react";

// Componente para el botón de Ingresar
function LoginButton() {
  const cardsSectionRef = useRef<HTMLElement | null>(null);

  const handleScrollToCards = () => {
    if (!cardsSectionRef.current) {
      cardsSectionRef.current = document.getElementById('cards-section');
    }
    cardsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="absolute top-4 right-4 z-20 hidden md:block">
      <Button
        variant="ghost"
        size="sm"
        onClick={handleScrollToCards}
        className="rounded-full bg-neutral-card/50 text-white hover:bg-neutral-card/70 backdrop-blur-sm border border-neutral-border"
      >
        Ingresar
      </Button>
    </div>
  );
}

// Tarjeta de Acción 3D para Escritorio
function ActionCard3D({ icon, title, description, buttonText, onClick }: { icon: React.ReactNode, title: string, description: string, buttonText: string, onClick: () => void }) {
  return (
    <div className="card-3d">
      <div className="content-3d">
        <div className="back-3d">
          <div className="back-content-3d">
            <div className="text-primary">{icon}</div>
            <strong className="text-white text-lg font-bold">{title}</strong>
          </div>
        </div>
        <div className="front-3d">
          <div className="img-3d">
            <div className="circle-3d"></div>
            <div className="circle-3d" id="right-3d"></div>
            <div className="circle-3d" id="bottom-3d"></div>
          </div>
          <div className="front-content-3d">
            <small className="badge-3d">{title}</small>
            <div className="description-3d">
                <p className="text-sm text-white mb-4">{description}</p>
                <Button
                    onClick={onClick}
                    className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-2.5 px-4 rounded-lg transition-all duration-300 text-sm"
                >
                    {buttonText}
                </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// Tarjeta de Acción tipo Píldora para Móvil
function ActionPill({ icon, title, description, buttonText, onClick }: { icon: React.ReactNode, title: string, description: string, buttonText: string, onClick: () => void }) {
    return (
        <div className="bg-neutral-900 rounded-full shadow-xl flex items-center p-3 border border-neutral-700 animate-fade-in-blur">
            <div className="flex-grow flex items-center justify-between text-left px-2">
                 <div className="flex flex-col flex-grow">
                    <div className="flex items-center gap-2">
                        <div className="flex-shrink-0 text-orange-500 w-4 h-4 flex items-center justify-center">
                           {icon}
                        </div>
                        <h3 className="text-white font-bold text-xs truncate">{title}</h3>
                    </div>
                     <p className="text-neutral-400 text-xs mt-1 line-clamp-1">{description}</p>
                </div>
                 <div className="flex-shrink-0 ml-3">
                    <Button onClick={onClick} className="bg-orange-600 text-white font-semibold rounded-full py-2 px-3 min-w-[70px] text-xs hover:bg-orange-700 transition-colors duration-200 shadow-lg h-auto w-[80px]">
                        {buttonText}
                    </Button>
                </div>
            </div>
        </div>
    );
}

// Contenido para la sección "¿Cómo funciona?"
const HowItWorksContent = [
    {
        icon: <ShoppingBag className="w-5 h-5 text-white" />,
        title: "Para el Comprador",
        description: "Descubre y apoya a los emprendedores locales explorando una gran variedad de comidas caseras, postres y productos auténticos de tu ciudad.",
    },
    {
        icon: <Utensils className="w-5 h-5 text-white" />,
        title: "Para el Vendedor",
        description: "Convierte tu pasión en un negocio digital sin complicaciones. Crea tu tienda, sube tus platos y recibe tus ganancias de manera directa y segura.",
    },
    {
        icon: <Bike className="w-5 h-5 text-white" />,
        title: "Para el Repartidor",
        description: "Si buscas una forma flexible de generar ingresos extra, SaborLocal te conecta con pedidos cerca de tu ubicación en tiempo real.",
    },
];

const animatedTexts = [
  "Te conectamos con cocineros de toda la localidad",
  "Descubrí sabores únicos cerca tuyo",
  "Apoyá el comercio local",
  "Tu próximo plato favorito está acá"
];

const AnimatedSubtitle = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setIndex((prevIndex) => (prevIndex + 1) % animatedTexts.length);
    }, 3000); // Same duration as the CSS animation

    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="relative h-5 w-full text-center overflow-hidden">
      <span
        key={index}
        className="absolute inset-0 text-sm text-neutral-text animate-slide-and-pause"
      >
        {animatedTexts[index]}
      </span>
    </div>
  );
};


export function PantallaDeOportunidad() {
  const router = useRouter();
  const cardsRef = useRef<HTMLDivElement>(null);
  const [isCardsVisible, setCardsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setCardsVisible(entry.isIntersecting);
      },
      {
        threshold: 0.1, 
      }
    );

    const currentRef = cardsRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, []);

  const handleNavigate = (path: string) => {
    router.push(`/login?redirect=${encodeURIComponent(path)}`);
  };

  return (
    <div className="w-full bg-neutral-darkest text-white selection:bg-brand-orange/30">
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-radial from-brand-orange/5 via-neutral-darkest to-neutral-darkest -z-0"></div>

      <div className="relative z-10">
        <LoginButton />

        {/* --- VISTA DE ESCRITORIO --- */}
        <div className="hidden md:block">
          <section className="w-full h-screen flex flex-col items-center justify-center text-center px-4">
            <div className="mb-10">
              <Image
                src="/logo-dark.svg"
                alt="SaborLocal Logo"
                width={192}
                height={48}
                className="w-48 h-auto animate-fade-in-blur"
                style={{ animationDelay: '100ms' }}
                priority
              />
            </div>
            <h1 className="text-6xl font-bold mb-6 leading-tight animate-fade-in-blur whitespace-nowrap" style={{ animationDelay: '300ms' }}>
              <span className="text-white">Tu comida casera </span>
              <span className="text-brand-orange">CERCA TUYO</span>
            </h1>
            <p className="text-lg text-neutral-text max-w-2xl mx-auto animate-fade-in-blur" style={{ animationDelay: '500ms' }}>
              Te conectamos con cocineros de toda la localidad
            </p>
          </section>

          <section id="cards-section" className="h-screen flex items-center justify-center px-6">
            <div
              ref={cardsRef}
              className={cn(
                "grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto opacity-0",
                isCardsVisible && "animate-fade-in-blur"
              )}
            >
              <ActionCard3D
                icon={<ShoppingBag className="w-10 h-10" />}
                title="Quiero Comprar"
                description="Descubrí sabores únicos cerca tuyo."
                buttonText="Explorar Comidas"
                onClick={() => handleNavigate('/')}
              />
              <ActionCard3D
                icon={<Utensils className="w-10 h-10" />}
                title="Quiero Vender"
                description="Publicá tus platos y gestioná tu tienda."
                buttonText="Acceder al Panel"
                onClick={() => handleNavigate('/dashboard/vendedor')}
              />
              <ActionCard3D
                icon={<Bike className="w-10 h-10" />}
                title="Quiero Repartir"
                description="Generá ingresos en tu tiempo libre."
                buttonText="Ver Envíos Disponibles"
                onClick={() => handleNavigate('/dashboard/repartidor')}
              />
            </div>
          </section>

          <section className="h-screen flex flex-col items-center justify-center py-20 px-6 bg-neutral-darkest">
            <div className="max-w-5xl mx-auto animate-fade-in-blur">
              <h2 className="text-3xl font-bold text-center text-white mb-12">
                ¿Cómo funciona SaborLocal?
              </h2>
              <div className="space-y-10">
                {HowItWorksContent.map((item, index) => (
                  <React.Fragment key={item.title}>
                    <div className="flex gap-4 items-start">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-orange to-brand-orange-hover flex items-center justify-center flex-shrink-0">
                            {item.icon}
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                            <p className="text-neutral-text leading-relaxed">{item.description}</p>
                        </div>
                    </div>
                    {index < HowItWorksContent.length - 1 && (
                      <div className="h-px bg-gradient-to-r from-transparent via-neutral-border to-transparent" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* --- VISTA MÓVIL --- */}
        <div className="md:hidden">
            <section className="w-full min-h-screen flex flex-col justify-start pb-4">
                <div className="pt-4 flex-grow flex flex-col">
                    <div className="mb-4 flex justify-center">
                        <Image
                        src="/logo-dark.svg"
                        alt="SaborLocal Logo"
                        width={150}
                        height={40}
                        className="w-36 h-auto"
                        priority
                        />
                    </div>
                    <div className="text-center px-1.5">
                        <h1 className="text-2xl font-bold leading-tight">
                            <span className="text-white">Tu comida casera </span>
                            <span className="text-brand-orange">CERCA TUYO</span>
                        </h1>
                    </div>
                    
                    <div className="my-auto">
                      <AnimatedSubtitle />
                    </div>
                </div>

                <div className="pb-4 justify-end flex flex-col">
                    <div className="w-full max-w-md mx-auto space-y-3 px-1.5">
                        <ActionPill
                            icon={<ShoppingBag className="w-4 h-4"/>}
                            title="Quiero Comprar"
                            description="Descubrí sabores únicos."
                            buttonText="Comprar"
                            onClick={() => handleNavigate('/')}
                        />
                        <ActionPill
                            icon={<Utensils className="w-4 h-4"/>}
                            title="Quiero Vender"
                            description="Publicá tus platos."
                            buttonText="Vender"
                            onClick={() => handleNavigate('/dashboard/vendedor')}
                        />
                        <ActionPill
                            icon={<Bike className="w-4 h-4"/>}
                            title="Quiero Repartir"
                            description="Generá ingresos extra."
                            buttonText="Repartir"
                            onClick={() => handleNavigate('/dashboard/repartidor')}
                        />
                    </div>
                </div>
            </section>

            <section className="py-20 px-6 bg-neutral-darkest">
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-2xl font-bold text-center text-white mb-12">
                        ¿Cómo funciona SaborLocal?
                    </h2>
                    <div className="space-y-8">
                        {HowItWorksContent.map((item, index) => (
                           <React.Fragment key={item.title}>
                                <div className="flex gap-3 items-start">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-orange to-brand-orange-hover flex items-center justify-center flex-shrink-0 mt-1">
                                        {item.icon}
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-white mb-1">{item.title}</h3>
                                        <p className="text-xs text-neutral-text leading-relaxed">{item.description}</p>
                                    </div>
                                </div>
                            </React.Fragment>
                        ))}
                    </div>
                </div>
            </section>
        </div>

        <footer className="w-full text-center p-8 bg-neutral-darkest">
          <div className="container mx-auto text-sm text-neutral-text">
            <div className="flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-4 mb-3">
              <Link href="/legal/terminos" className="hover:text-brand-orange transition-colors">Términos y Condiciones</Link>
              <span className='hidden sm:inline text-textMuted'>•</span>
              <Link href="/legal/privacidad" className="hover:text-brand-orange transition-colors">Política de Privacidad</Link>
               <span className='hidden sm:inline text-textMuted'>•</span>
              <Link href="/legal" className="hover:text-brand-orange transition-colors">Ayuda</Link>
            </div>
            <p>&copy; 2025 SaborLocal-RC. Todos los derechos reservados.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
