"use client";

import React, { useMemo, useState, useCallback, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, ChefHat, Star, Tag, Bike, Heart } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Header } from "@/components/header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useUser } from "@/hooks/use-user";
import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { AuthLoader } from "@/components/auth-loader";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";
import { ProductCard } from "@/components/product-card";
import { usePublicFeed } from "@/hooks/use-public-feed";
import type { PublicUserProfile } from "@/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

/**
 * Componente de tarjeta de vendedor
 * Memoizado para evitar re-renders innecesarios
 */
const SellerCard = React.memo(function SellerCard({ seller }: { seller: PublicUserProfile }) {
    const { userProfile, addFavoriteSeller, removeFavoriteSeller } = useUser();
    const { toast } = useToast();

    // Verificar si el vendedor está en favoritos
    const isFavorited = useMemo(() =>
        userProfile?.buyerProfile?.favoriteSellers?.includes(seller.id) ?? false,
        [userProfile?.buyerProfile?.favoriteSellers, seller.id]
    );

    // Manejar toggle de favorito
    const handleFavoriteToggle = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        
        if (!userProfile) {
            toast({
                variant: "destructive",
                title: "Inicia sesión",
                description: "Debes iniciar sesión para guardar favoritos.",
            });
            return;
        }
        
        if (isFavorited) {
            removeFavoriteSeller(seller.id);
        } else {
            addFavoriteSeller(seller.id);
        }
    }, [userProfile, isFavorited, seller.id, addFavoriteSeller, removeFavoriteSeller, toast]);
    
    return (
        <div className="bg-transparent dark:bg-transparent border-transparent dark:border-transparent shadow-none hover:shadow-md transition-all h-28 w-full">
            <Link href={`/vendedor/${seller.id}`} className="flex items-start gap-3 p-3 h-full">
                <div className="relative h-24 w-24 flex-shrink-0">
                    <Avatar className="h-full w-full rounded-xl border-2 border-gray-200 dark:border-neutral-border">
                        <AvatarImage 
                            src={seller.sellerProfile?.avatar || undefined} 
                            alt={seller.name} 
                            className="object-cover" 
                        />
                        <AvatarFallback className="rounded-xl text-xl bg-gray-200 dark:bg-neutral-dark text-gray-900 dark:text-white">
                            <ChefHat />
                        </AvatarFallback>
                    </Avatar>
                </div>
                
                <div className="flex-grow min-w-0 flex flex-col h-full">
                    <p className="font-semibold text-base leading-tight truncate text-gray-900 dark:text-white mb-1">
                        {seller.sellerProfile?.storeName || seller.name}
                    </p>
                    
                    <div className="h-full flex flex-col justify-between">
                        <p className="text-xs text-gray-600 dark:text-neutral-text line-clamp-2 mt-1">
                            {seller.sellerProfile?.bio || 'Vendedor local apasionado.'}
                        </p>
                        
                        <div className="flex items-center justify-between mt-auto pt-1">
                            <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
                                <div className="flex items-center gap-1">
                                    <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                    <span className="text-xs font-bold">
                                        {(seller.sellerProfile?.reputation?.count ?? 0) > 0 
                                            ? (seller.sellerProfile?.reputation?.average ?? 0).toFixed(1) 
                                            : '0.0'}
                                    </span>
                                </div>
                                <span className="text-gray-400 dark:text-gray-600">-</span>
                                <div className="flex items-center gap-1">
                                    <Bike className="h-4 w-4 text-primary" />
                                    <span className="text-xs font-bold">
                                        ${seller.sellerProfile?.shippingPrice || 0}
                                    </span>
                                </div>
                            </div>
                            
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={handleFavoriteToggle}
                                className="h-7 w-7 rounded-full p-0 flex-shrink-0 hover:bg-gray-100 dark:hover:bg-neutral-dark"
                                aria-label={isFavorited ? "Quitar de favoritos" : "Agregar a favoritos"}
                            >
                                <Heart className={cn(
                                    'h-4 w-4 transition-colors', 
                                    isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-400'
                                )} />
                            </Button>
                        </div>
                    </div>
                </div>
            </Link>
        </div>
    );
});

/**
 * Skeleton loader para la página principal
 */
const HomeSkeleton = React.memo(function HomeSkeleton() {
    return (
        <div className="space-y-12">
            {/* Skeleton de vendedores */}
            <div>
                <Skeleton className="h-8 w-64 mb-6" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...Array(3)].map((_, i) => (
                        <Card 
                            key={i} 
                            className="p-4 bg-gray-50 dark:bg-neutral-card border-gray-200 dark:border-neutral-border"
                        >
                            <div className="flex items-center gap-4">
                                <Skeleton className="h-12 w-12 rounded-md bg-gray-200 dark:bg-neutral-dark" />
                                <div className="flex-grow space-y-2">
                                    <Skeleton className="h-5 w-3/4 bg-gray-200 dark:bg-neutral-dark" />
                                    <Skeleton className="h-4 w-1/2 bg-gray-200 dark:bg-neutral-dark" />
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
            
            {/* Skeleton de productos */}
            <div className="mt-8">
                <Skeleton className="h-8 w-56 mb-8" />
                <div className="flex flex-col gap-6">
                    {[...Array(3)].map((_, i) => (
                        <Card 
                            key={i} 
                            className="w-full flex flex-col md:flex-row overflow-hidden rounded-xl bg-gray-50 dark:bg-neutral-card border-gray-200 dark:border-neutral-border"
                        >
                            <Skeleton className="h-48 md:h-auto md:w-40 bg-gray-200 dark:bg-neutral-dark" />
                            <div className="p-4 flex flex-col flex-grow w-full">
                                <Skeleton className="h-5 w-3/4 mb-2 bg-gray-200 dark:bg-neutral-dark" />
                                <Skeleton className="h-4 w-full mb-1 bg-gray-200 dark:bg-neutral-dark" />
                                <Skeleton className="h-4 w-1/2 mb-4 bg-gray-200 dark:bg-neutral-dark" />
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-4 w-1/4 bg-gray-200 dark:bg-neutral-dark" />
                                </div>
                                <div className="flex items-center justify-between mt-auto">
                                    <Skeleton className="h-6 w-1/3 bg-gray-200 dark:bg-neutral-dark" />
                                    <Skeleton className="h-9 w-24 bg-gray-200 dark:bg-neutral-dark" />
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
});

/**
 * Contenido principal de la página Home
 * Separado del componente principal para evitar re-renders innecesarios
 */
const HomePageContent = React.memo(function HomePageContent() {
    console.log('🔵 [HOME-PAGE] Componente montado/re-renderizado');
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    
    const { data: feedData, isLoading, error } = usePublicFeed();

    useEffect(() => {
        console.log('🟢 [HOME-PAGE] useEffect ejecutado');
        
        return () => {
            console.log('🔴 [HOME-PAGE] Componente desmontado');
        };
    }, []);

    // Memoizar el callback de búsqueda para evitar re-renders del Header
    const handleSearchChange = useCallback((value: string) => {
        setSearchQuery(value);
    }, []);

    // Memoizar el callback de categoría
    const handleCategoryChange = useCallback((category: string | null) => {
        setSelectedCategory(category);
    }, []);

    // Filtrado de productos y vendedores basado en búsqueda y categoría
    const { filteredProducts, filteredSellers } = useMemo(() => {
        if (!feedData) return { filteredProducts: [], filteredSellers: [] };

        let tempProducts = feedData.products;

        // Filtrar por categoría
        if (selectedCategory) {
            tempProducts = tempProducts.filter(product => product.category === selectedCategory);
        }
        
        // Filtrar por búsqueda
        if (searchQuery) {
            const lowercasedQuery = searchQuery.toLowerCase();
            tempProducts = tempProducts.filter(product =>
                product.name.toLowerCase().includes(lowercasedQuery) ||
                product.description.toLowerCase().includes(lowercasedQuery) ||
                product.category.toLowerCase().includes(lowercasedQuery) ||
                (product.seller as PublicUserProfile)?.sellerProfile?.storeName.toLowerCase().includes(lowercasedQuery)
            );
        }

        // Filtrar vendedores según productos filtrados
        const sellerIdsInFilteredProducts = new Set(tempProducts.map(p => p.seller.id));
        const tempSellers = feedData.sellers.filter(s => sellerIdsInFilteredProducts.has(s.id));
        
        return { filteredProducts: tempProducts, filteredSellers: tempSellers };
    }, [feedData, searchQuery, selectedCategory]);

    return (
        <>
            <Header searchQuery={searchQuery} setSearchQuery={handleSearchChange} />
            
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-24">
                {isLoading ? (
                    <HomeSkeleton />
                ) : error ? (
                    <Alert variant="destructive" className="mb-8 sm:mb-16">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error al Cargar Datos</AlertTitle>
                        <AlertDescription>
                            <p>No se pudo conectar con la base de datos. Por favor, intenta de nuevo más tarde.</p>
                            <pre className="mt-2 text-xs bg-black/20 p-2 rounded-md whitespace-pre-wrap">
                                Causa: {error.message}
                            </pre>
                        </AlertDescription>
                    </Alert>
                ) : (
                    <>
                        {/* Sección de vendedores */}
                        {filteredSellers.length > 0 && !selectedCategory && (
                            <section className="mb-8 sm:mb-16">
                                <Carousel opts={{ align: "start", loop: false }} className="w-full">
                                    <div className="flex justify-between items-center mb-4 sm:mb-6">
                                        <h2 className="text-2xl font-bold font-headline flex items-center gap-3 text-gray-900 dark:text-white">
                                            <ChefHat className="h-8 w-8 text-primary" />
                                            Cocineros de acá
                                        </h2>
                                        <div className="flex gap-2">
                                            <CarouselPrevious className="relative top-0 left-0 right-0 translate-y-0 text-gray-900 dark:text-white bg-white dark:bg-neutral-card border-gray-200 dark:border-neutral-border hover:bg-gray-100 dark:hover:bg-neutral-border" />
                                            <CarouselNext className="relative top-0 left-0 right-0 translate-y-0 text-gray-900 dark:text-white bg-white dark:bg-neutral-card border-gray-200 dark:border-neutral-border hover:bg-gray-100 dark:hover:bg-neutral-border" />
                                        </div>
                                    </div>
                                    <CarouselContent className="-ml-2">
                                        {filteredSellers.map(seller => (
                                            <CarouselItem 
                                                key={seller.id} 
                                                className="pl-2 basis-full xs:basis-[336px]"
                                            >
                                                <SellerCard seller={seller} />
                                            </CarouselItem>
                                        ))}
                                    </CarouselContent>
                                </Carousel>
                            </section>
                        )}

                        {/* Sección de categorías */}
                        <section className="mb-8 sm:mb-16">
                            <Carousel opts={{ align: "start", loop: false }} className="w-full">
                                <div className="flex justify-between items-center mb-4 sm:mb-6">
                                    <h2 className="text-2xl font-bold font-headline flex items-center gap-3 text-gray-900 dark:text-white">
                                        <Tag className="h-7 w-7 text-primary" />
                                        Categorías
                                    </h2>
                                    <div className="flex gap-2">
                                        <CarouselPrevious className="relative top-0 left-0 right-0 translate-y-0 text-gray-900 dark:text-white bg-white dark:bg-neutral-card border-gray-200 dark:border-neutral-border hover:bg-gray-100 dark:hover:bg-neutral-border" />
                                        <CarouselNext className="relative top-0 left-0 right-0 translate-y-0 text-gray-900 dark:text-white bg-white dark:bg-neutral-card border-gray-200 dark:border-neutral-border hover:bg-gray-100 dark:hover:bg-neutral-border" />
                                    </div>
                                </div>
                                <CarouselContent className="-ml-2">
                                    <CarouselItem className="pl-2 basis-auto">
                                        <Button 
                                            type="button"
                                            variant={!selectedCategory ? 'default' : 'outline'}
                                            onClick={() => handleCategoryChange(null)}
                                            className="rounded-full text-sm font-medium border-gray-200 dark:border-neutral-border bg-white dark:bg-neutral-card text-gray-900 dark:text-white data-[variant=default]:bg-primary"
                                        >
                                            Todas
                                        </Button>
                                    </CarouselItem>
                                    {PREDEFINED_CATEGORIES.map((category) => (
                                        <CarouselItem key={category} className="pl-2 basis-auto">
                                            <Button 
                                                type="button"
                                                variant={selectedCategory === category ? 'default' : 'outline'}
                                                onClick={() => handleCategoryChange(category)}
                                                className="rounded-full whitespace-nowrap text-sm font-medium border-gray-200 dark:border-neutral-border bg-white dark:bg-neutral-card text-gray-900 dark:text-white data-[variant=default]:bg-primary"
                                            >
                                                {category}
                                            </Button>
                                        </CarouselItem>
                                    ))}
                                </CarouselContent>
                            </Carousel>
                        </section>
                        
                        {/* Título de productos */}
                        <h2 className="text-2xl font-bold font-headline mb-4 sm:mb-6 text-gray-900 dark:text-white">
                            {selectedCategory ? `Resultados para "${selectedCategory}"` : "Productos Destacados"}
                        </h2>

                        {/* Lista de productos */}
                        {filteredProducts.length === 0 ? (
                            <div className="text-center py-20">
                                <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                                    No se encontraron productos
                                </h2>
                                <p className="text-gray-600 dark:text-neutral-text mt-2">
                                    {searchQuery 
                                        ? `No hay resultados para "${searchQuery}".` 
                                        : "Parece que no hay productos activos en esta categoría."}
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-4">
                                {filteredProducts.map((product) => (
                                    <ProductCard 
                                        key={`${product.id}-${product.seller.id}`} 
                                        product={product} 
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </main>
        </>
    );
});

/**
 * Componente principal de la página Home
 * Decide qué renderizar según el estado de autenticación
 */
export default function Home() {
    const { user, isLoaded } = useUser();
    const { data: feedData, isLoading, error } = usePublicFeed();
    
    useEffect(() => {
        console.log('Home: mounted');
        return () => {
            console.log('Home: unmounted');
        };
    }, []);

    useEffect(() => {
        console.log("🏠 [HOME] usePublicFeed ejecutado", { 
            isLoading, 
            hasData: !!feedData,
            timestamp: Date.now() 
        });
    }, [feedData, isLoading]);

    // Mostrar loader mientras carga la autenticación
    if (!isLoaded) {
        return <AuthLoader />;
    }

    // Mostrar pantalla de oportunidad para usuarios no autenticados
    if (!user) {
        return <PantallaDeOportunidad />;
    }
    
    // Renderizar contenido principal para usuarios autenticados
    return <HomePageContent />;
}