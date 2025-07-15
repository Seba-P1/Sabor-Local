
"use client";

import type { ReactNode } from "react";
import { createContext, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { AuthContextType } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame } from "lucide-react";

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
});

const FullscreenLoader = () => (
    <div className="flex flex-col min-h-screen">
       <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center space-x-2 sm:space-x-4 px-4">
            <Flame className="h-8 w-8 text-primary" />
            <span className="font-bold text-xl font-headline hidden sm:inline-block">
                SaborLocalRC
            </span>
            <div className="flex-1 flex justify-center px-2 sm:px-4">
                <Skeleton className="h-10 w-full max-w-md rounded-full" />
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
                <Skeleton className="h-9 w-9 rounded-full" />
                <Skeleton className="h-9 w-9 rounded-full" />
            </div>
        </div>
       </header>
       <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-12">
                <Skeleton className="h-9 w-64 mb-4" />
                <div className="flex flex-wrap gap-3">
                    {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-28 rounded-full" />)}
                </div>
            </div>
            <div>
                 <Skeleton className="h-9 w-56 mb-8" />
                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="space-y-2">
                           <Skeleton className="aspect-[4/3] w-full" />
                           <Skeleton className="h-6 w-3/4" />
                           <Skeleton className="h-5 w-1/2" />
                           <Skeleton className="h-10 w-full" />
                        </div>
                    ))}
                 </div>
            </div>
       </main>
    </div>
);


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        setUser(user);
        setLoading(false);
      });
      return () => unsubscribe();
    } else {
      // Si Firebase no está configurado, dejamos de cargar para mostrar el mensaje de error.
      setLoading(false);
    }
  }, []);

  if (loading) {
    return <FullscreenLoader />;
  }

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
