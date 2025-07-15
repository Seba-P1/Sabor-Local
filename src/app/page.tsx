
"use client"

import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import { Flame, Store, Tag, Users, Utensils, Pizza, IceCream, Sandwich, CakeSlice, ShoppingBasket, Beer, Star } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useProducts } from "@/hooks/use-products";
import { useSellers } from "@/hooks/use-sellers";
import { AuthLoader } from "@/components/auth-loader";
import type { Seller } from "@/types";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useMemo, useState, useEffect } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";

const categoryIcons: { [key: string]: React.ElementType } = {
  "Pizzas": Pizza,
  "Hamburguesas": Utensils,
  "Helados": IceCream,
  "Sándwiches": Sandwich,
  "Postres": CakeSlice,
  "Promociones": Tag,
  "Combos": ShoppingBasket,
  "Bebidas": Beer,
  "Empanadas": Utensils,
  "Carnes": Utensils,
  "Panadería": CakeSlice,
  "Sushi": Utensils,
  "default": Utensils
};

function SellerCard({ seller }: { seller: Seller }) {
  return (
    <Link href={`/vendedor/${seller.id}`} className="group block">
      <Card className="overflow-hidden transition-all duration-300 hover:shadow-xl">
        <div className="flex">
          <div className="relative h-32 w-32 flex-shrink-0">
            <Image
              src={seller.avatar}
              alt={seller.name}
              fill
              className="object-cover"
            />
          </div>
          <div className="p-4 flex flex-col justify-between flex-grow">
            <div>
              <h3 className="font-bold text-lg">{seller.name}</h3>
              <p className="text-sm text-muted-foreground capitalize">{seller.sellerType}</p>
              <div className="flex items-center gap-1 text-sm text-yellow-500 mt-1">
                <Star className="h-4 w-4 fill-current" />
                <span className="font-bold text-foreground">4.7</span>
                <span className="text-muted-foreground">(1.3k+)</span>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Button size="sm" variant="destructive" className="bg-red-500 hover:bg-red-600">Ver productos</Button>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function CategoryButton({ category, selectedCategory, onClick }: { category: string, selectedCategory: string | null, onClick: (category: string | null) => void }) {
  const Icon = categoryIcons[category] || categoryIcons.default;
  const isSelected = selectedCategory === category;
  return (
    <Button
      variant={isSelected ? "secondary" : "ghost"}
      onClick={() => onClick(isSelected ? null : category)}
      className="flex flex-col items-center justify-center h-24 w-24 p-2 gap-2 rounded-lg shrink-0"
    >
      <div className={`flex items-center justify-center h-12 w-12 rounded-full ${isSelected ? 'bg-primary/20' : 'bg-muted'}`}>
        <Icon className={`h-6 w-6 ${isSelected ? 'text-primary' : 'text-foreground'}`} />
      </div>
      <span className="text-xs font-medium truncate">{category}</span>
    </Button>
  );
}

const HomeSkeleton = () => (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <section className="mb-8 sm:mb-12">
            <Skeleton className="h-8 w-48 mb-4" />
            <div className="flex space-x-4 pb-4">
                {[...Array(6)].map((_, i) => (
                    <div key={i} className="flex flex-col items-center gap-2">
                        <Skeleton className="h-16 w-16 rounded-full" />
                        <Skeleton className="h-4 w-16" />
                    </div>
                ))}
            </div>
        </section>
        <section>
            <Skeleton className="h-8 w-64 mb-6" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[...Array(4)].map((_, i) => (
                    <Card key={i} className="flex">
                        <Skeleton className="h-32 w-32" />
                        <div className="p-4 flex flex-col justify-between flex-grow space-y-2">
                            <Skeleton className="h-6 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-4 w-1/3" />
                            <div className="flex justify-end pt-4">
                                <Skeleton className="h-9 w-24" />
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        </section>
    </div>
);


export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const { products } = useProducts();
  const { sellers } = useSellers();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && products && sellers) {
      setIsLoading(false);
    }
  }, [authLoading, products, sellers]);
  
  const uniqueSellersWithProducts = useMemo(() => {
    if (!sellers || !products) return [];
    const productSellerIds = new Set(products.map(p => p.seller.id));
    return sellers.filter(seller => productSellerIds.has(seller.id));
  }, [sellers, products]);

  const categories = useMemo(() => {
    if (!products) return [];
    const cats = new Set(products.map(p => p.category));
    return Array.from(cats);
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!selectedCategory) {
      return products;
    }
    return products.filter(p => p.category === selectedCategory);
  }, [products, selectedCategory]);

  if (authLoading) {
      return <AuthLoader />;
  }

  if (!user) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-grow">
          <PantallaDeOportunidad />
        </main>
        <footer className="bg-muted/50 text-muted-foreground text-center p-6">
          <p>&copy; 2024 SaborLocalRC. Todos los derechos reservados.</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow">
        {isLoading ? (
          <HomeSkeleton />
        ) : (
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
            <section className="mb-8 sm:mb-12">
              <h2 className="text-xl sm:text-2xl font-bold mb-4 font-headline">
                Categorías
              </h2>
              <ScrollArea>
                <div className="flex space-x-4 pb-4">
                  {categories.map((category) => (
                    <CategoryButton
                      key={category}
                      category={category}
                      selectedCategory={selectedCategory}
                      onClick={setSelectedCategory}
                    />
                  ))}
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </section>

            <section>
              <h2 className="text-xl sm:text-2xl font-bold mb-6 sm:mb-8 font-headline">
                {selectedCategory ? `${selectedCategory}` : 'Cocineros de Acá'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {uniqueSellersWithProducts.map((seller) => (
                  <SellerCard key={seller.id} seller={seller} />
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
      <footer className="bg-muted/50 text-muted-foreground text-center p-6 mt-12">
        <p>&copy; 2024 SaborLocalRC. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}

    