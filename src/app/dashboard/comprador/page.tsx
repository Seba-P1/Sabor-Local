
"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import { useUser } from '@/hooks/use-user';
import { useOrders } from '@/hooks/use-orders';
import type { Order, OrderStatus, Seller, Rating, OrderItem, UserProfile, PublicUserProfile } from '@/types';
import { useRouter } from 'next/navigation';

import { AuthLoader } from '@/components/auth-loader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabNavigation } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Clock, CheckCircle, XCircle, Store, Truck, ClipboardList, User as UserIcon, Phone, MapPin, Star, MessageSquareQuote, Loader2, Calendar, ShoppingBag, CreditCard, ChevronRight, Settings, Bell, HelpCircle, LogOut } from 'lucide-react';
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
import { useRatings } from '@/hooks/use-ratings';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';


const buyerSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  phone: z.string().regex(/^[0-9-+\s()]*$/, "Número de teléfono inválido.").min(8, "El teléfono debe tener al menos 8 caracteres."),
});

type BuyerFormValues = z.infer<typeof buyerSchema>;


const statusConfig: Record<OrderStatus, { label: string; icon: React.ElementType; className: string }> = {
    pendiente: { label: 'Pendiente', icon: Clock, className: 'bg-yellow-600/20 text-yellow-500' },
    aceptado: { label: 'En preparación', icon: Clock, className: 'bg-blue-600/20 text-blue-500' },
    entregado: { label: 'Entregado', icon: CheckCircle, className: 'bg-green-600/20 text-green-500' },
    cancelado: { label: 'Cancelado', icon: XCircle, className: 'bg-red-600/20 text-red-500' },
};

function GeneralRating({ order, roleToRate, onRated }: { order: Order, roleToRate: 'seller' | 'buyer' | 'delivery', onRated: () => void }) {
    const { addRating } = useRatings();
    const { user } = useUser();
    const { getSellerById } = useSellers();
    const [hoverRating, setHoverRating] = useState(0);
    const [currentRating, setCurrentRating] = useState(0);
    const [comment, setComment] = useState('');
    const [ratedUser, setRatedUser] = useState<PublicUserProfile | null>(null);

    useEffect(() => {
        const fetchRatedUser = async () => {
            if (!order || !user) return;
            if (roleToRate === 'seller') {
                const seller = await getSellerById(order.sellerId);
                setRatedUser(seller);
            }
        };
        fetchRatedUser();
    }, [order, getSellerById, roleToRate, user]);
    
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
        <Card className="bg-neutral-800 border-neutral-700 p-4 mt-4">
            <CardHeader className="p-0 pb-2">
                <CardTitle className="text-base text-white">¡Valora al {ratedRole}!</CardTitle>
                <CardDescription className="text-sm text-gray-400">Califica tu experiencia con {ratedUser?.sellerProfile?.storeName || ratedUser?.name || `el ${ratedRole}`}.</CardDescription>
            </CardHeader>
            <CardContent className="p-0 flex flex-col gap-4">
                <div className="flex items-center gap-1 my-2 self-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            className={cn(
                                "h-8 w-8 cursor-pointer",
                                (hoverRating >= star || currentRating >= star) 
                                    ? 'text-orange-500 fill-orange-400' 
                                    : 'text-gray-600'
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
                    className="bg-neutral-900 border-neutral-700 text-white placeholder:text-gray-500"
                />
                <Button 
                    size="sm" 
                    disabled={currentRating === 0} 
                    onClick={handleRating}
                    className="bg-orange-600 hover:bg-orange-500 text-white"
                >
                    Enviar Calificación
                </Button>
            </CardContent>
        </Card>
    )
}

function OrderCard({ order, seller }: { order: Order, seller: PublicUserProfile | null }) {
    const { icon: StatusIcon, label: statusLabel, className: statusClassName } = statusConfig[order.status] || statusConfig.pendiente;

    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };

    return (
        <div className="bg-neutral-800 rounded-xl p-4 hover:bg-neutral-700/50 transition-colors cursor-pointer">
            <div className="flex items-center justify-between mb-3">
                <p className="text-sm sm:text-base font-semibold text-white">Pedido #{order.id.substring(0, 6)}</p>
                <Badge className={cn("px-3 py-1 text-xs font-medium", statusClassName)}>
                    <StatusIcon className="w-3 h-3 mr-1.5" />
                    {statusLabel}
                </Badge>
            </div>
            
            <div className="flex items-center gap-3 mb-3">
                <Avatar className="w-10 h-10 rounded-full">
                    <AvatarImage src={seller?.sellerProfile?.avatar} alt={seller?.sellerProfile?.storeName} className="object-cover" />
                    <AvatarFallback><Store className="w-5 h-5"/></AvatarFallback>
                </Avatar>
                <span className="text-sm sm:text-base text-white font-medium">{seller?.sellerProfile?.storeName || 'Vendedor'}</span>
            </div>

            <div className="space-y-2 text-xs sm:text-sm text-gray-400">
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <span>{format(new Date(order.createdAt), "dd MMM yyyy, HH:mm", { locale: es })}</span>
                </div>
                <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-gray-500" />
                    <span>{order.items.reduce((acc, item) => acc + item.quantity, 0)} productos</span>
                </div>
                <div className="flex items-center gap-2">
                     {order.shippingOption === 'delivery' ? <Truck className="w-4 h-4 text-gray-500" /> : <Store className="w-4 h-4 text-gray-500" />}
                    <span>{order.shippingOption === 'delivery' ? `Envío a: ${order.deliveryAddress}` : 'Retira en local'}</span>
                </div>
            </div>

            <div className="border-t border-neutral-700 pt-3 mt-3 flex items-center justify-between">
                <span className="text-base sm:text-lg font-bold text-white">{formatPrice(order.totalPrice)}</span>
                <span className="text-xs sm:text-sm text-orange-600 hover:text-orange-500 font-medium flex items-center gap-1">
                    Ver detalles <ChevronRight className="w-4 h-4"/>
                </span>
            </div>
             {order.status === 'entregado' && !order.isSellerRated && (
                <div className="pt-3 mt-3 border-t border-neutral-700">
                    <GeneralRating order={order} roleToRate="seller" onRated={() => {}} />
                </div>
            )}
        </div>
    )
}


export default function BuyerDashboardPage() {
  const { user, userProfile, isLoaded: userLoaded, updateUserProfile } = useUser();
  const router = useRouter();
  const { orders, loadUserOrders, isLoaded: ordersLoaded } = useOrders();
  const { getSellerById, isLoaded: sellersLoaded } = useSellers();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('mis-pedidos');

  const [sellersMap, setSellersMap] = useState<Map<string, PublicUserProfile>>(new Map());

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<BuyerFormValues>({
    resolver: zodResolver(buyerSchema)
  });
  
  useEffect(() => {
    if (!userLoaded) return;
    if (!user) {
      router.push('/login');
    }
  }, [user, userLoaded, router]);


  useEffect(() => {
    if (user && userLoaded) {
        loadUserOrders(user.uid);
    }
  }, [user, userLoaded, loadUserOrders]);

  useEffect(() => {
    if (userProfile) {
        reset({ name: userProfile.name, phone: userProfile.phone });
    }
  }, [userProfile, reset]);
  
  useEffect(() => {
    const fetchSellers = async () => {
        const sellerIds = [...new Set(orders.map(o => o.sellerId))];
        const newSellersMap = new Map<string, PublicUserProfile>();
        for (const id of sellerIds) {
            if (!sellersMap.has(id)) { // Fetch only if not already in map
                const seller = await getSellerById(id);
                if (seller) {
                    newSellersMap.set(id, seller);
                }
            }
        }
        if (newSellersMap.size > 0) {
            setSellersMap(prev => new Map([...prev, ...newSellersMap]));
        }
    };
    if (orders.length > 0 && sellersLoaded) {
        fetchSellers();
    }
  }, [orders, sellersLoaded, getSellerById, sellersMap]);

  if (!userLoaded || !user || !ordersLoaded) {
    return <AuthLoader />;
  }

  const onProfileSubmit: SubmitHandler<BuyerFormValues> = async (data) => {
    if (!user) return;
    
    const profileDataToSave: Partial<UserProfile> = {
        name: data.name,
        phone: data.phone,
    };

    await updateUserProfile(profileDataToSave);
    toast({ title: "Perfil actualizado", description: "Tu información se ha guardado." });
  };
  
  const buyerOrders = useMemo(() => orders.filter(o => o.buyer.id === user?.uid), [orders, user]);
  
  const TABS = [
      { id: 'mis-pedidos', label: 'Mis Pedidos' },
      { id: 'mi-perfil', label: 'Mi Perfil' },
  ]

  const handleLogout = async () => {
    // Implement logout functionality here
    console.log("Cerrar sesión");
  };
  
  const profileOptions = [
    { label: "Editar perfil", icon: <UserIcon className="w-5 h-5 text-gray-400"/>, action: () => setActiveTab('mi-perfil') },
    { label: "Direcciones guardadas", icon: <MapPin className="w-5 h-5 text-gray-400"/>, action: () => {} },
    { label: "Métodos de pago", icon: <CreditCard className="w-5 h-5 text-gray-400"/>, action: () => {} },
    { label: "Notificaciones", icon: <Bell className="w-5 h-5 text-gray-400"/>, action: () => {} },
    { label: "Ayuda y soporte", icon: <HelpCircle className="w-5 h-5 text-gray-400"/>, action: () => router.push('/legal') },
    { label: "Cerrar sesión", icon: <LogOut className="w-5 h-5 text-red-500"/>, action: handleLogout, className: "text-red-500" },
  ];

  return (
    <div className="container mx-auto px-4 sm:px-6 md:px-8 py-6">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-6 pt-12 md:pt-0">Mi Panel</h1>

        <TabNavigation tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />
        
        <div className="mt-6">
            <TabsContent value="mis-pedidos" className={cn(activeTab !== 'mis-pedidos' && 'hidden')}>
                 <div className="bg-neutral-900 rounded-2xl p-4 sm:p-6">
                     <div className="mb-6">
                        <h2 className="text-xl sm:text-2xl font-bold text-white mb-3">Historial de Pedidos</h2>
                        <p className="text-sm sm:text-base text-gray-400 leading-relaxed">
                            Aquí puedes ver todos tus pedidos, tanto los activos como los finalizados.
                        </p>
                    </div>

                     {buyerOrders.length > 0 ? (
                        <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
                            {buyerOrders.map(order => (
                                <OrderCard key={order.id} order={order} seller={sellersMap.get(order.sellerId) || null}/>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="w-20 h-20 rounded-full bg-neutral-800 flex items-center justify-center mb-4">
                                <svg className="w-10 h-10 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-gray-300 mb-2">¡No tienes pedidos!</h3>
                            <p className="text-sm text-gray-500 max-w-xs leading-relaxed">
                                Cuando realices una compra, aparecerá aquí. Explora los productos y haz tu primer pedido.
                            </p>
                        </div>
                    )}
                 </div>
            </TabsContent>
            <TabsContent value="mi-perfil" className={cn(activeTab !== 'mi-perfil' && 'hidden')}>
                <div className="bg-neutral-900 rounded-2xl p-4 sm:p-6">
                    <div className="mb-6">
                        <h2 className="text-xl sm:text-2xl font-bold text-white mb-3">Mi Perfil</h2>
                        <p className="text-sm sm:text-base text-gray-400 leading-relaxed">
                           Gestiona tu información personal y preferencias.
                        </p>
                    </div>

                    {userProfile && (
                        <>
                            <Avatar className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover mx-auto mb-4 border-2 border-neutral-700">
                                <AvatarImage src={userProfile.avatar} />
                                <AvatarFallback className="bg-neutral-800 text-4xl">{userProfile.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <h3 className="text-xl sm:text-2xl font-bold text-white text-center mb-2">{userProfile.name}</h3>
                            <p className="text-sm sm:text-base text-gray-400 text-center mb-6">{userProfile.email}</p>
                        </>
                    )}

                    <div className="grid gap-3 sm:gap-4">
                        {profileOptions.map((opt, index) => (
                            <button 
                                key={index} 
                                onClick={opt.action}
                                className={cn("bg-neutral-800 p-4 rounded-xl hover:bg-neutral-700 transition-colors w-full", opt.className)}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        {opt.icon}
                                        <span className="text-sm sm:text-base text-white font-medium">{opt.label}</span>
                                    </div>
                                    {opt.label !== "Cerrar sesión" && <ChevronRight className="w-5 h-5 text-gray-500" />}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            </TabsContent>
        </div>
    </div>
  );
}
