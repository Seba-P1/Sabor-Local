
'use client';

import { Header } from "@/components/header";
import { BackButton } from "@/components/back-button";

export default function CompradorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Ocultar header en móvil (<768px), mostrar en desktop */}
      <div className="hidden md:block">
        <Header />
      </div>
      
      {/* Botón de retorno solo en móvil (<768px) */}
      <div className="md:hidden">
        <BackButton />
      </div>
      
      <main className="min-h-screen bg-background">
        {children}
      </main>
    </>
  );
}
