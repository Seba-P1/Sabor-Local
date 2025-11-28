

"use client";

import { useMemo } from 'react';
import { useUser } from '@/hooks/use-user';
import { useOrders } from '@/hooks/use-orders';
import type { Order, PublicUserProfile } from '@/types';
import { AuthLoader } from '@/components/auth-loader';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Clock, CheckCircle, XCircle, Store, Truck, Calendar, ShoppingBag, ChevronRight, ClipboardList } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useSellers } from '@/hooks/use-sellers';
import { useState, useEffect } from 'react';

const statusConfig: Record<Order['status'], { label: string; icon: React.ElementType; className: string }> = {
    pendiente: { label: 'Pendiente', icon: Clock, className: 'bg-yellow-400/20 text-yellow-600 dark:bg-yellow-600/20 dark:text-yellow-400' },
    aceptado: { label: 'En preparación', icon: Clock, className: 'bg-blue-400/20 text-blue-600 dark:bg-blue-600/20 dark:text-blue-400' },
    entregado: { label: 'Entregado', icon: CheckCircle, className: 'bg-green-400/20 text-green-600 dark:bg-green-600/20 dark:text-green-400' },
    cancelado: { label: 'Cancelado', icon: XCircle, className: 'bg-red-400/20 text-red-600 dark:bg-red-600/20 dark:text-red-400' },
};

function OrderCard({ order, seller }: { order: Order, seller: PublicUserProfile | null }) {
    const { icon: StatusIcon, label: statusLabel, className: statusClassName } = statusConfig[order.status] || statusConfig.pendiente;

    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };

    return (
        <div className="bg-card rounded-xl p-4 border transition-colors cursor-pointer hover:border-primary/50">
            <div className="flex items-center justify-between mb-3">
                <p className="text-sm sm:text-base font-semibold text-foreground">Pedido #{order.id.substring(0, 6)}</p>
                <Badge className={cn("px-3 py-1 text-xs font-medium border-0", statusClassName)}>
                    <StatusIcon className="w-3 h-3 mr-1.5" />
                    {statusLabel}
                </Badge>
            </div>
            
            <div className="flex items-center gap-3 mb-3">
                <Avatar className="w-10 h-10 rounded-md">
                    <AvatarImage src={seller?.seller_profile?.avatar} alt={seller?.seller_profile?.storeName} className="object-cover" />
                    <AvatarFallback className="rounded-md"><Store className="w-5 h-5"/></AvatarFallback>
                </Avatar>
                <span className="text-sm sm:text-base text-foreground font-medium">{seller?.seller_profile?.storeName || 'Vendedor'}</span>
            </div>

            <div className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>{format(new Date(order.createdAt), "dd MMM yyyy, HH:mm", { locale: es })}</span>
                </div>
                <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4" />
                    <span>{order.items.reduce((acc, item) => acc + item.quantity, 0)} productos</span>
                </div>
                <div className="flex items-center gap-2">
                     {order.shippingOption === 'delivery' ? <Truck className="w-4 h-4" /> : <Store className="w-4 h-4" />}
                    <span>{order.shippingOption === 'delivery' ? `Envío a: ${order.deliveryAddress}` : 'Retira en local'}</span>
                </div>
            </div>

            <div className="border-t border-border pt-3 mt-3 flex items-center justify-between">
                <span className="text-base sm:text-lg font-bold text-foreground">{formatPrice(order.totalPrice)}</span>
                <span className="text-xs sm:text-sm text-primary hover:underline font-medium flex items-center gap-1">
                    Ver detalles <ChevronRight className="w-4 h-4"/>
                </span>
            </div>
        </div>
    )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
        <ClipboardList className="w-10 h-10 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">
        ¡No tienes pedidos!
      </h3>
      <p className="text-sm text-muted-foreground text-center max-w-xs leading-relaxed">
        Cuando realices una compra, aparecerá aquí. Explora los productos y haz tu primer pedido.
      </p>
    </div>
  );
}

export default function MisComprasPage() {
    const { user, isLoaded: userLoaded } = useUser();
    const { orders, loadUserOrders, isLoaded: ordersLoaded } = useOrders();
    const { getSellerById, isLoaded: sellersLoaded } = useSellers();
    const [sellersMap, setSellersMap] = useState<Map<string, PublicUserProfile>>(new Map());

    useEffect(() => {
        if (user && userLoaded) {
            loadUserOrders(user.id);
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

    const buyerOrders = useMemo(() => orders.filter(o => o.buyer.id === user?.id), [orders, user]);

    if (!userLoaded || !ordersLoaded || !sellersLoaded) {
        return <AuthLoader />;
    }

    return (
        <div className="px-4 py-6 md:px-6 md:py-8 max-w-2xl mx-auto">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-6 pt-12 md:pt-0">
                Mis Compras
            </h1>

            <div className="bg-card rounded-2xl p-4 sm:p-6 border">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-3">
                    Historial de Pedidos
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
                    Aquí puedes ver todos tus pedidos, tanto los activos como los finalizados.
                </p>

                {buyerOrders.length > 0 ? (
                    <div className="grid md:grid-cols-1 gap-4 sm:gap-6">
                        {buyerOrders.map(order => (
                            <OrderCard key={order.id} order={order} seller={sellersMap.get(order.sellerId) || null}/>
                        ))}
                    </div>
                ) : (
                    <EmptyState />
                )}
            </div>
        </div>
    );
}
