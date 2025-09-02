
"use client";

import React, { useEffect, useState, useMemo } from "react";
import { getFirestore, collectionGroup, query, where, orderBy, limit, getDocs, collection, documentId, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ProductCard } from "@/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, ChefHat } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Header } from "@/components/header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import type { Product, Seller } from "@/types";
import { Button } from "@/components/ui/button";

function HomePageContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      console.log("[HomePage] Starting data fetch...");
      try {
        setLoading(true);
        const productsQuery = query(
          collectionGroup(db, "products"),
          where("isActive", "==", true),
          limit(50)
        );

        const querySnapshot = await getDocs(productsQuery);
        console.log(`[HomePage] Snapshot received, size: ${querySnapshot.size}`);

        if (querySnapshot.empty) {
          setProducts([]);
          setSellers([]);
          setLoading(false);
          return;
        }

        const productDataMap = new Map<string, any>();
        const sellerIdMap = new Map<string, string>();

        querySnapshot.forEach((doc) => {
          const sellerId = doc.ref.parent.parent?.id;
          if (sellerId) {
            productDataMap.set(doc.id, { id: doc.id, ...doc.data() });
            sellerIdMap.set(doc.id, sellerId);
          } else {
            console.warn(`[HomePage] Product ${doc.id} is missing a valid seller reference.`);
          }
        });

        const uniqueSellerIds = [...new Set(sellerIdMap.values())];
        if (uniqueSellerIds.length === 0) {
          setProducts([]);
          setSellers([]);
          setLoading(false);
          return;
        }

        const sellersMap = new Map<string, Seller>();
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
        
        const enrichedProducts: Product[] = [];
        productDataMap.forEach((productData, productId) => {
            const sellerId = sellerIdMap.get(productId);
            const seller = sellerId ? sellersMap.get(sellerId) : undefined;
            if (seller) {
                enrichedProducts.push({ ...productData, seller } as Product);
            }
        });
        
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

    fetchProducts();
  }, []);


  const HomeSkeleton = () => (
    <div className="space-y-12">
      <div>
        <Skeleton className="h-8 w-64 mb-6" />
        <div className="grid grid-cols-1 gap-4">
          {[...Array(3)].map((_, i) => (
             <Card key={i} className="p-4">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-16 w-16 rounded-md" />
                    <div className="flex-grow space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                    <Skeleton className="h-9 w-24 rounded-md" />
                </div>
            </Card>
          ))}
        </div>
      </div>
      <div>
        <Skeleton className="h-8 w-56 mb-8" />
        <div className="flex flex-col gap-6">
          {[...Array(3)].map((_, i) => (
             <Card key={i} className="w-full flex flex-col md:flex-row overflow-hidden rounded-xl">
                <Skeleton className="h-48 md:h-auto md:w-48" />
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
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {loading ? (
          <HomeSkeleton />
        ) : error ? (
            <Alert variant="destructive" className="mb-8">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error al Cargar Datos</AlertTitle>
                <AlertDescription>
                    <p>No se pudo conectar con la base de datos. Por favor, intenta de nuevo más tarde.</p>
                    <p className="mt-2 text-xs">Causa: {error.message} ({error.code})</p>
                </AlertDescription>
            </Alert>
        ) : (
          <>
            <section className="mb-12">
                <h2 className="text-2xl font-bold font-headline mb-6 flex items-center gap-3">
                    <ChefHat className="h-8 w-8 text-primary" />
                    Cocineros de acá
                </h2>
                {sellers.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                        {sellers.map(seller => (
                           <Card key={seller.id} className="hover:border-primary transition-all hover:shadow-md">
                                <Link href={`/vendedor/${seller.id}`} className="flex items-center gap-4 p-3">
                                   <Avatar className="h-16 w-16 rounded-md">
                                       <AvatarImage src={seller.avatar} alt={seller.name} className="object-cover" />
                                       <AvatarFallback className="rounded-md text-2xl">{seller.name.charAt(0)}</AvatarFallback>
                                   </Avatar>
                                   <div className="flex-grow">
                                       <p className="font-bold text-lg">{seller.name}</p>
                                       <p className="text-sm text-muted-foreground">{seller.sellerType.charAt(0).toUpperCase() + seller.sellerType.slice(1)}</p>
                                   </div>
                                   <Button variant="destructive" className="bg-red-500 hover:bg-red-600 hidden sm:flex">
                                       Ver productos
                                   </Button>
                                </Link>
                           </Card>
                        ))}
                    </div>
                ) : (
                    <p className="text-muted-foreground">No hay cocineros con productos activos en este momento.</p>
                )}
            </section>

            <h1 className="text-3xl font-bold font-headline mb-8">Productos Destacados</h1>

            {products.length === 0 ? (
              <div className="text-center py-20">
                <h2 className="text-2xl font-semibold">No se encontraron productos</h2>
                <p className="text-muted-foreground mt-2">Parece que no hay productos activos en este momento. ¡Vuelve más tarde!</p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {products.map((product) => (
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
  return (
      <HomePageContent />
  );
}
