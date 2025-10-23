"use client";

import { useParams, useRouter } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Truck, Star, Info, Clock, MessageSquare, ChefHat, Store, Pizza, Coffee, Cake, UtensilsCrossed, ArrowLeft, Share2, Heart, ShoppingCart } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";
import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { Product, PublicUserProfile, Rating, DayOfWeek, SellerProfileData } from "@/types";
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
            <div className={cn("flex items-center gap-1.5 text-xs sm:text-sm text-gray-600 dark:text-neutral-text", className)}>
                <Star className="h-4 w-4 text-gray-500" />
                <span>Sin calificaciones</span>
            </div>
        );
    }
    return (
        <div className={cn("flex items-center gap-1.5 font-medium text-gray-900 dark:text-white", className)}>
            <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
            <span className="font-bold text-sm">{reputation.average.toFixed(1)}</span>
            <span className="text-xs text-gray-600 dark:text-neutral-text hover:underline cursor-pointer">
                ({reputation.count} {reputation.count === 1 ? 'opinión' : 'opiniones'})
            </span>
        </div>
    )
}

function BannerConPattern() {
  return (
    <div className="absolute inset-0">
      <Image
        src="/banner-pordefecto.png"
        alt="Banner por defecto"
        fill
        className="object-cover"
        priority
      />
    </div>
  );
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

  const formatShippingPrice = (price?: number) => {
    if (price !== undefined && price > 0) {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    }
    return "Consulta el Precio";
  }

  if (isLoading) {
    return <AuthLoader />;
  }

  if (!seller) {
    return (
      <div className="flex flex-col min-h-screen bg-white dark:bg-neutral-darkest">
        <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 text-center text-gray-900 dark:text-white">
          <p>Vendedor no encontrado.</p>
        </main>
      </div>
    );
  }
 
  const sellerProfile = seller.sellerProfile;
  const workingDays = sellerProfile?.workingDays || [];
  const shifts = sellerProfile?.shifts || [];

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-neutral-darkest">
      <div className="w-full">
        {/* BANNER */}
        <div className="relative w-full h-48 sm:h-56 bg-gray-100 dark:bg-muted">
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
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        </div>

        {/* HEADER CON BOTONES FIJOS */}
        <header className="fixed top-0 left-0 right-0 z-50">
            <div className="container mx-auto flex items-center justify-between px-4 py-3">
            <Button
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
                className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm"
            >
                <ArrowLeft className="w-5 h-5 text-white" />
            </Button>

            <div className="flex items-center gap-2">
                <FavoritesSheet>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm"
                    >
                        <Heart className="w-5 h-5 text-white" />
                    </Button>
                </FavoritesSheet>

                <Button variant="ghost" size="icon" onClick={handleShare} className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm">
                <Share2 className="w-5 h-5 text-white" />
                </Button>

                <CartSheet>
                    <Button variant="ghost" size="icon" className="relative p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm">
                    <ShoppingCart className="w-5 h-5 text-white" />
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

        {/* TARJETA DE PERFIL CON AVATAR SUPERPUESTO */}
        <div className="relative z-10 w-full max-w-4xl mx-auto px-4 -mt-20">
          {/* Avatar superpuesto - Mitad fuera, mitad dentro - LADO IZQUIERDO */}
          <div className="relative flex justify-start mb-[-40px] sm:mb-[-48px] z-20 pl-4 sm:pl-6">
            <Avatar className="h-20 w-20 sm:h-24 sm:w-24 rounded-full border-4 border-white dark:border-neutral-dark bg-gray-100 dark:bg-muted shadow-xl">
                {sellerProfile?.avatar ? (
                    <AvatarImage src={sellerProfile.avatar} alt={sellerProfile.storeName || seller.name} className="object-cover" />
                ) : (
                    <AvatarFallback className="bg-gradient-to-br from-primary to-orange-400 text-white">
                        <ChefHat className="w-10 h-10 sm:w-12 sm:h-12" />
                    </AvatarFallback>
                )}
            </Avatar>
          </div>

          {/* Card con información y DEGRADADO en fondo Y borde - ALTURA REDUCIDA 15% */}
          <div className="relative rounded-2xl overflow-hidden shadow-2xl">
            {/* Borde con degradado */}
            <div 
              className="absolute inset-0 rounded-2xl pointer-events-none" 
              style={{
                background: 'linear-gradient(to bottom, rgba(255,255,255,1), rgba(245,245,245,0)) dark:linear-gradient(to bottom, rgba(38, 38, 38, 1), rgba(10, 10, 10, 0))',
                padding: '1.5px',
                WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude'
              }}
            ></div>
            
            {/* Card con fondo degradado - ALTURA REDUCIDA */}
            <Card className="bg-gradient-to-b from-gray-50 to-white dark:from-neutral-dark dark:to-neutral-darkest border-0 relative z-10">
              <CardContent className="pt-10 sm:pt-12 pb-3 px-4 sm:px-6">
                {/* Grid de dos columnas - INFORMACIÓN MÁS A LA DERECHA */}
                <div className="flex">
                  {/* Columna izquierda: espacio para avatar - AHORA MÁS PEQUEÑA */}
                  <div className="w-16 sm:w-20 flex-shrink-0"></div>
                  
                  {/* Columna derecha: Nombre, calificaciones y envío - MÁS A LA DERECHA */}
                  <div className="flex-grow flex flex-col justify-center items-start space-y-1.5 pl-4 sm:pl-6">
                    {/* NOMBRE DEL LOCAL - MÁS GRANDE Y MÁS A LA DERECHA */}
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-headline text-gray-900 dark:text-white leading-tight w-full break-words">
                      {sellerProfile?.storeName || seller.name}
                    </h1>
                    
                    {/* Reputación - MÁS A LA DERECHA */}
                    <div className="flex items-center gap-1.5">
                      <Star className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-400 fill-yellow-400 flex-shrink-0" />
                      {sellerProfile?.reputation && sellerProfile.reputation.count > 0 ? (
                        <>
                          <span className="font-bold text-sm sm:text-base text-gray-900 dark:text-white">{sellerProfile.reputation.average.toFixed(1)}</span>
                          <span className="text-xs sm:text-sm text-gray-600 dark:text-neutral-text">
                            ({sellerProfile.reputation.count})
                          </span>
                        </>
                      ) : (
                        <span className="text-xs sm:text-sm text-gray-600 dark:text-neutral-text">Sin calificaciones</span>
                      )}
                    </div>
                    
                    {/* Envío - MÁS A LA DERECHA */}
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-600 dark:text-neutral-text">
                      <Truck className="h-4 w-4 sm:h-5 sm:w-5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                      <span>{formatShippingPrice(sellerProfile?.shippingPrice)}</span>
                    </div>
                  </div>
                </div>

                {/* Separador */}
                <div className="my-3 border-t border-gray-200 dark:border-neutral-border/50"></div>

                {/* Botones de acción - CENTRADOS HORIZONTALMENTE */}
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {/* Botón Delivery */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1.5 bg-gray-50 hover:bg-gray-100 border-gray-200 dark:bg-neutral-card dark:hover:bg-neutral-border dark:border-neutral-border text-gray-900 dark:text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all"
                  >
                    <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>Delivery</span>
                  </Button>

                  {/* Botón Retiro en local */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1.5 bg-gray-50 hover:bg-gray-100 border-gray-200 dark:bg-neutral-card dark:hover:bg-neutral-border dark:border-neutral-border text-gray-900 dark:text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all"
                  >
                    <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>Retiro</span>
                  </Button>

                  {/* Botón Favorito */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="p-2 h-9 w-9 bg-gray-50 hover:bg-gray-100 dark:bg-neutral-card dark:hover:bg-neutral-border rounded-full transition-all flex-shrink-0"
                    onClick={handleFavoriteToggle}
                  >
                    <Heart
                      className={cn('w-4 h-4 sm:w-5 sm:h-5 transition-all', isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-900 dark:text-white')}
                    />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
     
      {/* CONTENIDO PRINCIPAL - ESPACIO PARA HEADER FIJADO */}
      <main className="mt-4">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Tabs defaultValue="menu" className="w-full">
                 <div className="overflow-x-auto whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <TabsList className="w-full grid grid-cols-4 gap-0 h-auto p-0 bg-transparent border-b border-gray-200 dark:border-neutral-border shadow-none">
                        <TabsTrigger 
                          value="menu" 
                          className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-muted-foreground/80 transition-colors"
                        >
                          Menú
                        </TabsTrigger>
                        <TabsTrigger 
                          value="info" 
                          className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-muted-foreground/80 transition-colors"
                        >
                          Info
                        </TabsTrigger>
                        <TabsTrigger 
                          value="schedule" 
                          className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-muted-foreground/80 transition-colors"
                        >
                          Horarios
                        </TabsTrigger>
                        <TabsTrigger 
                          value="reviews" 
                          className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-muted-foreground/80 transition-colors"
                        >
                          Opiniones
                        </TabsTrigger>
                    </TabsList>
                 </div>
                 
                <TabsContent value="menu" className="mt-6">
                    {sellerProducts.length > 0 ? (
                        <div className="flex flex-col gap-4">
                        {sellerProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                        </div>
                    ) : (
                        <p className="text-center text-gray-600 dark:text-neutral-text py-10">
                          Este vendedor no tiene productos disponibles en este momento.
                        </p>
                    )}
                </TabsContent>
                 
                 <TabsContent value="info" className="mt-6">
                    <Card className="bg-gray-50 dark:bg-neutral-card border-gray-200 dark:border-neutral-border">
                      <CardContent className="p-6">
                        <p className="text-gray-900 dark:text-white">
                          {sellerProfile?.bio || 'Este vendedor aún no ha agregado una descripción.'}
                        </p>
                      </CardContent>
                    </Card>
                 </TabsContent>
                 
                 <TabsContent value="schedule" className="mt-6">
                    <Card className="bg-gray-50 dark:bg-neutral-card border-gray-200 dark:border-neutral-border">
                        <CardContent className="p-6 space-y-4">
                             {workingDays.length > 0 ? dayOrder.filter(d => workingDays.includes(d)).map(day => {
                                const dayShifts = shifts.filter(s => s.day === day);
                                return (
                                    <div key={day} className="flex justify-between items-center text-sm">
                                        <span className="font-semibold capitalize text-gray-900 dark:text-white">
                                          {dayTranslations[day]}
                                        </span>
                                        {dayShifts.length > 0 ? (
                                            <div className="flex flex-col items-end text-gray-700 dark:text-neutral-text">
                                                {dayShifts.map((shift, i) => (
                                                    <span key={i}>{shift.opening} - {shift.closing}</span>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-gray-600 dark:text-neutral-text">Todo el día</span>
                                        )}
                                    </div>
                                )
                             }) : (
                               <p className="text-gray-600 dark:text-neutral-text text-center">
                                 No hay horarios definidos.
                               </p>
                             )}
                        </CardContent>
                    </Card>
                 </TabsContent>
                 
                 <TabsContent value="reviews" className="mt-6">
                    {sellerRatings.length > 0 ? (
                        <div className="space-y-4">
                            {sellerRatings.map(rating => (
                                <Card key={rating.id} className="p-4 bg-gray-50 dark:bg-neutral-card border-gray-200 dark:border-neutral-border">
                                     <div className="flex items-start gap-4">
                                        <Avatar className="h-10 w-10">
                                            <AvatarFallback className="bg-gray-200 dark:bg-neutral-dark text-gray-700 dark:text-white">
                                              <User/>
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-grow">
                                            <div className="flex items-center justify-between">
                                                <p className="font-semibold text-gray-900 dark:text-white">Anónimo</p>
                                                <div className="flex items-center gap-1">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star 
                                                          key={i} 
                                                          className={cn("h-4 w-4", i < rating.score ? "text-yellow-400 fill-yellow-400" : "text-gray-300 dark:text-gray-600")} 
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="text-sm text-gray-600 dark:text-neutral-text mt-1">
                                              {rating.comment}
                                            </p>
                                        </div>
                                     </div>
                                </Card>
                            ))}
                        </div>
                    ) : (
                         <p className="text-center text-gray-600 dark:text-neutral-text py-10">
                           Este vendedor aún no ha recibido opiniones.
                         </p>
                    )}
                 </TabsContent>
            </Tabs>
        </div>
      </main>
    </div>
  );
}