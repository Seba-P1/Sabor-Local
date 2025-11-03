
'use client';

import { Header } from "@/components/header";

export default function VendedorLayout({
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
      
      <main className="min-h-screen">
        {children}
      </main>
    </>
  );
}
