
"use client"

import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { useAuth } from "@/hooks/use-auth";
import { useProducts } from "@/hooks/use-products";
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


export default function Home() {
  const { user, loading: isAuthLoading } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const { products, loadingInitial: productsLoading } = useProducts();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    initMercadoPago(process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY!, { locale: 'es-AR' });
  }, []);

  const activeSellers = useMemo(() => {
    const sellerMap = new Map<string, Seller>();
    products.forEach(product => {
      // Ensure we have a valid seller object with an ID.
      if (product.seller && product.seller.id && !sellerMap.has(product.seller.id)) {
        sellerMap.set(product.seller.id, product.seller as Seller);
      }
    });
    const sellers = Array.from(sellerMap.values());
    console.log(`HomePage: Derived ${sellers.length} active sellers from ${products.length} products.`);
    return sellers;
  }, [products]);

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

  const categories = useMemo(() => {
    return [...PREDEFINED_CATEGORIES].sort();
  }, []);
  
  const productSectionTitle = useMemo(() => {
    if (searchQuery) return `Resultados para "${searchQuery}"`;
    if (selectedCategory) return `${selectedCategory}`;
    return 'Productos Destacados';
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    console.log("HomePage State:", {
        isAuthLoading,
        productsLoading,
        productsCount: products.length,
        filteredProductsCount: filteredProducts.length,
        activeSellersCount: activeSellers.length,
    });
    if (!productsLoading && products.length === 0 && activeSellers.length > 0) {
        console.warn("⚠️ La UI no está recibiendo productos. Revisar mapeo o estado.");
    }
  }, [isAuthLoading, productsLoading, products, filteredProducts, activeSellers]);


  if (isAuthLoading) {
    return <AuthLoader />;
  }

  if (!user) {
     return <PantallaDeOportunidad />;
  }
  
  return (
    <>
      <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} /> 
      <main>
        {productsLoading ? (
          <HomeSkeleton />
        ) : (
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-12">
            <>
              {activeSellers.length > 0 && !searchQuery && (
                  <section>
                      <h2 className="text-xl sm:text-2xl font-bold mb-6 sm:mb-8 font-headline">
                          Cocineros de Acá
                      </h2>
                      <ScrollArea>
                          <div className="flex space-x-6 pb-4">
                              {activeSellers.map((seller) => (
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
                              setSearchQuery('');
                          }}>Limpiar filtros</Button>
                      )}
                  </div>
              )}
            </>
          </div>
        )}
      </main>
      
      {/* --- TEMPORARY DEBUG VISUALIZER --- */}
      <div className="fixed bottom-0 left-0 bg-yellow-300 text-black p-2 text-xs z-50 w-full border-t-2 border-red-500">
        <p className="font-bold">--- DEBUG INFO ---</p>
        <p>Productos Cargados: {products.length}</p>
        <p>Vendedores Activos (con productos): {activeSellers.length}</p>
        <div>
          {products.length > 0 ? (
            <ul className="list-disc pl-4">
              {products.map(p => <li key={p.id}>Producto: {p.name} (Vendedor: {p.seller.name})</li>)}
            </ul>
          ) : (
            <p>Lista de productos para debug está vacía.</p>
          )}
        </div>
      </div>

    </>
  );
}
