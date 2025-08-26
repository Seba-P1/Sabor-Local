'use client';

import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { useAuth } from "@/hooks/use-auth";
import { ProductProvider, useProducts } from "@/context/product-context";
import { AuthLoader } from "@/components/auth-loader";
import type { Seller, Product } from "@/types";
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
import { AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";


function DebugPanel() {
  const { products, loadingInitial, isLoadingMore, hasMore, error, lastVisible } = useProducts();
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-black/80 text-white text-xs p-2 z-50 font-mono">
      <h4 className="font-bold">[Debug Panel]</h4>
      <p>Loading Initial: <span className={cn(loadingInitial ? 'text-yellow-400' : 'text-green-400')}>{String(loadingInitial)}</span></p>
      <p>Is Loading More: <span className={cn(isLoadingMore ? 'text-yellow-400' : 'text-green-400')}>{String(isLoadingMore)}</span></p>
      <p>Has More: <span className={cn(hasMore ? 'text-green-400' : 'text-yellow-400')}>{String(hasMore)}</span></p>
      <p>Products Loaded: <span className="text-cyan-400">{products.length}</span></p>
      <p>Last Visible ID: <span className="text-gray-400">{lastVisible?.id ?? 'null'}</span></p>
      {error && <p>ERROR: <span className="text-red-500">{error}</span></p>}
    </div>
  )
}

function HomePageContent() {
  const { 
    products, 
    loadingInitial,
    isLoadingMore,
    hasMore,
    error,
    fetchMoreProducts,
    fetchInitialProducts,
  } = useProducts();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // El filtrado por texto se hará en el cliente para esta implementación.
  const filteredProducts = useMemo(() => {
    let tempProducts = products;
    if (selectedCategory) {
      tempProducts = tempProducts.filter(p => p.category === selectedCategory);
    }
    if (searchQuery) {
      const lowercasedQuery = searchQuery.toLowerCase();
      tempProducts = tempProducts.filter(p => 
        p.name.toLowerCase().includes(lowercasedQuery) ||
        (p.seller && p.seller.name.toLowerCase().includes(lowercasedQuery))
      );
    }
    return tempProducts;
  }, [products, searchQuery, selectedCategory]);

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
  
  const HomeSkeleton = () => (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-12">
      <Skeleton className="h-8 w-64 mb-6" />
      <div className="flex space-x-6 pb-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-[260px] rounded-xl" />)}
      </div>
      <Skeleton className="h-8 w-48 mb-4" />
      <div className="flex space-x-4 pb-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-24 rounded-full" />)}
      </div>
      <Skeleton className="h-8 w-64 mb-6" />
      <div className="flex flex-col gap-6">
          {[...Array(3)].map((_,i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
      </div>
    </div>
  );

  if (loadingInitial) {
      return <HomeSkeleton />;
  }

  return (
    <>
      <DebugPanel />
      <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} /> 
      <main>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-12">
           {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error al cargar productos</AlertTitle>
              <AlertDescription>
                {error}
                <Button onClick={fetchInitialProducts} variant="link" className="p-0 h-auto ml-2">Reintentar</Button>
              </AlertDescription>
            </Alert>
          )}

          {!loadingInitial && products.length === 0 && !error ? (
             <div className="text-center py-10">
                <p className="text-muted-foreground">
                    No se encontraron productos en la plataforma.
                </p>
            </div>
          ) : (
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
                        onClick={() => setSelectedCategory(prev => prev === category ? null : category)}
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
                      {filteredProducts.length > 0 ? (
                        <div className="flex flex-col gap-6">
                            {filteredProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                      ) : (
                         <div className="text-center py-10">
                            <p className="text-muted-foreground">
                                No se encontraron productos que coincidan con tus filtros.
                            </p>
                        </div>
                      )}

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
