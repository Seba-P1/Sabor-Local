
"use client"

import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { Flame, Store, Tag, Users } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useProducts } from "@/hooks/use-products";
import { useSellers } from "@/hooks/use-sellers";
import { AuthLoader } from "@/components/auth-loader";
import type { Seller } from "@/types";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useMemo, useState } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

export default function Home() {
  const { user, loading } = useAuth();
  const { products } = useProducts();
  const { sellers } = useSellers();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const uniqueSellersWithProducts = useMemo(() => {
    if (!sellers || !products) return [];
    const productSellerIds = new Set(products.map(p => p.seller.id));
    return sellers.filter(seller => productSellerIds.has(seller.id));
  }, [sellers, products]);

  const categories = useMemo(() => {
    if (!products) return [];
    const cats = new Set(products.map(p => p.category));
    return Array.from(cats);
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!selectedCategory) {
      return products;
    }
    return products.filter(p => p.category === selectedCategory);
  }, [products, selectedCategory]);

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
      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <section className="mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 font-headline flex items-center gap-2">
            <Users className="text-primary" />
            Cocineros de Acá
          </h2>
          <ScrollArea>
             <div className="flex space-x-4 pb-4">
              {uniqueSellersWithProducts.map((seller) => (
                <Link href={`/vendedor/${seller.id}`} key={seller.id} className="group shrink-0">
                  <Card className="w-32 sm:w-40 overflow-hidden text-center transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                     <CardContent className="p-3 sm:p-4 flex flex-col items-center gap-2">
                       <Avatar className="h-16 w-16 sm:h-20 sm:w-20 ring-2 ring-primary/50 group-hover:ring-4 group-hover:ring-primary transition-all">
                         <AvatarImage src={seller.avatar} alt={seller.name} className="object-cover" />
                         <AvatarFallback>{seller.name.charAt(0)}</AvatarFallback>
                       </Avatar>
                       <p className="font-semibold truncate w-full text-sm sm:text-base">{seller.name}</p>
                     </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </section>

         <section className="mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 font-headline flex items-center gap-2">
            <Tag className="text-primary" />
            Categorías
          </h2>
           <ScrollArea>
             <div className="flex space-x-2 pb-4">
                <Button 
                    variant={selectedCategory === null ? 'default' : 'outline'}
                    onClick={() => setSelectedCategory(null)}
                    className="shrink-0"
                >
                    Todas
                </Button>
                {categories.map((category) => (
                  <Button 
                    key={category} 
                    variant={selectedCategory === category ? 'default' : 'outline'}
                    onClick={() => setSelectedCategory(category)}
                    className="shrink-0"
                  >
                    {category}
                  </Button>
                ))}
              </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </section>

        <section>
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold font-headline flex items-center gap-2">
              <Flame className="text-primary" />
              {selectedCategory ? `${selectedCategory}` : 'Productos'}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
            {filteredProducts.map((product) => (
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
