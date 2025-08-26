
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

function SellerCard({ seller }: { seller: Seller }) {
  return (
    <div className="w-full sm:w-[260px] flex-shrink-0">
      <Link href={`/vendedor/${seller.id}`} className="group block">
        <Card className="overflow-hidden transition-all duration-300 hover:shadow-lg dark:hover:border-primary/20 rounded-xl h-24">
          <div className="flex h-full">
            <div className="relative h-full w-24 flex-shrink-0">
              <Image
                src={seller.avatar}
                alt={seller.name}
                fill
                className="object-cover"
              />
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
  );
}

function CategoryButton({ category, selectedCategory, onClick }: { category: string, selectedCategory: string | null, onClick: (category: string | null) => void }) {
  const isSelected = selectedCategory === category;

  return (
    <Button
        variant={isSelected ? "default" : "outline"}
        className={cn(
            "rounded-full px-6 py-2 text-sm font-medium shadow-md transition-all duration-200 hover:shadow-lg hover:-translate-y-1",
            "dark:shadow-[0_4px_14px_0_rgb(255,255,255,0.10)]", 
            isSelected 
                ? "bg-primary text-primary-foreground" 
                : "bg-card text-card-foreground"
        )}
        onClick={() => onClick(isSelected ? null : category)}
    >
        {category}
    </Button>
  );
}

const HomeSkeleton = () => (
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
  
  // This effect will trigger a re-fetch when filters change
  useEffect(() => {
    console.log("[HomePage] Filters changed, triggering refetch.", { searchQuery, selectedCategory });
    fetchInitialProducts({ searchQuery, category: selectedCategory });
  }, [searchQuery, selectedCategory, fetchInitialProducts]);

  const categories = useMemo(() => {
    return [...PREDEFINED_CATEGORIES].sort();
  }, []);
  
  const productSectionTitle = useMemo(() => {
    if (searchQuery) return `Resultados para "${searchQuery}"`;
    if (selectedCategory) return `${selectedCategory}`;
    return 'Productos Destacados';
  }, [searchQuery, selectedCategory]);

  console.log("[HomePage] Rendering...", { loadingInitial, productsCount: products.length, hasMore });

  return (
    <>
      <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} /> 
      <main>
        {loadingInitial ? (
          <HomeSkeleton />
        ) : (
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-12">
            <>
              {sellersWithProducts.length > 0 && !searchQuery && !selectedCategory && (
                  <section>
                      <h2 className="text-xl sm:text-2xl font-bold mb-6 sm:mb-8 font-headline">
                          Cocineros de Acá
                      </h2>
                      <ScrollArea>
                          <div className="flex space-x-6 pb-4">
                              {sellersWithProducts.map((seller) => (
                                  <SellerCard key={seller.id} seller={seller} />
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
                    {categories.map((category) => (
                      <CategoryButton
                        key={category}
                        category={category}
                        selectedCategory={selectedCategory}
                        onClick={(cat) => {
                          setSelectedCategory(cat);
                          setSearchQuery('');
                        }}
                      />
                    ))}
                  </div>
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </section>

              {products.length > 0 ? (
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
              ) : (
                 !loadingInitial && products.length === 0 && (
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
                  )
              )}
            </>
          </div>
        )}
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

