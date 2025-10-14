'use client';

import { BackButton } from "@/components/back-button";
import { Header } from "@/components/header";

export default function MisDireccionesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Header oculto en móvil, visible en desktop */}
      <div className="hidden md:block">
        <Header />
      </div>

      {/* BackButton visible en móvil, oculto en desktop */}
      <div className="md:hidden">
        <BackButton />
      </div>

      {/* Contenido principal */}
      <main className="min-h-screen bg-background">
        {children}
      </main>
    </>
  );
}
