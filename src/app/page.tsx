
"use client";

import React from "react";
import { ProductProvider, useProducts, DebugPanel } from "@/context/product-context";
import { ProductCard } from "@/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Header } from "@/components/header";

function HomePageContent() {
  const { products, loadingInitial, isLoadingMore, hasMore, fetchMoreProducts, error } = useProducts();

  console.log("[HomePageContent] Render", { loadingInitial, productsCount: products.length, hasMore, error });

  const HomeSkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-72 w-full rounded-xl" />)}
    </div>
  );

  return (
    <>
      <DebugPanel />
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold font-headline mb-8">Productos Destacados</h1>

        {loadingInitial ? (
          <HomeSkeleton />
        ) : error && products.length === 0 ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error al Cargar Productos</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <h2 className="text-2xl font-semibold">No se encontraron productos</h2>
            <p className="text-muted-foreground mt-2">Parece que no hay productos disponibles en este momento. Inténtalo de nuevo más tarde.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {hasMore && (
              <div className="mt-12 text-center">
                <Button onClick={fetchMoreProducts} disabled={isLoadingMore}>
                  {isLoadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Cargar más productos
                </Button>
              </div>
            )}
          </>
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
