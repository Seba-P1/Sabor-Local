"use client";

import { useParams, useRouter } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Truck, Star, Info, Clock, MessageSquare, ChefHat, Store, Pizza, Coffee, Cake, UtensilsCrossed, ArrowLeft, Share2, Heart, ShoppingCart } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";
import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { Product, PublicUserProfile, Rating, DayOfWeek } from "@/types";
import { db } from "@/lib/firebase";
import { doc, getDoc, collection, query, where, getDocs, orderBy } from "firebase/firestore";
import Image from "next/image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CartSheet } from "@/components/cart-sheet";
import { useCart } from "@/hooks/use-cart";
import { useUser } from "@/hooks/use-user";
import { FavoritesSheet } from "@/components/favorites-sheet";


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
            <div className={cn("flex items-center gap-2 text-xs sm:text-sm text-muted-foreground", className)}>
                <Star className="h-4 w-4 text-gray-300" />
                <span>Sin calificaciones</span>
            </div>
        );
    }
    return (
        <div className={cn("flex items-center gap-2 font-medium", className)}>
            <Star className="h-5 w-5 text-yellow-500 fill-yellow-400" />
            <span className="font-bold text-foreground">{reputation.average.toFixed(1)}</span>
            <span className="text-xs sm:text-sm text-muted-foreground hover:underline cursor-pointer">
                ({reputation.count} {reputation.count === 1 ? 'opinión' : 'opiniones'})
            </span>
        </div>
    )
}

function BannerConPattern() {
  return (
    <div className="relative w-full h-48 sm:h-64 overflow-hidden">
      
      {/* Gradiente base */}
      <div className="absolute inset-0 bg-gradient-to-br from-neutral-dark to-neutral-darker" />
      
      {/* Patrón SVG personalizado */}
      <svg className="absolute inset-0 w-full h-full opacity-10">
        <defs>
          <pattern id="food-pattern" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
            <circle cx="25" cy="25" r="2" fill="hsl(var(--primary))" />
            <circle cx="75" cy="75" r="2" fill="hsl(var(--primary))" />
            <path d="M 40 40 L 45 50 L 40 60 L 35 50 Z" fill="hsl(var(--primary))" opacity="0.5" />
            <circle cx="60" cy="40" r="3" fill="hsl(var(--primary))" opacity="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#food-pattern)" />
      </svg>
      
      {/* Iconos flotantes estratégicos (pocos, grandes) */}
      <div className="absolute inset-0">
        <Pizza className="absolute top-10 left-10 w-16 h-16 text-primary opacity-15 animate-pulse" style={{ animationDuration: '4s' }} />
        <UtensilsCrossed className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 text-primary opacity-10" />
        <Cake className="absolute bottom-12 right-12 w-14 h-14 text-primary opacity-20 animate-pulse" style={{ animationDuration: '5s' }} />
        <Coffee className="absolute top-16 right-20 w-12 h-12 text-primary opacity-12" />
      </div>
      
      {/* Gradiente overlay superior para fade out */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
      
    </div>
  );
}


function SellerInfoCard({ seller }: { seller: PublicUserProfile }) {
    const profile = seller.sellerProfile;

    return (
         <Card className="overflow-hidden shadow-none mx-4 sm:mx-auto sm:w-full sm:max-w-3xl -mt-16 sm:-mt-24 z-10 relative border">
            <CardContent className="p-4 sm:p-6">
                <div className="flex flex-row items-stretch gap-4">
                    <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg border-2 border-background flex-shrink-0 bg-muted overflow-hidden">
                        {profile?.avatar ? (
                            <Image src={profile.avatar} alt={profile.storeName || seller.name} fill className="object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary to-orange-400 text-white">
                                <ChefHat size={32} />
                            </div>
                        )}
                    </div>
                    <div className="flex flex-col justify-center flex-grow py-1 min-w-0">
                        <h1 className="text-xl sm:text-2xl font-bold font-headline truncate">{profile?.storeName || seller.name}</h1>
                        <ReputationBadge reputation={profile?.reputation} />
                    </div>
                </div>
                 <Separator className="my-4" />
                <div className="flex items-center justify-center gap-2">
                    <Button variant="outline" size="sm" className="text-xs px-3 py-2 xs:px-4 xs:py-2 [&_svg]:w-4 [&_svg]:h-4 xs:[&_svg]:w-5 xs:[&_svg]:h-5">
                      <Truck className="mr-2" />
                      Delivery
                    </Button>
                    <Button variant="outline" size="sm" className="text-xs px-3 py-2 xs:px-4 xs:py-2 [&_svg]:w-4 [&_svg]:h-4 xs:[&_svg]:w-5 xs:[&_svg]:h-5">
                      <Store className="mr-2" />
                      Retiro
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}


export default function SellerProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { cartCount } = useCart();
  const { userProfile, addFavoriteSeller, removeFavoriteSeller } = useUser();
  const sellerId = params.id as string;
  const [seller, setSeller] = useState<PublicUserProfile | null>(null);
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const [sellerRatings, setSellerRatings] = useState<Rating[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isFavorited = useMemo(() => 
    userProfile?.buyerProfile?.favoriteSellers?.includes(sellerId) ?? false,
    [userProfile, sellerId]
  );

  const handleFavoriteToggle = () => {
    if (!userProfile) {
        toast({
            variant: "destructive",
            title: "Inicia sesión",
            description: "Debes iniciar sesión para guardar favoritos.",
        });
        return;
    }
    if (isFavorited) {
        removeFavoriteSeller(sellerId);
    } else {
        addFavoriteSeller(sellerId);
    }
  };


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

  const handleShare = useCallback(async () => {
      if (!seller) return;
      const shareData = {
          title: seller.sellerProfile?.storeName || seller.name,
          text: seller.sellerProfile?.bio || `Mira los productos de ${seller.sellerProfile?.storeName || seller.name}`,
          url: window.location.href,
      };

      if (navigator.share && navigator.canShare(shareData)) {
          try {
            await navigator.share(shareData);
          } catch (error) {
            console.error('Error al compartir:', error);
          }
      } else {
          try {
              await navigator.clipboard.writeText(window.location.href);
              toast({
                  title: "Enlace copiado",
                  description: "El enlace del perfil del vendedor ha sido copiado al portapapeles.",
              });
          } catch (err) {
               console.error('Error al copiar el enlace:', err);
               toast({
                  variant: "destructive",
                  title: "Error",
                  description: "No se pudo copiar el enlace.",
              });
          }
      }
  }, [seller, toast]);


  if (isLoading) {
    return <AuthLoader />;
  }

  if (!seller) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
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
    <div className="flex flex-col min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <Button 
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="p-2 hover:bg-muted rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <div className="flex items-center gap-2">
            <FavoritesSheet>
                <Button 
                    variant="ghost"
                    size="icon"
                    className="p-2 hover:bg-muted rounded-full transition-colors"
                    >
                    <Heart 
                        className={cn('w-5 h-5 transition-all', isFavorited ? 'fill-red-500 text-red-500' : 'text-foreground')} 
                        onClick={handleFavoriteToggle}
                    />
                </Button>
            </FavoritesSheet>

            <Button variant="ghost" size="icon" onClick={handleShare} className="p-2 hover:bg-muted rounded-full transition-colors">
              <Share2 className="w-5 h-5" />
            </Button>

            <CartSheet>
                <Button variant="ghost" size="icon" className="relative p-2 hover:bg-muted rounded-full transition-colors">
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartCount}
                    </span>
                )}
                </Button>
            </CartSheet>
          </div>
        </div>
      </header>
      <main className="pt-14">
        <div>
            <div className="relative w-full h-48 sm:h-64 bg-muted">
                {seller.sellerProfile?.bannerUrl ? (
                <Image
                    src={seller.sellerProfile.bannerUrl}
                    alt={`Banner de ${seller.sellerProfile.storeName}`}
                    fill
                    className="object-cover"
                    priority
                />
                ) : (
                <BannerConPattern />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
            </div>
            
            <div className="relative px-4">
            <SellerInfoCard seller={seller} />
            </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Tabs defaultValue="menu" className="w-full">
                 <div className="overflow-x-auto whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <TabsList className="w-full grid grid-cols-4 gap-0 h-auto p-0 bg-transparent border-b border-border shadow-none">
                        <TabsTrigger value="menu" className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors">Menú</TabsTrigger>
                        <TabsTrigger value="info" className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors">Info</TabsTrigger>
                        <TabsTrigger value="schedule" className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors">Horarios</TabsTrigger>
                        <TabsTrigger value="reviews" className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors">Opiniones</TabsTrigger>
                    </TabsList>
                 </div>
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
