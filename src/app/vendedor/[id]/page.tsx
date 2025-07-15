
"use client";

import { useProducts } from "@/hooks/use-products";
import { useSellers } from "@/hooks/use-sellers";
import { useParams } from "next/navigation";
import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";
import { useMemo } from "react";
import type { SellerType } from "@/types";

export default function SellerProfilePage() {
  const { products } = useProducts();
  const { getSellerById } = useSellers();
  const params = useParams();
  const sellerId = params.id as string;

  const seller = getSellerById(sellerId);
  const sellerProducts = products.filter(p => p.seller.id === sellerId);

  const profileTitle = useMemo(() => {
    if (!seller) return 'Perfil de Vendedor';
    const type = seller.sellerType;
    switch(type) {
        case 'cocinero': return 'Perfil de Cocinero';
        case 'cocinera': return 'Perfil de Cocinera';
        case 'restaurante': return 'Perfil del Restaurante';
        case 'bar': return 'Perfil del Bar';
        case 'local': return 'Perfil del Local';
        default: return 'Perfil de Vendedor';
    }
  }, [seller]);

  if (!seller) {
    return <AuthLoader />;
  }
  
  return (
    <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
            <section className="mb-8 sm:mb-12 flex flex-col items-center text-center">
                 <Avatar className="h-20 w-20 sm:h-24 sm:w-24 mb-4 ring-4 ring-primary ring-offset-4 ring-offset-background">
                    <AvatarImage src={seller.avatar} alt={seller.name} className="object-cover" />
                    <AvatarFallback className="text-4xl"><User /></AvatarFallback>
                </Avatar>
                <h1 className="text-3xl sm:text-4xl font-bold font-headline">{seller.name}</h1>
                <p className="text-muted-foreground mt-2 max-w-xl text-base sm:text-lg">{seller.bio || 'Explora todos los productos de este vendedor.'}</p>
            </section>
            
            <section>
                <h2 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8 font-headline">Productos de {seller.name}</h2>
                {sellerProducts.length > 0 ? (
                     <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                        {sellerProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ): (
                    <p className="text-center text-muted-foreground">Este vendedor aún no tiene productos publicados.</p>
                )}
            </section>
        </main>
         <footer className="bg-muted/50 text-muted-foreground text-center p-6 mt-12">
            <p>&copy; 2024 SaborLocalRC. Todos los derechos reservados.</p>
        </footer>
    </div>
  )
}
