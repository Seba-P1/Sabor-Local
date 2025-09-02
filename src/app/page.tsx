
"use client";

import React, { useEffect, useState, useMemo } from "react";
import { getFirestore, collectionGroup, query, where, orderBy, limit, getDocs, collection, documentId } from "firebase/firestore";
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

function HomePageContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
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
          orderBy("createdAt", "desc"),
          limit(50)
        );

        const querySnapshot = await getDocs(productsQuery);
        console.log(`[HomePage] Snapshot received, size: ${querySnapshot.size}`);

        if (querySnapshot.empty) {
          setProducts([]);
          setSellersWithProducts([]);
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
          setSellersWithProducts([]);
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
        
        const activeSellers = Array.from(sellersMap.values());

        console.log(`[HomePage] Enrichment complete. Products: ${enrichedProducts.length}, Sellers: ${activeSellers.length}`);
        setProducts(enrichedProducts);
        setSellersWithProducts(activeSellers);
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
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}
        </div>
      </div>
      <div>
        <Skeleton className="h-8 w-56 mb-8" />
        <div className="flex flex-col gap-6">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-[135px] w-full rounded-xl" />)}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <pre className="text-xs opacity-70 p-2 rounded bg-yellow-50 dark:bg-yellow-900/20 mb-4 whitespace-pre-wrap">
          {JSON.stringify({
            loading,
            productsCount: products.length, 
            sellersCount: sellersWithProducts.length,
            error: error ? { code: error.code, message: error.message } : null
          }, null, 2)}
        </pre>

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
                <h2 className="text-3xl font-bold font-headline mb-6 flex items-center gap-3">
                    <ChefHat className="h-8 w-8 text-primary" />
                    Cocineros de acá
                </h2>
                {sellersWithProducts.length > 0 ? (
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
