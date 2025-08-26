

"use client"

import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { useAuth } from "@/hooks/use-auth";
import { ProductProvider, useProducts } from "@/context/product-context";
import { AuthLoader } from "@/components/auth-loader";
import type { Seller } from "@/types";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useMemo, useState, useEffect } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { initMercadoPago } from '@mercadopago/sdk-react';
import { ProductCard } from "@/components/product-card";
import { Header } from "@/components/header";
import { Loader2 } from "lucide-react";

function HomePageContent() {
  const { 
    products, 
    loadingInitial,
    isLoadingMore,
    hasMore,
    fetchMoreProducts,
    fetchInitialProducts
  } = useProducts();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Efecto para volver a cargar productos cuando los filtros cambian.
  // Se usa un `useEffect` para reaccionar a los cambios en los filtros de la UI.
  useEffect(() => {
    console.log("[HomePage] Filters changed, triggering refetch.", { searchQuery, selectedCategory });
    // Llama a la función del contexto para reiniciar la carga con los nuevos filtros.
    fetchInitialProducts({ searchQuery, category: selectedCategory });
  }, [searchQuery, selectedCategory, fetchInitialProducts]);


  const sellersWithProducts = useMemo(() => {
    const sellersMap = new Map<string, Seller>();
    products.forEach(p => {
        if (p.seller && !sellersMap.has(p.seller.id)) {
            sellersMap.set(p.seller.id, p.seller);
        }
    });
    return Array.from(sellersMap.values());
  }, [products]);
  
  useEffect(() => {
    const mpKey = process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY;
    if (mpKey) {
      initMercadoPago(mpKey, { locale: 'es-AR' });
    }
  }, []);
  
  const productSectionTitle = useMemo(() => {
    if (searchQuery) return `Resultados para "${searchQuery}"`;
    if (selectedCategory) return `${selectedCategory}`;
    return 'Productos Destacados';
  }, [searchQuery, selectedCategory]);

  // Esqueleto de Carga
  if (loadingInitial) {
      return (
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
              <section className="mb-8 sm:mb-12">
                  <Skeleton className="h-8 w-64 mb-6" />
                  <div className="flex space-x-6 pb-4">
                      {[...Array(4)].map((_, i) => (
                          <Skeleton key={i} className="h-24 w-[260px] rounded-xl" />
                      ))}
                  </div>
              </section>
              <section className="mb-8 sm:mb-12">
                  <Skeleton className="h-8 w-48 mb-4" />
                  <div className="flex space-x-4 pb-4">
                      {[...Array(6)].map((_, i) => (
                          <div key={i} className="flex flex-col items-center gap-2">
                              <Skeleton className="h-10 w-24 rounded-full" />
                          </div>
                      ))}
                  </div>
              </section>
              <section>
                  <Skeleton className="h-8 w-64 mb-6" />
                  <div className="flex flex-col gap-6">
                      {[...Array(3)].map((_,i) => (
                          <Skeleton key={i} className="h-48 w-full rounded-xl" />
                      ))}
                  </div>
              </section>
          </div>
      );
  }

  // Contenido principal
  return (
    <>
      <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} /> 
      <main>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-12">
          {products.length > 0 ? (
            <>
              {sellersWithProducts.length > 0 && !searchQuery && !selectedCategory && (
                  <section>
                      <h2 className="text-xl sm:text-2xl font-bold mb-6 sm:mb-8 font-headline">
                          Cocineros de Acá
                      </h2>
                      <ScrollArea>
                          <div className="flex space-x-6 pb-4">
                              {sellersWithProducts.map((seller) => (
                                <div key={seller.id} className="w-full sm:w-[260px] flex-shrink-0">
                                  <Link href={`/vendedor/${seller.id}`} className="group block">
                                    <Card className="overflow-hidden transition-all duration-300 hover:shadow-lg dark:hover:border-primary/20 rounded-xl h-24">
                                      <div className="flex h-full">
                                        <div className="relative h-full w-24 flex-shrink-0">
                                          <Image src={seller.avatar} alt={seller.name} fill className="object-cover" />
                                        </div>
                                        <div className="p-2 flex flex-col justify-between flex-grow">
                                          <div>
                                            <h3 className="font-bold text-lg">{seller.name}</h3>
                                            <p className="text-sm text-muted-foreground capitalize">{seller.sellerType}</p>
                                          </div>
                                          <div className="flex justify-end">
                                            <Button size="sm" variant="destructive" className="bg-red-500 hover:bg-red-600 h-8 text-xs">Ver productos</Button>
                                          </div>
                                        </div>
                                      </div>
                                    </Card>
                                  </Link>
                                </div>
                              ))}
                          </div>
                          <ScrollBar orientation="horizontal" />
                      </ScrollArea>
                  </section>
              )}
              
              <section>
                <h2 className="text-xl sm:text-2xl font-bold mb-4 font-headline">
                  Categorías
                </h2>
                <ScrollArea>
                  <div className="flex items-center space-x-4 py-4">
                    {PREDEFINED_CATEGORIES.map((category) => (
                      <Button
                        key={category}
                        variant={selectedCategory === category ? "default" : "outline"}
                        className={cn("rounded-full px-6 py-2 text-sm font-medium shadow-md transition-all duration-200 hover:shadow-lg hover:-translate-y-1", "dark:shadow-[0_4px_14px_0_rgb(255,255,255,0.10)]", selectedCategory === category ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground")}
                        onClick={() => {
                          setSelectedCategory(prev => prev === category ? null : category);
                          setSearchQuery('');
                        }}
                      >
                        {category}
                      </Button>
                    ))}
                  </div>
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </section>

              <section>
                  <div className="relative">
                      <h2 className="text-xl sm:text-2xl font-bold mb-4 font-headline">
                        {productSectionTitle}
                      </h2>
                      <div className="flex flex-col gap-6">
                          {products.map((product) => (
                              <ProductCard key={product.id} product={product} />
                          ))}
                      </div>
                      {hasMore && (
                        <div className="mt-8 text-center">
                            <Button onClick={fetchMoreProducts} disabled={isLoadingMore}>
                                {isLoadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Cargar más
                            </Button>
                        </div>
                      )}
                  </div>
              </section>
            </>
          ) : (
             <div className="text-center py-10">
                <p className="text-muted-foreground">
                    No se encontraron productos que coincidan.
                </p>
                {(selectedCategory || searchQuery) && (
                    <Button variant="link" onClick={() => {
                        setSelectedCategory(null);
                        setSearchQuery('');
                    }}>Limpiar filtros</Button>
                )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}

export default function Home() {
  const { user, loading: isAuthLoading } = useAuth();

  if (isAuthLoading) {
    return <AuthLoader />;
  }

  if (!user) {
    return <PantallaDeOportunidad />;
  }

  return (
    <ProductProvider>
      <HomePageContent />
    </ProductProvider>
  );
}
