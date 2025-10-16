
'use client';

import { Header } from "@/components/header";
import { BackButton } from "@/components/back-button";

export default function VendedorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="hidden md:block">
        <Header />
      </div>
      
      <div className="md:hidden">
        <BackButton />
      </div>
      
      {/* El padding top ha sido eliminado del main y del div contenedor en la página */}
      <main className="min-h-screen">
        {children}
      </main>
    </>
  );
}
