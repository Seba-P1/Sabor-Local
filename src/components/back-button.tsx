
'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';

export function BackButton() {
  const router = useRouter();
  
  return (
    <button
      onClick={() => router.back()}
      className="fixed top-4 left-4 z-50 flex h-10 w-10 items-center justify-center 
                 bg-background/80 backdrop-blur-sm rounded-full 
                 shadow-lg hover:bg-background/100 
                 transition-all active:scale-95"
      aria-label="Volver atrás"
    >
      <ChevronLeft className="h-6 w-6 text-foreground" />
    </button>
  );
}

    