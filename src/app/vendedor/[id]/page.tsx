"use client";

import { useParams, useRouter } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Truck, Star, Info, Clock, MessageSquare, ChefHat, Store, Pizza, Coffee, Cake, UtensilsCrossed, ArrowLeft, Share2, Heart, ShoppingCart, Bike } from "lucide-react";
import { AuthLoader } from "@/components/auth-loader";
import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { Product, PublicUserProfile, Rating, DayOfWeek, SellerProfileData } from "@/types";
import { createClient } from "@/lib/supabase/client";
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
            <div className={cn("flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground", className)}>
                <Star className="h-4 w-4 text-muted-foreground" />
                <span>Sin calificaciones</span>
            </div>
        );
    }
    return (
        <div className={cn("flex items-center gap-1.5 font-medium text-foreground", className)}>
            <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
            <span className="font-bold text-sm">{reputation.average.toFixed(1)}</span>
            <span className="text-xs text-muted-foreground hover:underline cursor-pointer">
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
  const supabase = useMemo(() => createClient(), []);

  const isFavorited = useMemo(() =>
    userProfile?.buyer_profile?.favoriteSellers?.includes(sellerId) ?? false,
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
        const { data: sellerData, error: sellerError } = await supabase
            .from('users')
            .select('*')
            .eq('id', sellerId)
            .single();
        
        if (sellerError || !sellerData || !sellerData.roles.includes('seller')) {
            throw new Error("Vendedor no encontrado");
        }

        const { data: productsData, error: productsError } = await supabase
            .from('products')
            .select('*')
            .eq('seller_id', sellerId)
            .eq('is_active', true);
        
        if(productsError) throw productsError;

        const { data: ratingsData, error: ratingsError } = await supabase
            .from('ratings')
            .select('*')
            .eq('rated_user_id', sellerId);
        
        if(ratingsError) throw ratingsError;

        const publicProfile: PublicUserProfile = {
            id: sellerData.id,
            name: sellerData.display_name || '',
            avatar: sellerData.avatar_url || '',
            roles: sellerData.roles as any[],
            seller_profile: {
                storeName: sellerData.seller_business_name || '',
                bio: sellerData.seller_description || '',
                avatar: sellerData.avatar_url || '',
                reputation: { average: sellerData.seller_reputation || 0, count: 0 },
            }
        };

        setSeller(publicProfile);

        const products: Product[] = productsData.map((p: any) => ({
             id: p.id,
             name: p.name,
             description: p.description,
             basePrice: p.price,
             images: [p.image_url],
             category: p.category,
             stock: p.stock,
             isActive: p.is_active,
             sellerId: p.seller_id,
             seller: publicProfile,
             createdAt: p.created_at,
             variants: [],
        }));
        setSellerProducts(products);
        setSellerRatings(ratingsData as Rating[]);

      } catch (error) {
        console.error("Error al obtener el perfil del vendedor:", error);
        setSeller(null);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSellerData();
  }, [sellerId, supabase]);

  const handleShare = useCallback(async () => {
      if (!seller) return;
      const shareData = {
          title: seller.seller_profile?.storeName || seller.name,
          text: seller.seller_profile?.bio || `Mira los productos de ${seller.seller_profile?.storeName || seller.name}`,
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
      <div className="flex flex-col min-h-screen bg-background">
        <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 text-center text-foreground">
          <p>Vendedor no encontrado.</p>
        </main>
      </div>
    );
  }
 
  const sellerProfileData = seller.seller_profile;
  const workingDays = sellerProfileData?.workingDays || [];
  const shifts = sellerProfileData?.shifts || [];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <div className="w-full">
        {/* BANNER */}
        <div className="relative w-full h-48 sm:h-56 bg-muted">
            {seller.seller_profile?.bannerUrl ? (
            <Image
                src={seller.seller_profile.bannerUrl}
                alt={`Banner de ${seller.seller_profile.storeName}`}
                fill
                className="object-cover"
                priority
            />
            ) : (
            <BannerConPattern />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        </div>

        {/* HEADER CON BOTONES FIJOS - OCULTO EN PANTALLAS GRANDES */}
        <header className="fixed top-0 left-0 right-0 z-50 lg:hidden">
            <div className="container mx-auto flex items-center justify-between px-4 py-3">
            <Button
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
                className="p-2 bg-background/40 hover:bg-background/60 rounded-full transition-colors backdrop-blur-sm"
            >
                <ArrowLeft className="w-5 h-5 text-white" />
            </Button>

            <div className="flex items-center gap-2">
                <FavoritesSheet>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="p-2 bg-background/40 hover:bg-background/60 rounded-full transition-colors backdrop-blur-sm"
                    >
                        <Heart className="w-5 h-5 text-white" />
                    </Button>
                </FavoritesSheet>

                <Button variant="ghost" size="icon" onClick={handleShare} className="p-2 bg-background/40 hover:bg-background/60 rounded-full transition-colors backdrop-blur-sm">
                <Share2 className="w-5 h-5 text-white" />
                </Button>

                <CartSheet>
                    <Button variant="ghost" size="icon" className="relative p-2 bg-background/40 hover:bg-background/60 rounded-full transition-colors backdrop-blur-sm">
                    <ShoppingCart className="w-5 h-5 text-white" />
                    {cartCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs font-bold rounded-full flex items-center justify-center">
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
            <Avatar className="h-20 w-20 sm:h-24 sm:w-24 rounded-full border-4 border-background bg-muted shadow-xl">
                {sellerProfileData?.avatar ? (
                    <AvatarImage src={sellerProfileData.avatar} alt={sellerProfileData.storeName || seller.name} className="object-cover" />
                ) : (
                    <AvatarFallback className="bg-gradient-to-br from-primary to-orange-400 text-primary-foreground">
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
                background: 'linear-gradient(to bottom, hsl(var(--border)), transparent)',
                padding: '1.5px',
                WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude'
              }}
            ></div>
            
            {/* Card con fondo degradado - ALTURA REDUCIDA */}
            <Card className="bg-gradient-to-b from-card to-background border-0 relative z-10">
              <CardContent className="pt-10 sm:pt-12 pb-3 px-4 sm:px-6"> {/* Reducido 15% en altura */}
                {/* Grid de dos columnas - INFORMACIÓN MÁS A LA DERECHA */}
                <div className="flex">
                  {/* Columna izquierda: espacio para avatar - AHORA MÁS PEQUEÑA */}
                  <div className="w-16 sm:w-20 flex-shrink-0"></div>
                  
                  {/* Columna derecha: Nombre, calificaciones y envío - MÁS A LA DERECHA */}
                  <div className="flex-grow flex flex-col justify-center items-start space-y-1.5 pl-4 sm:pl-6"> {/* Aumentado padding-left */}
                    {/* NOMBRE DEL LOCAL - MÁS GRANDE Y MÁS A LA DERECHA */}
                    <h1 className="text-xl sm:text-3xl md:text-4xl font-semibold font-headline text-foreground leading-tight w-full break-words">
                      {sellerProfileData?.storeName || seller.name}
                    </h1>
                    
                    {/* Reputación - MÁS A LA DERECHA */}
                    <div className="flex items-center gap-1.5">
                      <Star className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-400 fill-yellow-400 flex-shrink-0" />
                      {sellerProfileData?.reputation && sellerProfileData.reputation.count > 0 ? (
                        <>
                          <span className="font-bold text-sm sm:text-base text-foreground">{sellerProfileData.reputation.average.toFixed(1)}</span>
                          <span className="text-xs sm:text-sm text-muted-foreground">
                            ({sellerProfileData.reputation.count})
                          </span>
                        </>
                      ) : (
                        <span className="text-xs sm:text-sm text-muted-foreground">Sin calificaciones</span>
                      )}
                    </div>
                    
                    {/* Envío - MÁS A LA DERECHA */}
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
                      <Bike className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 flex-shrink-0" />
                      <span>{formatShippingPrice(sellerProfileData?.shippingPrice)}</span>
                    </div>
                  </div>
                </div>

                {/* Separador */}
                <div className="my-3 border-t border-border/50"></div>

                {/* Botones de acción - CENTRADOS HORIZONTALMENTE */}
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {/* Botón Delivery - MISMO ESTILO QUE RETIRO */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1.5 bg-card hover:bg-muted border-border text-foreground px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all"
                  >
                    <Bike className="w-3.5 h-3.5 sm:w-4 sm:w-4 text-green-500" />
                    <span>Delivery</span>
                  </Button>

                  {/* Botón Retiro en local */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1.5 bg-card hover:bg-muted border-border text-foreground px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all"
                  >
                    <Store className="w-3.5 h-3.5 sm:w-4 sm:w-4" />
                    <span>Retiro</span>
                  </Button>

                  {/* Botón Favorito */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="p-2 h-9 w-9 bg-card hover:bg-muted rounded-full transition-all flex-shrink-0"
                    onClick={handleFavoriteToggle}
                  >
                    <Heart
                      className={cn('w-4 h-4 sm:w-5 sm:w-5 transition-all', isFavorited ? 'fill-red-500 text-red-500' : 'text-foreground')}
                    />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
     
      {/* CONTENIDO PRINCIPAL - ESPACIO PARA HEADER FIJADO */}
      <main className="mt-4"> {/* Añadido margen superior para compensar header fijo */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Tabs defaultValue="menu" className="w-full">
                 <div className="overflow-x-auto whitespace-nowrap scrollbar-hide">
                    <TabsList className="w-full grid grid-cols-4 gap-0 h-auto p-0 bg-transparent border-b border-border shadow-none">
                        <TabsTrigger value="menu" className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:text-muted-foreground/80 transition-colors">Menú</TabsTrigger>
                        <TabsTrigger value="info" className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:text-muted-foreground/80 transition-colors">Info</TabsTrigger>
                        <TabsTrigger value="schedule" className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:text-muted-foreground/80 transition-colors">Horarios</TabsTrigger>
                        <TabsTrigger value="reviews" className="text-xs xs:text-sm sm:text-base px-2 py-2 xs:px-3 xs:py-2.5 whitespace-nowrap bg-transparent shadow-none rounded-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:text-muted-foreground/80 transition-colors">Opiniones</TabsTrigger>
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
                        <p className="text-center text-muted-foreground py-10">Este vendedor no tiene productos disponibles en este momento.</p>
                    )}
                </TabsContent>
                 <TabsContent value="info" className="mt-6">
                    <Card className="bg-card border-border text-foreground"><CardContent className="p-6"><p>{sellerProfileData?.bio || 'Este vendedor aún no ha agregado una descripción.'}</p></CardContent></Card>
                 </TabsContent>
                 <TabsContent value="schedule" className="mt-6">
                    <Card className="bg-card border-border text-foreground">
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
                                <Card key={rating.id} className="p-4 bg-card border-border text-foreground">
                                     <div className="flex items-start gap-4">
                                        <Avatar className="h-10 w-10">
                                            <AvatarFallback><User/></AvatarFallback>
                                        </Avatar>
                                        <div className="flex-grow">
                                            <div className="flex items-center justify-between">
                                                <p className="font-semibold">Anónimo</p>
                                                <div className="flex items-center gap-1">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star key={i} className={cn("h-4 w-4", i < rating.score ? "text-yellow-400 fill-yellow-400" : "text-gray-400 dark:text-gray-600")} />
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
