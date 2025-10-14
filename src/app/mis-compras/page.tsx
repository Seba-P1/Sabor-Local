
"use client";

import { useMemo } from 'react';
import { useUser } from '@/hooks/use-user';
import { useOrders } from '@/hooks/use-orders';
import type { Order, PublicUserProfile } from '@/types';
import { AuthLoader } from '@/components/auth-loader';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Clock, CheckCircle, XCircle, Store, Truck, Calendar, ShoppingBag, ChevronRight } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useSellers } from '@/hooks/use-sellers';
import { useState, useEffect } from 'react';

const statusConfig: Record<Order['status'], { label: string; icon: React.ElementType; className: string }> = {
    pendiente: { label: 'Pendiente', icon: Clock, className: 'bg-yellow-600/20 text-yellow-500' },
    aceptado: { label: 'En preparación', icon: Clock, className: 'bg-blue-600/20 text-blue-500' },
    entregado: { label: 'Entregado', icon: CheckCircle, className: 'bg-green-600/20 text-green-500' },
    cancelado: { label: 'Cancelado', icon: XCircle, className: 'bg-red-600/20 text-red-500' },
};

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
        </div>
    )
}

export default function MisComprasPage() {
    const { user, isLoaded: userLoaded } = useUser();
    const { orders, loadUserOrders, isLoaded: ordersLoaded } = useOrders();
    const { getSellerById, isLoaded: sellersLoaded } = useSellers();
    const [sellersMap, setSellersMap] = useState<Map<string, PublicUserProfile>>(new Map());

    useEffect(() => {
        if (user && userLoaded) {
            loadUserOrders(user.uid);
        }
    }, [user, userLoaded, loadUserOrders]);

    useEffect(() => {
        const fetchSellers = async () => {
            const sellerIds = [...new Set(orders.map(o => o.sellerId))];
            const newSellersMap = new Map<string, PublicUserProfile>();
            for (const id of sellerIds) {
                if (!sellersMap.has(id)) {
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

    const buyerOrders = useMemo(() => orders.filter(o => o.buyer.id === user?.uid), [orders, user]);

    if (!userLoaded || !ordersLoaded || !sellersLoaded) {
        return <AuthLoader />;
    }

    return (
        <div className="container mx-auto px-4 py-6">
            <h1 className="text-3xl font-bold text-white mb-6 pt-12 md:pt-0">
                Mis Compras
            </h1>

            <div className="bg-neutral-900 rounded-2xl p-4 sm:p-6">
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-3">
                    Historial de Pedidos
                </h2>
                <p className="text-sm sm:text-base text-gray-400 leading-relaxed mb-6">
                    Aquí puedes ver todos tus pedidos, tanto los activos como los finalizados.
                </p>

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
        </div>
    );
}
