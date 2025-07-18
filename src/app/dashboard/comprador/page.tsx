
"use client";

import { useState, useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import { useAuth } from '@/hooks/use-auth';
import { useOrders } from '@/hooks/use-orders';
import { useBuyers } from '@/hooks/use-buyers';
import type { Order, OrderStatus, Buyer, Seller } from '@/types';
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
import { Clock, CookingPot, CheckCircle, XCircle, Package, Store, Truck, ClipboardList, User as UserIcon, Phone, MapPin, Star } from 'lucide-react';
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

function DeliveryRating({ order }: { order: Order }) {
    const { getDeliveryPersonById, addRating } = useDeliveryPersons();
    const { setDeliveryAsRated } = useOrders();
    const [hoverRating, setHoverRating] = useState(0);
    const [currentRating, setCurrentRating] = useState(0);

    if (!order.deliveryPersonId) return null;

    const deliveryPerson = getDeliveryPersonById(order.deliveryPersonId);

    const handleRating = (rating: number) => {
        if (!deliveryPerson) return;
        addRating(deliveryPerson.id, rating);
        setDeliveryAsRated(order.id);
    }
    
    return (
        <Card className="bg-blue-50 border-blue-200 p-4 mt-4">
            <CardHeader className="p-0 pb-2">
                <CardTitle className="text-base">¡Valora la entrega!</CardTitle>
                <CardDescription className="text-sm">Califica el servicio de {deliveryPerson?.name || 'tu repartidor'}.</CardDescription>
            </CardHeader>
            <CardContent className="p-0 flex flex-col sm:flex-row items-center justify-between">
                <div className="flex items-center gap-1 my-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            className={cn(
                                "h-6 w-6 cursor-pointer",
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
                <Button 
                    size="sm" 
                    disabled={currentRating === 0} 
                    onClick={() => handleRating(currentRating)}
                    className="w-full sm:w-auto"
                >
                    Enviar Calificación
                </Button>
            </CardContent>
        </Card>
    )
}

export default function BuyerDashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { orders, updateOrderStatus } = useOrders();
  const { getBuyerById, updateBuyer } = useBuyers();
  const { getSellerById } = useSellers();
  const { toast } = useToast();
  const [currentBuyer, setCurrentBuyer] = useState<Buyer | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<BuyerFormValues>({
    resolver: zodResolver(buyerSchema)
  });

  useEffect(() => {
    if (user) {
      const buyerData = getBuyerById(user.uid);
      if (buyerData) {
        setCurrentBuyer(buyerData);
        reset(buyerData);
      } else {
        const newBuyer = {
          id: user.uid,
          name: user.displayName || 'Comprador Anónimo',
          email: user.email || '',
          phone: '',
        };
        updateBuyer(newBuyer);
        setCurrentBuyer(newBuyer);
        reset(newBuyer);
      }
    }
  }, [user, getBuyerById, updateBuyer, reset]);

  if (loading || !currentBuyer) {
    return <AuthLoader />;
  }

  if (!user) {
    router.push('/login?redirect=/dashboard/comprador');
    return <AuthLoader />;
  }

  const buyerOrders = orders
    .filter(o => o.buyer.id === user.uid)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const onProfileSubmit: SubmitHandler<BuyerFormValues> = (data) => {
    if (currentBuyer) {
      const updatedBuyer = { ...currentBuyer, ...data };
      updateBuyer(updatedBuyer);
      setCurrentBuyer(updatedBuyer);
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
    <div className="flex flex-col min-h-screen bg-muted/20">
      <Header />
      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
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
                                    const seller = getSellerById(order.sellerId);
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
                                                    {order.items.map(item => (
                                                        <li key={item.id}>{item.quantity}x {item.name} ({formatPrice(item.price)} c/u)</li>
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

                                            {order.status === 'entregado' && order.shippingOption === 'delivery' && !order.isDeliveryRated && (
                                                <DeliveryRating order={order} />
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
    </div>
  );
}
