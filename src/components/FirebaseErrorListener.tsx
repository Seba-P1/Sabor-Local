
'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/lib/firebase-error-handler';
import { useToast } from '@/hooks/use-toast';

export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handleError = (error: any) => {
      // Throw the error to be caught by the Next.js development overlay
      // This is only for development and will not happen in production
      if (process.env.NODE_ENV === 'development') {
        setTimeout(() => {
          throw error;
        }, 0);
      }
      
      // Also show a user-friendly toast message
      toast({
        variant: "destructive",
        title: "Error de Permiso",
        description: "No tienes permiso para realizar esta acción.",
      });
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, [toast]);

  return null;
}
