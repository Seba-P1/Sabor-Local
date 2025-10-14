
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
      <div className="hidden md:block">
        <Header />
      </div>
      
      <div className="md:hidden">
        <BackButton />
      </div>
      
      <main className="min-h-screen bg-background">
        {children}
      </main>
    </>
  );
}
