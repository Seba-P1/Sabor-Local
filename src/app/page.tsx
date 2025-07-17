
"use client"

import { Header } from "@/components/header";
import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { useAuth } from "@/hooks/use-auth";
import { useProducts } from "@/hooks/use-products";
import { useSellers } from "@/hooks/use-sellers";
import { AuthLoader } from "@/components/auth-loader";
import type { Seller, Product } from "@/types";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useMemo, useState, useEffect } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";
import { Pizza, IceCream, Sandwich, CakeSlice, ShoppingBasket, Beer, Star, Tag, Utensils, Coffee } from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { ProductCarouselCard } from "@/components/product-carousel-card";

const categoryIcons: { [key: string]: React.ElementType } = {
  "Pizzas": Pizza,
  "Hamburguesas": Utensils,
  "Helados": IceCream,
  "Sándwiches": Sandwich,
  "Postres": CakeSlice,
  "Promociones": Tag,
  "Combos": ShoppingBasket,
  "Bebidas": Beer,
  "Empanadas": Utensils,
  "Carnes": Utensils,
  "Papas Fritas": Utensils,
  "Panadería": CakeSlice,
  "Sushi": Utensils,
  "Pastas": Utensils,
  "Picadas": Utensils,
  "Desayunos": Coffee,
  "default": Utensils
};

function SellerCard({ seller }: { seller: Seller }) {
  return (
    <Link href={`/vendedor/${seller.id}`} className="group block">
      <Card className="overflow-hidden transition-all duration-300 hover:shadow-xl">
        <div className="flex">
          <div className="relative h-32 w-32 flex-shrink-0">
            <Image
              src={seller.avatar}
              alt={seller.name}
              fill
              className="object-cover"
            />
          </div>
          <div className="p-4 flex flex-col justify-between flex-grow">
            <div>
              <h3 className="font-bold text-lg">{seller.name}</h3>
              <p className="text-sm text-muted-foreground capitalize">{seller.sellerType}</p>
            </div>
            <div className="mt-4 flex justify-end">
              <Button size="sm" variant="destructive" className="bg-red-500 hover:bg-red-600">Ver productos</Button>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function CategoryButton({ category, selectedCategory, onClick }: { category: string, selectedCategory: string | null, onClick: (category: string | null) => void }) {
  const Icon = categoryIcons[category] || categoryIcons.default;
  const isSelected = selectedCategory === category;
  return (
    <Button
      variant={isSelected ? "secondary" : "ghost"}
      onClick={() => onClick(isSelected ? null : category)}
      className="flex flex-col items-center justify-center h-24 w-24 p-2 gap-2 rounded-lg shrink-0"
    >
      <div className={`flex items-center justify-center h-12 w-12 rounded-full ${isSelected ? 'bg-primary/20' : 'bg-muted'}`}>
        <Icon className={`h-6 w-6 ${isSelected ? 'text-primary' : 'text-foreground'}`} />
      </div>
      <span className="text-xs font-medium truncate">{category}</span>
    </Button>
  );
}

const HomeSkeleton = () => (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <section className="mb-8 sm:mb-12">
            <Skeleton className="h-8 w-64 mb-6" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[...Array(4)].map((_, i) => (
                    <Card key={i} className="flex">
                        <Skeleton className="h-32 w-32" />
                        <div className="p-4 flex flex-col justify-between flex-grow space-y-2">
                            <Skeleton className="h-6 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                            <div className="flex justify-end pt-4">
                                <Skeleton className="h-9 w-24" />
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        </section>
        <section className="mb-8 sm:mb-12">
            <Skeleton className="h-8 w-48 mb-4" />
            <div className="flex space-x-4 pb-4">
                {[...Array(6)].map((_, i) => (
                    <div key={i} className="flex flex-col items-center gap-2">
                        <Skeleton className="h-16 w-16 rounded-full" />
                        <Skeleton className="h-4 w-16" />
                    </div>
                ))}
            </div>
        </section>
        <section>
            <Skeleton className="h-8 w-64 mb-6" />
             <div className="flex space-x-4">
                {[...Array(3)].map((_,i) => (
                    <div key={i} className="w-full md:w-1/2 lg:w-1/3">
                        <Skeleton className="aspect-video w-full mb-3 rounded-lg" />
                        <div className="flex items-start gap-3">
                            <Skeleton className="h-8 w-8 rounded-full" />
                            <div className="flex-grow min-w-0 space-y-2">
                                <Skeleton className="h-4 w-3/4" />
                                <Skeleton className="h-4 w-1/2" />
                            </div>
                        </div>
                    </div>
                ))}
             </div>
        </section>
    </div>
);


export default function Home() {
  const { user, loading, searchQuery } = useAuth();
  const { products, isLoaded: productsLoaded } = useProducts();
  const { sellers, isLoaded: sellersLoaded } = useSellers();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    return products
      .filter(p => p.isActive && p.stock > 0)
      .filter(p => !selectedCategory || p.category === selectedCategory)
      .filter(p => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query) ||
          p.seller.name.toLowerCase().includes(query)
        );
      });
  }, [products, selectedCategory, searchQuery]);

  const uniqueSellersWithProducts = useMemo(() => {
    if (!sellers || !products) return [];
    
    const productSellerIds = new Set(filteredProducts.map(p => p.seller.id));
    
    return sellers.filter(seller => productSellerIds.has(seller.id));
  }, [sellers, products, filteredProducts]);

  const categories = useMemo(() => {
    if (!products) return [];
    const cats = new Set(products.filter(p => p.isActive).map(p => p.category));
    return Array.from(cats).sort();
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
      <main className="flex-grow">
        {!productsLoaded || !sellersLoaded ? (
          <HomeSkeleton />
        ) : (
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-12">

            {uniqueSellersWithProducts.length > 0 && (
                <section>
                  <h2 className="text-xl sm:text-2xl font-bold mb-6 sm:mb-8 font-headline">
                    {selectedCategory ? `Vendedores de ${selectedCategory}` : (searchQuery ? `Resultados para "${searchQuery}"` : 'Cocineros de Acá')}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {uniqueSellersWithProducts.map((seller) => (
                      <SellerCard key={seller.id} seller={seller} />
                    ))}
                  </div>
                </section>
            )}
            
            <section>
              <h2 className="text-xl sm:text-2xl font-bold mb-4 font-headline">
                Categorías
              </h2>
              <ScrollArea>
                <div className="flex space-x-4 pb-4">
                  {categories.map((category) => (
                    <CategoryButton
                      key={category}
                      category={category}
                      selectedCategory={selectedCategory}
                      onClick={setSelectedCategory}
                    />
                  ))}
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </section>

            {filteredProducts.length > 0 ? (
                <section>
                    <div className="relative">
                        <h2 className="text-xl sm:text-2xl font-bold mb-4 font-headline">
                           {selectedCategory ? `${selectedCategory} en Stock` : (searchQuery ? `Productos encontrados` : 'Productos en Stock')}
                        </h2>
                        <Carousel
                            opts={{
                                align: "start",
                            }}
                            className="w-full"
                        >
                            <CarouselContent>
                                {filteredProducts.map((product) => (
                                    <CarouselItem key={product.id} className="md:basis-1/2 lg:basis-1/3">
                                        <ProductCarouselCard product={product} />
                                    </CarouselItem>
                                ))}
                            </CarouselContent>
                            <CarouselPrevious />
                            <CarouselNext />
                        </Carousel>
                    </div>
                </section>
            ) : (
                 <div className="text-center py-10">
                    <p className="text-muted-foreground">
                        {searchQuery ? `No se encontraron resultados para "${searchQuery}"` : "No hay productos disponibles en esta categoría."}
                    </p>
                    {searchQuery && (
                        <Button variant="link" onClick={() => setSelectedCategory(null)}>Limpiar búsqueda</Button>
                    )}
                 </div>
            )}

          </div>
        )}
      </main>
      <footer className="bg-muted/50 text-muted-foreground text-center p-6 mt-12">
        <p>&copy; 2024 SaborLocalRC. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
