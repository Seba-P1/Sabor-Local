
"use client";

import { useProducts } from "@/hooks/use-products";
import { useSellers } from "@/hooks/use-sellers";
import { useParams } from "next/navigation";
import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Truck, Star } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";
import { useMemo, useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Seller, Product } from "@/types";

export default function SellerProfilePage() {
  const { getProductsBySeller } = useProducts();
  const { getSellerById, isLoaded: sellersLoaded } = useSellers();
  const params = useParams();
  const sellerId = params.id as string;
  const [seller, setSeller] = useState<Seller | null>(null);
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (sellersLoaded && sellerId) {
      const fetchSellerData = async () => {
        setIsLoading(true);
        const sellerData = await getSellerById(sellerId);
        setSeller(sellerData);
        if (sellerData) {
            const productsData = await getProductsBySeller(sellerId);
            setSellerProducts(productsData.filter(p => p.isActive && p.stock > 0));
        }
        setIsLoading(false);
      };
      fetchSellerData();
    }
  }, [sellersLoaded, sellerId, getSellerById, getProductsBySeller]);


  const profileTitle = useMemo(() => {
    if (!seller) return 'Perfil de Vendedor';
    const type = seller.sellerType;
    switch(type) {
        case 'cocinero': return 'Perfil de Cocinero';
        case 'cocinera': return 'Perfil de Cocinera';
        case 'restaurante': return 'Restaurante';
        case 'bar': return 'Bar';
        case 'local': return 'Local de Comida';
        default: return 'Perfil de Vendedor';
    }
  }, [seller]);

  const shippingInfo = useMemo(() => {
    if (!seller) return null;
    if (seller.shippingPrice && seller.shippingPrice > 0) {
      return `Envío: ${seller.shippingPrice.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 })}`;
    }
    return 'Envío a Acordar';
  }, [seller]);

  if (isLoading) {
    return <AuthLoader />;
  }

  if (!seller) {
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 text-center">
                <p>Vendedor no encontrado.</p>
            </main>
        </div>
    )
  }
  
  return (
    <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
            <Card className="p-4 sm:p-6 mb-8">
              <section className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-6">
                  <Avatar className="h-24 w-24 sm:h-32 sm:w-32 ring-4 ring-primary ring-offset-4 ring-offset-background flex-shrink-0">
                      <AvatarImage src={seller.avatar} alt={seller.name} className="object-cover" />
                      <AvatarFallback className="text-4xl"><User /></AvatarFallback>
                  </Avatar>
                  <div className="flex-grow">
                    <p className="text-sm text-primary font-semibold uppercase tracking-wider">{profileTitle}</p>
                    <h1 className="text-3xl sm:text-4xl font-bold font-headline">{seller.name}</h1>
                    <p className="text-muted-foreground mt-2 max-w-xl">{seller.bio || 'Explora todos los productos de este vendedor.'}</p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 mt-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                            <span className="font-bold text-base">{seller.reputation?.average.toFixed(1) ?? 'N/A'}</span>
                            <span className="text-sm">({seller.reputation?.count ?? 0} calificaciones)</span>
                        </div>
                         {shippingInfo && (
                            <div className="flex items-center gap-1.5 font-medium">
                                <Truck className="h-4 w-4" />
                                <span>{shippingInfo}</span>
                            </div>
                        )}
                    </div>
                  </div>
              </section>
            </Card>
            
            <section>
                <h2 className="text-2xl font-bold mb-6 sm:mb-8 font-headline">Menú</h2>
                {sellerProducts.length > 0 ? (
                     <div className="flex flex-col gap-6">
                        {sellerProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ): (
                    <p className="text-center text-muted-foreground py-10">Este vendedor no tiene productos disponibles en este momento.</p>
                )}
            </section>
        </main>
    </div>
  )
}
