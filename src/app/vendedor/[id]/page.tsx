
"use client";

import { useParams } from "next/navigation";
import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Truck, Star, Info, Clock, MessageSquare, ChefHat, Store } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";
import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { Product, PublicUserProfile, Rating, DayOfWeek } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, collection, query, where, getDocs, orderBy } from "firebase/firestore";
import Image from "next/image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

const dayTranslations: Record<DayOfWeek, string> = {
  monday: "Lunes",
  tuesday: "Martes",
  wednesday: "Miércoles",
  thursday: "Jueves",
  friday: "Viernes",
  saturday: "Sábado",
  sunday: "Domingo",
};
const dayOrder: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];


function ReputationBadge({ reputation, className }: { reputation?: { average: number, count: number }, className?: string }) {
    if (!reputation || reputation.count === 0) {
        return (
            <div className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
                <Star className="h-4 w-4 text-gray-300" />
                <span>Sin calificaciones</span>
            </div>
        );
    }
    return (
        <div className={cn("flex items-center gap-2 font-medium", className)}>
            <Star className="h-5 w-5 text-yellow-500 fill-yellow-400" />
            <span className="font-bold text-foreground">{reputation.average.toFixed(1)}</span>
            <span className="text-sm text-muted-foreground hover:underline cursor-pointer">
                ({reputation.count} {reputation.count === 1 ? 'opinión' : 'opiniones'})
            </span>
        </div>
    )
}

function SellerInfoCard({ seller }: { seller: PublicUserProfile }) {
    const profile = seller.sellerProfile;

    return (
         <Card className="overflow-hidden shadow-lg mx-4 sm:mx-auto sm:w-full sm:max-w-3xl -mt-16 sm:-mt-24 z-10 relative">
            <CardContent className="p-4 sm:p-6">
                <div className="flex flex-row items-stretch gap-4">
                    <Avatar className="h-20 w-20 sm:h-24 sm:w-24 rounded-lg border-4 border-background flex-shrink-0">
                        <AvatarImage src={profile?.avatar} alt={profile?.storeName} className="object-cover rounded-md" />
                        <AvatarFallback className="rounded-md text-3xl bg-muted"><ChefHat /></AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col justify-between flex-grow py-1">
                        <h1 className="text-2xl sm:text-3xl font-bold font-headline">{profile?.storeName || seller.name}</h1>
                        <ReputationBadge reputation={profile?.reputation} />
                    </div>
                </div>
                 <Separator className="my-4" />
                <div className="flex items-center justify-center gap-2">
                    {/* Aquí iría la lógica para mostrar si ofrece delivery o no */}
                    <Badge variant="secondary" className="text-sm py-1 px-3"><Truck className="mr-2 h-4 w-4" />Delivery</Badge>
                    <Badge variant="secondary" className="text-sm py-1 px-3"><Store className="mr-2 h-4 w-4" />Retiro en local</Badge>
                </div>
            </CardContent>
        </Card>
    )
}


export default function SellerProfilePage() {
  const params = useParams();
  const sellerId = params.id as string;
  const [seller, setSeller] = useState<PublicUserProfile | null>(null);
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const [sellerRatings, setSellerRatings] = useState<Rating[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!sellerId) return;

    const fetchSellerData = async () => {
      setIsLoading(true);
      try {
        const sellerRef = doc(db, "publicUsers", sellerId);
        const productsQuery = query(collection(db, `users/${sellerId}/products`), where("isActive", "==", true));
        const ratingsQuery = query(collection(db, "ratings"), where("ratedUserId", "==", sellerId), where("roleOfRatedUser", "==", "seller"), orderBy("createdAt", "desc"));
        
        const [sellerSnap, productsSnap, ratingsSnap] = await Promise.all([
          getDoc(sellerRef),
          getDocs(productsQuery),
          getDocs(ratingsQuery)
        ]);
        
        if (!sellerSnap.exists() || !sellerSnap.data().roles.includes('seller')) {
          setSeller(null);
        } else {
          const sellerData = { id: sellerSnap.id, ...sellerSnap.data() } as PublicUserProfile;
          setSeller(sellerData);

          const productsData = productsSnap.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            seller: sellerData,
          } as Product));
          setSellerProducts(productsData);

          const ratingsData = ratingsSnap.docs.map(doc => doc.data() as Rating);
          setSellerRatings(ratingsData);
        }
      } catch (error) {
        console.error("Error al obtener el perfil del vendedor:", error);
        setSeller(null);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSellerData();
  }, [sellerId]);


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
  
  const sellerProfile = seller.sellerProfile;
  const workingDays = sellerProfile?.workingDays || [];
  const shifts = sellerProfile?.shifts || [];

  return (
    <div className="flex flex-col min-h-screen bg-muted/40">
      <Header />
      <main className="flex-grow">
        <div className="relative h-48 sm:h-64 w-full bg-muted">
            {/* Cover Image Placeholder */}
            <Image 
                src="https://picsum.photos/seed/restaurant/1200/400"
                alt={`Portada de ${sellerProfile?.storeName || seller.name}`}
                fill
                className="object-cover"
                data-ai-hint="restaurant food"
            />
             <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        </div>
        
        <SellerInfoCard seller={seller} />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Tabs defaultValue="menu" className="w-full">
                <TabsList className="grid w-full grid-cols-4 bg-card shadow-sm">
                    <TabsTrigger value="menu" className="data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary">Menú</TabsTrigger>
                    <TabsTrigger value="info" className="data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary">Info</TabsTrigger>
                    <TabsTrigger value="schedule" className="data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary">Horarios</TabsTrigger>
                    <TabsTrigger value="reviews" className="data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary">Opiniones</TabsTrigger>
                </TabsList>
                <TabsContent value="menu" className="mt-6">
                    {sellerProducts.length > 0 ? (
                        <div className="flex flex-col gap-6">
                        {sellerProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                        </div>
                    ) : (
                        <p className="text-center text-muted-foreground py-10">Este vendedor no tiene productos disponibles en este momento.</p>
                    )}
                </TabsContent>
                 <TabsContent value="info" className="mt-6">
                    <Card><CardContent className="p-6"><p>{sellerProfile?.bio || 'Este vendedor aún no ha agregado una descripción.'}</p></CardContent></Card>
                 </TabsContent>
                 <TabsContent value="schedule" className="mt-6">
                    <Card>
                        <CardContent className="p-6 space-y-4">
                             {workingDays.length > 0 ? dayOrder.filter(d => workingDays.includes(d)).map(day => {
                                const dayShifts = shifts.filter(s => s.day === day);
                                return (
                                    <div key={day} className="flex justify-between items-center text-sm">
                                        <span className="font-semibold capitalize">{dayTranslations[day]}</span>
                                        {dayShifts.length > 0 ? (
                                            <div className="flex flex-col items-end">
                                                {dayShifts.map((shift, i) => (
                                                    <span key={i}>{shift.opening} - {shift.closing}</span>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground">Todo el día</span>
                                        )}
                                    </div>
                                )
                             }) : <p className="text-muted-foreground text-center">No hay horarios definidos.</p>}
                        </CardContent>
                    </Card>
                 </TabsContent>
                 <TabsContent value="reviews" className="mt-6">
                    {sellerRatings.length > 0 ? (
                        <div className="space-y-4">
                            {sellerRatings.map(rating => (
                                <Card key={rating.id} className="p-4">
                                     <div className="flex items-start gap-4">
                                        <Avatar className="h-10 w-10">
                                            {/* En una app real, aquí se buscaría el perfil del comprador */}
                                            <AvatarFallback><User/></AvatarFallback>
                                        </Avatar>
                                        <div className="flex-grow">
                                            <div className="flex items-center justify-between">
                                                <p className="font-semibold">Anónimo</p>
                                                <div className="flex items-center gap-1">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star key={i} className={cn("h-4 w-4", i < rating.score ? "text-yellow-500 fill-yellow-400" : "text-gray-300")} />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-1">{rating.comment}</p>
                                        </div>
                                     </div>
                                </Card>
                            ))}
                        </div>
                    ) : (
                         <p className="text-center text-muted-foreground py-10">Este vendedor aún no ha recibido opiniones.</p>
                    )}
                 </TabsContent>
            </Tabs>
        </div>
      </main>
    </div>
  );
}
