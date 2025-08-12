
"use client"

import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { useAuth } from "@/hooks/use-auth";
import { useProducts } from "@/hooks/use-products";
import { useSellers } from "@/hooks/use-sellers";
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
import { Loader2 } from "lucide-react";
import { Header } from "@/components/header";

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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[...Array(4)].map((_, i) => (
                    <Card key={i} className="flex rounded-xl">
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


export default function Home() {
  const { user, loading: isAuthLoading } = useAuth();
  const { searchQuery, setSearchQuery } = useAuth();
  const { 
      products, 
      fetchInitialProducts, 
      fetchMoreProducts,
      hasMore,
      loadingInitial,
      loadingMore
  } = useProducts();
  const { sellers, isLoaded: sellersLoaded } = useSellers();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    initMercadoPago(process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY!, { locale: 'es-AR' });
  }, []);

  useEffect(() => {
    if (!isAuthLoading && sellersLoaded) {
      if (user) {
        fetchInitialProducts();
      }
    }
  }, [isAuthLoading, user, sellersLoaded, fetchInitialProducts]);

  const filteredProducts = useMemo(() => {
    let results = products;

    if (selectedCategory) {
      results = results.filter(p => p.category === selectedCategory);
    }

    const query = searchQuery?.toLowerCase().trim() || '';
    if (query) {
      const searchCategories = query === 'postres' ? ['postres', 'helados', 'panadería'] : [query];
      
      results = results.filter(p => {
        const productName = p.name.toLowerCase();
        const sellerName = p.seller?.name?.toLowerCase() || '';
        const categoryName = p.category.toLowerCase();
        
        return (
          productName.includes(query) ||
          sellerName.includes(query) ||
          searchCategories.some(sc => categoryName.includes(sc))
        );
      });
    }

    return results;
  }, [products, selectedCategory, searchQuery]);
  
  const uniqueSellersWithProducts = useMemo(() => {
    if (!sellersLoaded) return [];
    const sellerIdsWithProducts = new Set(products.map(p => p.seller.id));
    return sellers.filter(s => sellerIdsWithProducts.has(s.id));
  }, [products, sellers, sellersLoaded]);

  const categories = useMemo(() => {
    return [...PREDEFINED_CATEGORIES].sort();
  }, []);
  
  const productSectionTitle = useMemo(() => {
    if (searchQuery) return `Resultados para "${searchQuery}"`;
    if (selectedCategory) return `${selectedCategory}`;
    return 'Productos Destacados';
  }, [searchQuery, selectedCategory]);


  if (isAuthLoading) {
    return <AuthLoader />;
  }

  if (!user) {
     return <PantallaDeOportunidad />;
  }
  
  const isAppEmpty = products.length === 0 && !loadingInitial;

  return (
    <div>
      <Header /> 
      <main>
        {isAppEmpty && !loadingInitial ? (
          <PantallaDeOportunidad />
        ) : (
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-12">
            
            {loadingInitial ? (
              <HomeSkeleton />
            ) : (
              <>
                {uniqueSellersWithProducts.length > 0 && !selectedCategory && !searchQuery && (
                    <section>
                        <h2 className="text-xl sm:text-2xl font-bold mb-6 sm:mb-8 font-headline">
                            Vendedores Destacados
                        </h2>
                        <ScrollArea>
                            <div className="flex space-x-6 pb-4">
                                {uniqueSellersWithProducts.map((seller) => (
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
                            if (setSearchQuery) setSearchQuery('');
                          }}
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
                              {productSectionTitle}
                            </h2>
                            <div className="flex flex-col gap-6">
                                {filteredProducts.map((product) => (
                                    <ProductCard key={product.id} product={product} />
                                ))}
                            </div>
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
                {loadingMore && (
                    <div className="flex flex-col gap-6 mt-6">
                        {[...Array(3)].map((_,i) => (
                            <Skeleton key={i} className="h-48 w-full rounded-xl" />
                        ))}
                    </div>
                )}
                {hasMore && !loadingMore && !selectedCategory && !searchQuery &&(
                    <div className="mt-8 text-center">
                        <Button onClick={fetchMoreProducts} disabled={loadingMore}>
                            {loadingMore ? <Loader2 className="mr-2 animate-spin" /> : 'Cargar más productos'}
                        </Button>
                    </div>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
