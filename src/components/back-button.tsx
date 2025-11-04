
'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { Button } from './ui/button';

export function BackButton() {
  const router = useRouter();
  
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => router.back()}
      className="fixed top-4 left-4 z-50 h-10 w-10 p-2 rounded-full 
                 bg-transparent text-foreground
                 hover:bg-black/10 dark:hover:bg-white/10
                 active:bg-black/20 dark:active:bg-white/20
                 transition-all"
      aria-label="Volver atrás"
    >
      <ChevronLeft className="h-6 w-6" />
    </Button>
  );
}
