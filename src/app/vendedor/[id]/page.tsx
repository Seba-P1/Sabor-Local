
"use client";

import { useProducts } from "@/hooks/use-products";
import { useSellers } from "@/hooks/use-sellers";
import { useParams } from "next/navigation";
import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Phone, MapPin } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";

export default function SellerProfilePage() {
  const { products } = useProducts();
  const { getSellerById } = useSellers();
  const params = useParams();
  const sellerId = params.id as string;

  const seller = getSellerById(sellerId);
  const sellerProducts = products.filter(p => p.seller.id === sellerId);

  if (!seller) {
    return <AuthLoader />;
  }
  
  return (
    <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <section className="mb-12 flex flex-col items-center text-center">
                 <Avatar className="h-24 w-24 mb-4 ring-4 ring-primary ring-offset-4 ring-offset-background">
                    <AvatarImage src={seller.avatar} alt={seller.name} />
                    <AvatarFallback className="text-4xl"><User /></AvatarFallback>
                </Avatar>
                <h1 className="text-4xl font-bold font-headline">{seller.name}</h1>
                <p className="text-muted-foreground mt-2 max-w-xl">{seller.bio || 'Explora todos los productos de este vendedor.'}</p>
                 <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-4 text-muted-foreground">
                    {seller.address && (
                        <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            <span>{seller.address}</span>
                        </div>
                    )}
                    {seller.phone && (
                         <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            <span>{seller.phone}</span>
                        </div>
                    )}
                </div>
            </section>
            
            <section>
                <h2 className="text-3xl font-bold mb-8 font-headline">Productos de {seller.name}</h2>
                {sellerProducts.length > 0 ? (
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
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
