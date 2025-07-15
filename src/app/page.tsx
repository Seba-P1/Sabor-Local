
"use client"

import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { Flame, Store } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useProducts } from "@/hooks/use-products";
import { AuthLoader } from "@/components/auth-loader";
import type { Seller } from "@/types";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { useMemo } from "react";

export default function Home() {
  const { user, loading } = useAuth();
  const { products } = useProducts();

  const uniqueSellers = useMemo(() => {
    if (!products) return [];
    const sellersMap = new Map<string, Seller>();
    products.forEach(product => {
        if (!sellersMap.has(product.seller.id)) {
            sellersMap.set(product.seller.id, product.seller);
        }
    });
    return Array.from(sellersMap.values());
  }, [products]);

  if (loading) {
      return <AuthLoader />;
  }

  if (!user) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-grow">
          <PantallaDeOportunidad />
        </main>
        <footer className="bg-muted/50 text-muted-foreground text-center p-6">
          <p>&copy; 2024 SaborLocalRC. Todos los derechos reservados.</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section className="mb-12">
          <h2 className="text-3xl font-bold mb-4 font-headline flex items-center gap-2">
            <Store className="text-primary" />
            Nuestros Vendedores
          </h2>
           <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {uniqueSellers.map((seller) => (
              <Link href={`/vendedor/${seller.id}`} key={seller.id} className="group">
                <Card className="overflow-hidden text-center transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                   <CardContent className="p-4 flex flex-col items-center gap-2">
                     <Avatar className="h-20 w-20 ring-2 ring-primary/50 group-hover:ring-4 group-hover:ring-primary transition-all">
                       <AvatarImage src={seller.avatar} alt={seller.name} />
                       <AvatarFallback>{seller.name.charAt(0)}</AvatarFallback>
                     </Avatar>
                     <p className="font-semibold truncate w-full">{seller.name}</p>
                   </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-3xl font-bold mb-8 font-headline flex items-center gap-2">
            <Flame className="text-primary" />
            Productos Destacados
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </main>
      <footer className="bg-muted/50 text-muted-foreground text-center p-6 mt-12">
        <p>&copy; 2024 SaborLocalRC. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
