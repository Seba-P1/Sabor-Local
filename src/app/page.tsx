
"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { getFirestore, collectionGroup, query, where, orderBy, limit, getDocs, collection, documentId, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ProductCard } from "@/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, ChefHat, Tag } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Header } from "@/components/header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import type { Product, Seller } from "@/types";
import { Button } from "@/components/ui/button";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useUser } from "@/hooks/use-user";
import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { AuthLoader } from "@/components/auth-loader";

function HomePageContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    const fetchProductsAndSellers = async () => {
      console.log("[HomePage] Starting data fetch...");
      try {
        setLoading(true);

        // 1. Fetch active products using the collectionGroup query
        const productsQuery = query(
          collectionGroup(db, "products"),
          where("isActive", "==", true),
          orderBy("createdAt", "desc"),
          limit(50)
        );
        const productSnapshots = await getDocs(productsQuery);
        console.log(`[HomePage] Products snapshot received, size: ${productSnapshots.size}`);

        if (productSnapshots.empty) {
            setProducts([]);
            setSellers([]);
            setLoading(false);
            return;
        }
        
        // 2. Extract unique seller IDs from the products
        const sellerIdMap = new Map<string, any[]>();
        productSnapshots.forEach(doc => {
            const productData = { id: doc.id, ...doc.data() };
            const sellerId = doc.ref.parent.parent?.id;
            if (sellerId) {
                if (!sellerIdMap.has(sellerId)) {
                    sellerIdMap.set(sellerId, []);
                }
                sellerIdMap.get(sellerId)!.push(productData);
            }
        });
        
        const uniqueSellerIds = [...sellerIdMap.keys()];

        if (uniqueSellerIds.length === 0) {
            setProducts([]);
            setSellers([]);
            setLoading(false);
            return;
        }

        // 3. Fetch all required seller profiles in a single efficient query
        const sellersMap = new Map<string, Seller>();
        // Firestore 'in' query is limited to 30 items per query
        const sellerChunks: string[][] = [];
        for (let i = 0; i < uniqueSellerIds.length; i += 30) {
            sellerChunks.push(uniqueSellerIds.slice(i, i + 30));
        }
        
        for (const chunk of sellerChunks) {
            const sellersQuery = query(collection(db, "sellers"), where(documentId(), "in", chunk));
            const sellersSnapshot = await getDocs(sellersQuery);
            sellersSnapshot.forEach((doc) => {
                sellersMap.set(doc.id, { id: doc.id, ...doc.data() } as Seller);
            });
        }
        
        // 4. Enrich products with seller data
        const enrichedProducts: Product[] = [];
        sellerIdMap.forEach((productList, sellerId) => {
            const seller = sellersMap.get(sellerId);
            if (seller) {
                productList.forEach(productData => {
                    enrichedProducts.push({ ...productData, seller } as Product);
                });
            }
        });
        
        // Sort products by creation date again after enrichment
        enrichedProducts.sort((a, b) => {
            const dateA = a.createdAt instanceof Timestamp ? a.createdAt.toMillis() : 0;
            const dateB = b.createdAt instanceof Timestamp ? b.createdAt.toMillis() : 0;
            return dateB - dateA;
        });

        const activeSellersWithProducts = Array.from(sellersMap.values()).filter(seller => 
          enrichedProducts.some(p => p.seller.id === seller.id)
        );

        console.log(`[HomePage] Enrichment complete. Products: ${enrichedProducts.length}, Sellers: ${activeSellersWithProducts.length}`);
        setProducts(enrichedProducts);
        setSellers(activeSellersWithProducts);
        setError(null);

      } catch (err: any) {
        console.error("[HomePage] Firestore query failed", err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProductsAndSellers();
  }, []);

  const filteredProducts = useMemo(() => {
    let tempProducts = products;

    if (selectedCategory) {
        tempProducts = tempProducts.filter(product => product.category === selectedCategory);
    }
      
    if (searchQuery) {
        const lowercasedQuery = searchQuery.toLowerCase();
        tempProducts = tempProducts.filter(product =>
          product.name.toLowerCase().includes(lowercasedQuery) ||
          product.description.toLowerCase().includes(lowercasedQuery) ||
          product.category.toLowerCase().includes(lowercasedQuery) ||
          product.seller.name.toLowerCase().includes(lowercasedQuery)
        );
    }
      
    return tempProducts;
  }, [products, searchQuery, selectedCategory]);


  const filteredSellers = useMemo(() => {
    if (!searchQuery) return sellers;
    const lowercasedQuery = searchQuery.toLowerCase();
    return sellers.filter(seller =>
      seller.name.toLowerCase().includes(lowercasedQuery) ||
      (seller.sellerType && seller.sellerType.toLowerCase().includes(lowercasedQuery))
    );
  }, [sellers, searchQuery]);

  const HomeSkeleton = () => (
    <div className="space-y-12">
      <div>
        <Skeleton className="h-8 w-64 mb-6" />
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
             <Card key={i} className="p-4">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12 rounded-md" />
                    <div className="flex-grow space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                </div>
            </Card>
          ))}
        </div>
      </div>
      <div className="mt-8">
        <Skeleton className="h-8 w-56 mb-8" />
        <div className="flex flex-col gap-6">
          {[...Array(3)].map((_, i) => (
             <Card key={i} className="w-full flex flex-col md:flex-row overflow-hidden rounded-xl">
                <Skeleton className="h-48 md:h-auto md:w-40" />
                <div className="p-4 flex flex-col flex-grow w-full">
                    <Skeleton className="h-5 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-full mb-1" />
                    <Skeleton className="h-4 w-1/2 mb-4" />
                    <div className="flex items-center gap-2"><Skeleton className="h-4 w-1/4" /></div>
                    <div className="flex items-center justify-between mt-auto">
                        <Skeleton className="h-6 w-1/3" />
                        <Skeleton className="h-9 w-24" />
                    </div>
                </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {loading ? (
          <HomeSkeleton />
        ) : error ? (
            <Alert variant="destructive" className="mb-8">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error al Cargar Datos</AlertTitle>
                <AlertDescription>
                    <p>No se pudo conectar con la base de datos. Por favor, intenta de nuevo más tarde.</p>
                    <pre className="mt-2 text-xs bg-black/20 p-2 rounded-md whitespace-pre-wrap">Causa: {error.message} ({error.code})</pre>
                </AlertDescription>
            </Alert>
        ) : (
          <>
            {filteredSellers.length > 0 && !selectedCategory && (
                <section className="mb-16">
                    <Carousel
                      opts={{
                        align: "start",
                        loop: false,
                      }}
                      className="w-full"
                    >
                      <div className="flex justify-between items-center mb-4">
                        <h2 className="text-2xl font-bold font-headline flex items-center gap-3">
                          <ChefHat className="h-8 w-8 text-primary" />
                          Cocineros de acá
                        </h2>
                        <div className="flex gap-2">
                           <CarouselPrevious className="relative top-0 left-0 right-0 translate-y-0" />
                           <CarouselNext className="relative top-0 left-0 right-0 translate-y-0" />
                        </div>
                      </div>
                      <CarouselContent className="-ml-4">
                        {filteredSellers.map(seller => (
                          <CarouselItem key={seller.id} className="pl-4 basis-full sm:basis-1/2 md:basis-1/3">
                            <Card className="hover:border-primary transition-all hover:shadow-md h-full">
                                <Link href={`/vendedor/${seller.id}`} className="flex items-center gap-3 p-3 h-full">
                                   <Avatar className="h-12 w-12 rounded-md flex-shrink-0">
                                       <AvatarImage src={seller.avatar} alt={seller.name} className="object-cover" />
                                       <AvatarFallback className="rounded-md text-xl">{seller.name.charAt(0)}</AvatarFallback>
                                   </Avatar>
                                   <div className="flex-grow min-w-0">
                                       <p className="font-semibold text-base leading-tight truncate">{seller.name}</p>
                                       <p className="text-xs text-muted-foreground capitalize">{seller.sellerType}</p>
                                   </div>
                                </Link>
                           </Card>
                          </CarouselItem>
                        ))}
                      </CarouselContent>
                    </Carousel>
                </section>
            )}

            <section className="mb-16">
              <Carousel
                opts={{
                  align: "start",
                  loop: false,
                }}
                className="w-full"
              >
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-2xl font-bold font-headline flex items-center gap-3">
                    <Tag className="h-7 w-7 text-primary" />
                    Categorías
                  </h2>
                   <div className="flex gap-2">
                      <CarouselPrevious className="relative top-0 left-0 right-0 translate-y-0" />
                      <CarouselNext className="relative top-0 left-0 right-0 translate-y-0" />
                   </div>
                </div>
                <CarouselContent className="-ml-2">
                   <CarouselItem className="pl-2 basis-auto">
                        <Button 
                            variant={!selectedCategory ? 'default' : 'outline'}
                            onClick={() => setSelectedCategory(null)}
                            className="rounded-full"
                        >
                            Todas
                        </Button>
                    </CarouselItem>
                  {PREDEFINED_CATEGORIES.map((category) => (
                    <CarouselItem key={category} className="pl-2 basis-auto">
                        <Button 
                            variant={selectedCategory === category ? 'default' : 'outline'}
                            onClick={() => setSelectedCategory(category)}
                            className="rounded-full whitespace-nowrap"
                        >
                            {category}
                        </Button>
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
            </section>
            
            <h2 className="text-2xl font-bold font-headline mb-6">
                {selectedCategory ? `Resultados para "${selectedCategory}"` : "Productos Destacados"}
            </h2>

            {filteredProducts.length === 0 ? (
              <div className="text-center py-20">
                <h2 className="text-2xl font-semibold">No se encontraron productos</h2>
                <p className="text-muted-foreground mt-2">
                    {searchQuery ? `No hay resultados para "${searchQuery}".` : "Parece que no hay productos activos en esta categoría."}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product as Product} />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}

export default function Home() {
  const { user, isLoaded } = useUser();
  
  if (!isLoaded) {
    return <AuthLoader />;
  }

  // If there's no user, show the marketing/opportunity page.
  // The HomePageContent which requires auth checks is now inside its own component.
  if (!user) {
    return <PantallaDeOportunidad />;
  }
  
  // If the user is logged in, show the main app content.
  return (
      <HomePageContent />
  );
}
