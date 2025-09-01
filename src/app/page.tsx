
"use client";

import React from "react";
import { ProductProvider, useProducts } from "@/context/product-context";
import { ProductCard } from "@/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, ChefHat } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Header } from "@/components/header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import type { Product } from "@/types";

function HomePageContent() {
  const { products, sellersWithProducts, loadingInitial, error } = useProducts();

  const HomeSkeleton = () => (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-12">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}
      </div>
      <div className="flex flex-col gap-6">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-[135px] w-full rounded-xl" />)}
      </div>
    </>
  );

  return (
    <>
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {error && (
            <Alert variant="destructive" className="mb-8">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error al Cargar Datos</AlertTitle>
                <AlertDescription>
                    <p>No se pudo conectar con la base de datos. Por favor, intenta de nuevo más tarde.</p>
                    <pre className="mt-2 text-xs bg-muted p-2 rounded-md whitespace-pre-wrap">{JSON.stringify({code: error.code, message: error.message}, null, 2)}</pre>
                </AlertDescription>
            </Alert>
        )}

        {/* DEBUG UI */}
        <pre className="text-xs opacity-70 p-2 rounded bg-yellow-50 mb-4">
          {JSON.stringify({
            loading: loadingInitial,
            productsCount: products.length, 
            sellersCount: sellersWithProducts.length,
            error: error ? { code: error.code, message: error.message } : null
          }, null, 2)}
        </pre>

        <section className="mb-12">
            <h2 className="text-3xl font-bold font-headline mb-6 flex items-center gap-3">
                <ChefHat className="h-8 w-8 text-primary" />
                Cocineros de acá
            </h2>
            {loadingInitial ? (
                 <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}
                 </div>
            ) : sellersWithProducts.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {sellersWithProducts.map(seller => (
                        <Link href={`/vendedor/${seller.id}`} key={seller.id} className="group">
                           <Card className="text-center p-4 hover:border-primary transition-all hover:shadow-lg">
                               <Avatar className="h-16 w-16 mx-auto mb-2 ring-2 ring-offset-2 ring-offset-background ring-transparent group-hover:ring-primary transition-all">
                                   <AvatarImage src={seller.avatar} alt={seller.name} className="object-cover" />
                                   <AvatarFallback>{seller.name.charAt(0)}</AvatarFallback>
                               </Avatar>
                               <p className="text-sm font-semibold truncate">{seller.name}</p>
                           </Card>
                        </Link>
                    ))}
                </div>
            ) : (
                !error && <p className="text-muted-foreground">No hay cocineros con productos activos en este momento.</p>
            )}
        </section>

        <h1 className="text-3xl font-bold font-headline mb-8">Productos Destacados</h1>

        {loadingInitial ? (
           <div className="flex flex-col gap-6">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-[135px] w-full rounded-xl" />)}
          </div>
        ) : products.length === 0 && !error ? (
          <div className="text-center py-20">
            <h2 className="text-2xl font-semibold">No se encontraron productos</h2>
            <p className="text-muted-foreground mt-2">Parece que no hay productos disponibles en este momento. Inténtalo de nuevo más tarde.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product as Product} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}

export default function Home() {
  return (
    <ProductProvider>
      <HomePageContent />
    </ProductProvider>
  );
}
