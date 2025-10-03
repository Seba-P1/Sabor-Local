
"use client";

import { useParams } from "next/navigation";
import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Truck, Star, ChefHat } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import type { Product, PublicUserProfile } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";

export default function SellerProfilePage() {
  const params = useParams();
  const sellerId = params.id as string;
  const [seller, setSeller] = useState<PublicUserProfile | null>(null);
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!sellerId) return;

    const fetchSellerData = async () => {
      setIsLoading(true);
      try {
        // Paso 1: Obtener el perfil público del vendedor desde /publicUsers/{sellerId}
        const sellerRef = doc(db, "publicUsers", sellerId);
        const sellerSnap = await getDoc(sellerRef);

        if (!sellerSnap.exists() || !sellerSnap.data().roles.includes('seller')) {
          setSeller(null);
          setSellerProducts([]);
          setIsLoading(false);
          return;
        }
        
        const sellerData = { id: sellerSnap.id, ...sellerSnap.data() } as PublicUserProfile;
        setSeller(sellerData);
        
        // Paso 2: Obtener los productos del vendedor desde la ruta unificada /users/{sellerId}/products
        const productsQuery = query(
          collection(db, `users/${sellerId}/products`),
          where("isActive", "==", true)
        );
        const productsSnap = await getDocs(productsQuery);
        const productsData = productsSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          seller: sellerData, // Enriquecer con el perfil público ya obtenido
        } as Product));

        setSellerProducts(productsData);

      } catch (error) {
        console.error("Error al obtener el perfil del vendedor:", error);
        setSeller(null);
        setSellerProducts([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSellerData();
  }, [sellerId]);

  const profileTitle = seller?.sellerProfile?.storeName || seller?.name || 'Perfil de Vendedor';
  const reputation = seller?.sellerProfile?.reputation;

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
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <Card className="p-4 sm:p-6 mb-8 shadow-card-primary">
          <section className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-6">
            <Avatar className="h-24 w-24 sm:h-32 sm:w-32 ring-4 ring-primary ring-offset-4 ring-offset-background flex-shrink-0">
              <AvatarImage src={seller.sellerProfile?.avatar || undefined} alt={profileTitle} className="object-cover" />
              <AvatarFallback className="text-4xl"><ChefHat /></AvatarFallback>
            </Avatar>
            <div className="flex-grow">
              <h1 className="text-3xl sm:text-4xl font-bold font-headline">{profileTitle}</h1>
              <p className="text-muted-foreground mt-2 max-w-xl">{seller.sellerProfile?.bio || 'Explora todos los productos de este vendedor.'}</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 mt-4 text-sm text-muted-foreground">
                {reputation && reputation.count > 0 ? (
                    <div className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                      <span className="font-bold text-base">{reputation.average.toFixed(1)}</span>
                      <span className="text-sm">({reputation.count} calificaciones)</span>
                    </div>
                ) : (
                   <div className="flex items-center gap-2 text-sm">
                      <Star className="h-5 w-5 text-gray-300" />
                      <span>Sin calificaciones aún</span>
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
          ) : (
            <p className="text-center text-muted-foreground py-10">Este vendedor no tiene productos disponibles en este momento.</p>
          )}
        </section>
      </main>
    </div>
  );
}
