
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
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { ProductCarouselCard } from "@/components/product-carousel-card";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";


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

const categoryImages: Record<string, { src: string; hint: string }> = {
  "Pizzas": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/f90f2095-81e0-4c3e-a228-a3f28383a1f9.png", hint: "3d pizza" },
  "Hamburguesas": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/15049a4a-1123-4416-926d-2395be3e70c6.png", hint: "3d hamburger" },
  "Helados": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/1e3a1f2e-062e-4a6c-94d3-030a501e7a57.png", hint: "3d ice cream" },
  "Sándwiches": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/29b9f5f1-09a5-485a-9b43-6d04a6cb1b9b.png", hint: "3d sandwich" },
  "Postres": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/86d1a581-2244-4610-917c-6d27136d88c4.png", hint: "3d cake" },
  "Panadería": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/6a037b51-d249-4f7f-8d2a-8d1b32d16453.png", hint: "3d bread" },
  "Promociones": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/42b3b4f5-2566-4e58-9418-e3955da37e09.png", hint: "3d percent tag" },
  "Combos": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/3fc1c4a2-9f1e-4158-9c17-15a0c9e6d013.png", hint: "3d food combo" },
  "Bebidas": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/7d3635d9-f4c0-4284-8857-37e4242637a7.png", hint: "3d soda cup" },
  "Empanadas": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/3f7f8589-a20c-4340-a19f-141a02b37803.png", hint: "3d empanada" },
  "Carnes": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/a83e0c0a-01c3-4f18-9d3d-4c7b8b7e2832.png", hint: "3d steak" },
  "Papas Fritas": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/3a9a3b90-9f37-4b77-94a4-569b9b0d112d.png", hint: "3d french fries" },
  "Sushi": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/0582239d-2b36-4d40-8f9f-6e8281313e4b.png", hint: "3d sushi roll" },
  "Pastas": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/8e7f8e81-229f-4b09-a1c2-12626e254e0c.png", hint: "3d pasta bowl" },
  "Picadas": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/3c81e7d3-0545-4228-86d1-6784860f3807.png", hint: "3d cheese board" },
  "Desayunos": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/4a7f0e34-52d3-4e44-93e1-7c9808a38a9d.png", hint: "3d coffee croissant" },
  "Default": { src: "https://storage.googleapis.com/project-wl-prod-230315/images/8c15c54e-6e83-42e3-9e4a-5f8f8b8a8b8b.png", hint: "3d food plate" },
};


function CategoryButton({ category, selectedCategory, onClick }: { category: string, selectedCategory: string | null, onClick: (category: string | null) => void }) {
  const isSelected = selectedCategory === category;
  const { src, hint } = categoryImages[category] || categoryImages["Default"];

  return (
    <div className="flex flex-col items-center justify-center w-28 gap-2 shrink-0">
      <Button
        variant={isSelected ? "secondary" : "ghost"}
        onClick={() => onClick(isSelected ? null : category)}
        className="h-24 w-24 p-0 rounded-full flex items-center justify-center transition-all duration-300 hover:shadow-lg bg-transparent"
      >
        <Image
          src={src}
          alt={category}
          width={96}
          height={96}
          className="rounded-full object-cover transition-transform duration-300 group-hover:scale-110"
          data-ai-hint={hint}
        />
      </Button>
      <span className="text-xs font-medium text-center truncate w-full">{category}</span>
    </div>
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
                        <Skeleton className="h-24 w-24 rounded-full" />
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
  const { user, loading, searchQuery, setSearchQuery } = useAuth();
  const { products, isLoaded: productsLoaded } = useProducts();
  const { sellers, isLoaded: sellersLoaded } = useSellers();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const activeProducts = useMemo(() => {
    return products.filter(p => p.isActive && p.stock > 0);
  }, [products]);

  const filteredProducts = useMemo(() => {
    let results = activeProducts;

    // 1. Filter by selected category first
    if (selectedCategory) {
      results = results.filter(p => p.category === selectedCategory);
    }

    // 2. Then, filter by search query
    const query = searchQuery?.toLowerCase().trim() || '';
    if (query) {
      const searchCategories = query === 'postres' ? ['postres', 'helados', 'panadería'] : [query];
      
      results = results.filter(p => {
        const productName = p.name.toLowerCase();
        const sellerName = p.seller.name.toLowerCase();
        const categoryName = p.category.toLowerCase();
        
        return (
          productName.includes(query) ||
          sellerName.includes(query) ||
          searchCategories.some(sc => categoryName.includes(sc))
        );
      });
    }

    return results;
  }, [activeProducts, selectedCategory, searchQuery]);
  
  const uniqueSellersWithProducts = useMemo(() => {
    if (!sellers || !products) return [];
    
    // Get seller IDs from the already filtered products
    const productSellerIds = new Set(filteredProducts.map(p => p.seller.id));
    
    // Return sellers that have products in the filtered list
    return sellers.filter(seller => productSellerIds.has(seller.id));
  }, [sellers, filteredProducts, products]);

  const categories = useMemo(() => {
    return [...PREDEFINED_CATEGORIES].sort();
  }, []);
  
  const productSectionTitle = useMemo(() => {
    if (searchQuery) return `Resultados para "${searchQuery}"`;
    if (selectedCategory) return `${selectedCategory}`;
    return 'Productos en Stock';
  }, [searchQuery, selectedCategory]);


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

            {uniqueSellersWithProducts.length > 0 && !selectedCategory && !searchQuery && (
                <section>
                  <h2 className="text-xl sm:text-2xl font-bold mb-6 sm:mb-8 font-headline">
                    Cocineros de Acá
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
                    <div key={category} className="group">
                        <CategoryButton
                          category={category}
                          selectedCategory={selectedCategory}
                          onClick={(cat) => {
                            setSelectedCategory(cat);
                            if (setSearchQuery) setSearchQuery('');
                          }}
                        />
                    </div>
                  ))}
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </section>

            {filteredProducts.length > 0 ? (
                <section>
                    <div className="relative">
                        <h2 className="text-xl sm:text-2xl font-bold mb-4 font-headline">
                           {productSectionTitle}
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
                        No se encontraron productos que coincidan.
                    </p>
                    {(selectedCategory || searchQuery) && (
                        <Button variant="link" onClick={() => {
                            setSelectedCategory(null);
                            if (setSearchQuery) setSearchQuery('');
                        }}>Limpiar filtros</Button>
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
