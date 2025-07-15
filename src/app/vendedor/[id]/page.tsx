
"use client";

import { useProducts } from "@/hooks/use-products";
import { useParams, notFound } from "next/navigation";
import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";

export default function SellerProfilePage() {
  const { products } = useProducts();
  const params = useParams();
  const sellerId = params.id;

  if (!products) {
    return <AuthLoader />
  }

  const sellerProducts = products.filter(p => p.seller.id === sellerId);
  const seller = sellerProducts.length > 0 ? sellerProducts[0].seller : null;

  if (!seller) {
    // We could show a "Seller not found" page, but for now we redirect to home
    // A simple notFound() would work if we had a proper 404 page configured.
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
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
                <p className="text-muted-foreground mt-2">Explora todos los productos de este vendedor.</p>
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
