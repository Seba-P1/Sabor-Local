

"use client";

import { useState, useEffect, useCallback } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import { useAuth } from '@/hooks/use-auth';
import { useOrders } from '@/hooks/use-orders';
import { useBuyers } from '@/hooks/use-buyers';
import type { Order, OrderStatus, Buyer, Seller, Rating, OrderItem, SelectedVariant } from '@/types';
import { useRouter } from 'next/navigation';

import { Header } from '@/components/header';
import { AuthLoader } from '@/components/auth-loader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Clock, CookingPot, CheckCircle, XCircle, Package, Store, Truck, ClipboardList, User as UserIcon, Phone, MapPin, Star, MessageSquareQuote, ShieldAlert } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useSellers } from '@/hooks/use-sellers';
import { useDeliveryPersons } from '@/hooks/use-delivery-persons';
import { useRatings } from '@/hooks/use-ratings';
import { Textarea } from '@/components/ui/textarea';

const buyerSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  phone: z.string().regex(/^[0-9-+\s()]*$/, "Número de teléfono inválido.").min(8, "El teléfono debe tener al menos 8 caracteres."),
});

type BuyerFormValues = z.infer<typeof buyerSchema>;

const statusConfig: Record<OrderStatus, { label: string; icon: React.ElementType; color: string }> = {
    pendiente: { label: 'Pendiente', icon: Clock, color: 'text-yellow-600 border-yellow-500 bg-yellow-50' },
    aceptado: { label: 'En Preparación', icon: CookingPot, color: 'text-blue-600 border-blue-500 bg-blue-50' },
    entregado: { label: 'Entregado', icon: CheckCircle, color: 'text-green-600 border-green-500 bg-green-50' },
    cancelado: { label: 'Cancelado', icon: XCircle, color: 'text-red-600 border-red-500 bg-red-50' },
};

function GeneralRating({ order, roleToRate, onRated }: { order: Order, roleToRate: 'seller' | 'buyer' | 'delivery', onRated: () => void }) {
    const { addRating } = useRatings();
    const { user } = useAuth();
    const { getSellerById } = useSellers();
    const { getBuyerById } = useBuyers();
    const [hoverRating, setHoverRating] = useState(0);
    const [currentRating, setCurrentRating] = useState(0);
    const [comment, setComment] = useState('');
    const [ratedUser, setRatedUser] = useState<Seller | Buyer | null>(null);

    useEffect(() => {
        const fetchRatedUser = async () => {
            if (!order) return;
            let userToRate = null;
            if (roleToRate === 'seller') {
                userToRate = await getSellerById(order.sellerId);
            } else if (order.buyer.id) {
                userToRate = await getBuyerById(order.buyer.id);
            }
            setRatedUser(userToRate);
        };
        fetchRatedUser();
    }, [order, getSellerById, getBuyerById, roleToRate]);
    
    const ratedRole = roleToRate === 'seller' ? 'vendedor' : 'comprador';

    const handleRating = async () => {
        if (!ratedUser || !user || currentRating === 0) return;
        
        await addRating({
            orderId: order.id,
            ratedByUserId: user.uid,
            ratedUserId: ratedUser.id,
            roleOfRatedUser: roleToRate,
            score: currentRating,
            comment: comment
        });

        onRated();
    }
    
    return (
        <Card className="bg-blue-50 border-blue-200 p-4 mt-4">
            <CardHeader className="p-0 pb-2">
                <CardTitle className="text-base">¡Valora al {ratedRole}!</CardTitle>
                <CardDescription className="text-sm">Califica tu experiencia con {ratedUser?.name || `el ${ratedRole}`}.</CardDescription>
            </CardHeader>
            <CardContent className="p-0 flex flex-col gap-4">
                <div className="flex items-center gap-1 my-2 self-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            className={cn(
                                "h-8 w-8 cursor-pointer",
                                (hoverRating >= star || currentRating >= star) 
                                    ? 'text-yellow-500 fill-yellow-400' 
                                    : 'text-gray-300'
                            )}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setCurrentRating(star)}
                        />
                    ))}
                </div>
                <Textarea 
                    placeholder="Deja un comentario (opcional)..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    maxLength={250}
                    className="bg-white"
                />
                <Button 
                    size="sm" 
                    disabled={currentRating === 0} 
                    onClick={handleRating}
                >
                    Enviar Calificación
                </Button>
            </CardContent>
        </Card>
    )
}


export default function BuyerDashboardPage() {
  const { user, loading: isAuthLoading } = useAuth();
  const router = useRouter();
  const { orders, updateOrderStatus, setSellerAsRated } = useOrders();
  const { updateBuyer, getBuyerById } = useBuyers();
  const { getSellerById, isLoaded: sellersLoaded } = useSellers();
  const { getRatingsForUser, isLoaded: ratingsLoaded } = useRatings();
  const { toast } = useToast();
  const [currentBuyer, setCurrentBuyer] = useState<Buyer | null>(null);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [buyerRatings, setBuyerRatings] = useState<Rating[]>([]);
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [sellersMap, setSellersMap] = useState<Map<string, Seller>>(new Map());

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<BuyerFormValues>({
    resolver: zodResolver(buyerSchema)
  });

  const fetchBuyerData = useCallback(async (firebaseUser: NonNullable<typeof user>) => {
    setIsPageLoading(true);
    try {
        let buyerData = await getBuyerById(firebaseUser.uid);
        if (!buyerData) {
            // The AuthProvider should have created a default profile.
            // If we are here, something is wrong, but we can try to recover.
            console.warn(`[BuyerDashboard] Buyer profile for ${firebaseUser.uid} not found. This should not happen.`);
             toast({
                variant: "destructive",
                title: "Error de Perfil",
                description: "No se pudo cargar tu perfil. Reintentando..."
            });
            // Give it a second for Firestore replication and retry
            await new Promise(resolve => setTimeout(resolve, 1500));
            buyerData = await getBuyerById(firebaseUser.uid);
        }
        
        if (buyerData) {
            setCurrentBuyer(buyerData);
            reset({ name: buyerData.name, phone: buyerData.phone });
        } else {
             // If still not found, then it's a critical error.
             throw new Error("Failed to load or create buyer profile after retry.");
        }

    } catch (error) {
        console.error("Error fetching or creating buyer profile:", error);
        toast({
            variant: "destructive",
            title: "Error de perfil",
            description: "No se pudo cargar tu perfil de comprador. Por favor, recarga la página."
        });
    } finally {
        setIsPageLoading(false);
    }
  }, [getBuyerById, reset, toast]);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    fetchBuyerData(user);
  }, [user, isAuthLoading, router, fetchBuyerData]);


  useEffect(() => {
      if(user && ratingsLoaded) {
          const fetchRatings = async () => {
              const ratings = await getRatingsForUser(user.uid);
              setBuyerRatings(ratings);
          }
          fetchRatings();
      }
  }, [user, ratingsLoaded, getRatingsForUser]);

  useEffect(() => {
    if(user && orders.length > 0) {
      const filteredOrders = orders
        .filter(o => o.buyer.id === user.uid)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setBuyerOrders(filteredOrders);
    }
  }, [user, orders]);
  
  useEffect(() => {
    const fetchSellers = async () => {
        const sellerIds = [...new Set(buyerOrders.map(o => o.sellerId))];
        const newSellersMap = new Map<string, Seller>();
        for (const id of sellerIds) {
            const seller = await getSellerById(id);
            if (seller) {
                newSellersMap.set(id, seller);
            }
        }
        setSellersMap(newSellersMap);
    };
    if (buyerOrders.length > 0 && sellersLoaded) {
        fetchSellers();
    }
  }, [buyerOrders, sellersLoaded, getSellerById]);

  if (isAuthLoading || isPageLoading) {
    return <AuthLoader />;
  }

  if (!currentBuyer) {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow flex items-center justify-center">
                <Alert variant="destructive" className="max-w-lg">
                    <ShieldAlert className="h-4 w-4" />
                    <AlertTitle>Error al Cargar el Perfil</AlertTitle>
                    <AlertDescription>
                        No pudimos cargar tu perfil de comprador. Por favor, intenta recargar la página o contacta a soporte.
                    </AlertDescription>
                </Alert>
            </main>
        </div>
    );
  }

  const onProfileSubmit: SubmitHandler<BuyerFormValues> = async (data) => {
    if (user) {
      await updateBuyer(user.uid, { name: data.name, phone: data.phone });
      setCurrentBuyer(prev => prev ? { ...prev, ...data } : null);
      toast({ title: "Perfil actualizado", description: "Tu información se ha guardado." });
    }
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "dd 'de' MMMM 'de' yyyy, HH:mm", { locale: es });
  };

  return (
    <>
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <h1 className="text-2xl sm:text-3xl font-bold font-headline mb-6 sm:mb-8">Mi Panel</h1>

        <Tabs defaultValue="orders" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="orders">Mis Pedidos</TabsTrigger>
                <TabsTrigger value="profile">Mi Perfil</TabsTrigger>
            </TabsList>
            <TabsContent value="profile" className="mt-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Mi Perfil de Comprador</CardTitle>
                        <CardDescription>Esta información se compartirá con el vendedor para coordinar la entrega.</CardDescription>
                    </CardHeader>
                    <form onSubmit={handleSubmit(onProfileSubmit)}>
                        <CardContent className="space-y-6">
                             <div className="space-y-2">
                                <Label htmlFor="buyerName">Tu Nombre</Label>
                                <Input id="buyerName" {...register("name")} />
                                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="buyerPhone">Teléfono de contacto</Label>
                                <Input id="buyerPhone" {...register("phone")} />
                                {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
                            </div>
                             <Separator />
                            <div>
                                <h3 className="text-lg font-semibold">Mi Reputación</h3>
                                 <div className="flex items-center gap-2 text-muted-foreground mt-2">
                                    <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                                    <span className="font-bold text-lg">{currentBuyer?.reputation?.average.toFixed(1) ?? 'N/A'}</span>
                                    <span className="text-sm">({currentBuyer?.reputation?.count ?? 0} calificaciones)</span>
                                </div>
                            </div>
                             <div>
                                <h4 className="font-semibold mb-2">Comentarios Recibidos:</h4>
                                {buyerRatings.length > 0 ? (
                                    <div className="space-y-4">
                                        {buyerRatings.slice(0, 5).map(rating => (
                                            <Card key={rating.id} className="p-3 bg-muted/50">
                                                <div className="flex items-center gap-2 mb-1">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star key={i} className={cn("h-4 w-4", i < rating.score ? "text-yellow-500 fill-yellow-500" : "text-gray-300")} />
                                                    ))}
                                                </div>
                                                <blockquote className="italic text-sm text-foreground">"{rating.comment}"</blockquote>
                                            </Card>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">Aún no has recibido comentarios.</p>
                                )}
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" className="w-full sm:w-auto">Guardar Cambios</Button>
                        </CardFooter>
                    </form>
                </Card>
            </TabsContent>
            <TabsContent value="orders" className="mt-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Historial de Pedidos</CardTitle>
                        <CardDescription>Aquí puedes ver todos tus pedidos, tanto los activos como los finalizados.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {buyerOrders.length > 0 ? (
                            <div className="space-y-6">
                                {buyerOrders.map(order => {
                                    if (!order.status || !statusConfig[order.status]) return null;
                                    const { icon: StatusIcon, label: statusLabel, color } = statusConfig[order.status];
                                    const seller = sellersMap.get(order.sellerId);
                                    return (
                                        <Card key={order.id} className="p-4">
                                            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                                                <div>
                                                    <p className="font-semibold text-lg">{formatPrice(order.totalPrice)}</p>
                                                    <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
                                                </div>
                                                <div className="flex flex-col gap-2 items-start sm:items-end w-full sm:w-auto">
                                                    <div className={cn("flex items-center gap-2 text-sm font-medium py-1 px-3 rounded-full border", color)}>
                                                        <StatusIcon className="h-4 w-4" />
                                                        <span>{statusLabel}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <Separator className="my-4" />
                                            
                                            <div className="mb-4">
                                                <h4 className="font-semibold flex items-center gap-2 mb-2"><Package/>Productos</h4>
                                                <ul className="space-y-1 text-sm list-disc pl-5 text-muted-foreground">
                                                    {order.items.map((item: OrderItem) => (
                                                        <li key={item.id}>
                                                            {item.quantity}x {item.name} ({formatPrice(item.price)} c/u)
                                                            {item.variants && item.variants.length > 0 && (
                                                                <ul className="list-[circle] pl-5 text-xs">
                                                                     {item.variants.flatMap(v => v.selectedOptions).map(opt => <li key={opt.id}>{opt.quantity}x {opt.label}</li>)}
                                                                </ul>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            <Separator className="my-4" />
                                            
                                            <div>
                                                <h4 className="font-semibold flex items-center gap-2 mb-2">Detalles de Entrega</h4>
                                                <div className="text-sm text-muted-foreground space-y-1">
                                                   <div className="flex items-center gap-2">
                                                        {order.shippingOption === 'delivery' ? <Truck /> : <Store />}
                                                        <span>{order.shippingOption === 'delivery' ? `Envío a: ${order.deliveryAddress}` : 'Retira en local'}</span>
                                                   </div>
                                                   {order.shippingOption === 'pickup' && seller && (
                                                       <>
                                                         <div className="flex items-center gap-2">
                                                            <MapPin className="h-4 w-4"/>
                                                            <span>{seller.address}</span>
                                                         </div>
                                                          <div className="flex items-center gap-2">
                                                            <Phone className="h-4 w-4"/>
                                                            <span>{seller.phone}</span>
                                                         </div>
                                                       </>
                                                   )}
                                                </div>
                                            </div>
                                            
                                            {order.status === 'aceptado' && (
                                            <>
                                                <Separator className="my-4"/>
                                                <div className="flex justify-end gap-2">
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button size="sm" className="bg-green-600 hover:bg-green-700 w-full sm:w-auto">
                                                                <CheckCircle/> Marcar como Recibido
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>¿Confirmar recepción?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    Al confirmar, el vendedor será notificado de que has recibido tu pedido. Esta acción no se puede deshacer.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => updateOrderStatus(order.id, 'entregado')}>
                                                                    Sí, lo recibí
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </>
                                            )}

                                            {order.status === 'entregado' && !order.isSellerRated && (
                                                <GeneralRating order={order} roleToRate="seller" onRated={() => setSellerAsRated(order.id)} />
                                            )}
                                        </Card>
                                    )
                                })}
                            </div>
                        ) : (
                            <Alert className="max-w-md mx-auto">
                                <ClipboardList className="h-4 w-4" />
                                <AlertTitle>¡No tienes pedidos!</AlertTitle>
                                <AlertDescription>
                                    Cuando realices una compra, aparecerá aquí. Explora los productos y haz tu primer pedido.
                                </AlertDescription>
                            </Alert>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
      </main>
    </>
  );
}
