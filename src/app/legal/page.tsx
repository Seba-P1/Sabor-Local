
'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Compass, Info, Handshake, ShieldCheck, CreditCard, FileText, ArrowRight, BookUser } from "lucide-react";
import Link from "next/link";
import { type ReactNode } from "react";

interface InfoCardProps {
    href: string;
    icon: ReactNode;
    title: string;
    description: string;
}

function InfoCard({ href, icon, title, description }: InfoCardProps) {
    return (
        <Link href={href} className="group block">
            <Card className="h-full hover:border-primary transition-colors hover:shadow-lg md:hover:bg-muted/30">
                <CardHeader className="flex flex-row items-center gap-4 p-4 sm:p-5">
                    <div className="bg-primary/10 p-3 rounded-full text-primary">
                        {icon}
                    </div>
                    <div>
                        <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
                    </div>
                </CardHeader>
                <CardContent className="p-4 sm:p-5 pt-0">
                    <CardDescription className="text-xs sm:text-sm">{description}</CardDescription>
                </CardContent>
                <CardContent className="p-4 sm:p-5 pt-0">
                     <div className="flex items-center text-xs sm:text-sm text-primary font-semibold">
                        Leer más
                        <ArrowRight className="h-4 w-4 ml-1 transition-transform group-hover:translate-x-1" />
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}

export default function LegalHomePage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="text-center mb-8 sm:mb-12 pt-12 md:pt-0">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-headline mb-4">Centro de Ayuda y Legal</h1>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto">
                Encuentra toda la información que necesitas sobre el uso de SaborLocalRC, nuestras políticas y cómo operamos.
            </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <InfoCard 
                href="/legal/guia-de-uso"
                icon={<Compass className="w-5 h-5 sm:w-6 sm:h-6"/>}
                title="Guía de Uso"
                description="Aprende a comprar, vender y gestionar tus pedidos en nuestra plataforma."
            />
             <InfoCard 
                href="/legal/acerca-de"
                icon={<Info className="w-5 h-5 sm:w-6 sm:h-6"/>}
                title="Acerca de Nosotros"
                description="Conoce nuestra historia, misión y el equipo detrás de SaborLocalRC."
            />
             <InfoCard 
                href="/legal/pagos"
                icon={<CreditCard className="w-5 h-5 sm:w-6 sm:h-6"/>}
                title="Pagos con Mercado Pago"
                description="Todo sobre cómo funcionan los pagos, cobros y comisiones en la app."
            />
             <InfoCard 
                href="/legal/privacidad"
                icon={<ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6"/>}
                title="Política de Privacidad"
                description="Entérate de cómo recopilamos, usamos y protegemos tus datos personales."
            />
             <InfoCard 
                href="/legal/terminos"
                icon={<FileText className="w-5 h-5 sm:w-6 sm:h-6"/>}
                title="Términos y Condiciones"
                description="Las reglas y responsabilidades para usar SaborLocalRC de forma segura."
            />
            <InfoCard 
                href="/legal/sponsors"
                icon={<Handshake className="w-5 h-5 sm:w-6 sm:h-6"/>}
                title="Sponsors y Publicidad"
                description="Descubre a nuestros colaboradores y cómo puedes apoyar el proyecto."
            />
        </div>
    </div>
  )
}
