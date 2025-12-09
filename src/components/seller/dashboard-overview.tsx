
"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { DollarSign, ShoppingBag, Bike, Star, MessageSquare } from "lucide-react"; // Importa Star y MessageSquare
import { useOrdersStore } from "@/hooks/use-orders-store";
import { useMemo, useState, useEffect } from "react";
import { formatPrice, cn } from "@/lib/utils";
import { useUser } from "@/hooks/use-user";
import { createClient } from "@/lib/supabase/client";
import type { Rating } from "@/types";

interface DashboardOverviewProps {
  sellerId: string;
}

// Componente para una tarjeta de opinión individual
function RatingCard({ rating }: { rating: Rating }) {
    return (
        <div className="flex items-start gap-3 border-t border-border pt-3">
            <div className="flex-1">
                <div className="flex items-center gap-1 mb-1">
                    {[...Array(5)].map((_, i) => (
                        <Star
                            key={i}
                            className={cn(
                                "h-4 w-4",
                                i < rating.score ? "text-yellow-400 fill-yellow-400" : "text-gray-300 dark:text-gray-600"
                            )}
                        />
                    ))}
                </div>
                {rating.comment && <p className="text-xs text-muted-foreground italic">"{rating.comment}"</p>}
            </div>
        </div>
    );
}


export function DashboardOverview({ sellerId }: DashboardOverviewProps) {
    const sellerOrders = useOrdersStore(state => state.orders.filter(o => o.sellerId === sellerId));
    const { user } = useUser();
    const [ratings, setRatings] = useState<Rating[]>([]);
    const supabase = useMemo(() => createClient(), []);
    
    // Carga las calificaciones del vendedor
    useEffect(() => {
        if (!user) return;
        const fetchRatings = async () => {
            const { data, error } = await supabase
                .from('ratings')
                .select('*')
                .eq('rated_user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(5);

            if (!error && data) {
                setRatings(data as any[]);
            }
        };
        fetchRatings();
    }, [user, supabase]);

    const stats = useMemo(() => {
        const deliveredOrders = sellerOrders.filter(o => o.status === 'entregado');
        const totalRevenue = deliveredOrders.reduce((sum, order) => sum + order.totalPrice, 0);
        const pendingOrders = sellerOrders.filter(o => o.status === 'pendiente' && o.paymentStatus === 'approved').length;
        const activeShipments = sellerOrders.filter(o => ['listo', 'en_camino'].includes(o.status)).length;

        return { totalRevenue, pendingOrders, activeShipments };
    }, [sellerOrders]);

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <Card className="xl:col-span-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{formatPrice(stats.totalRevenue)}</div>
                    <p className="text-xs text-muted-foreground">Basado en pedidos entregados</p>
                </CardContent>
            </Card>
            <Card className="xl:col-span-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Pedidos Pendientes</CardTitle>
                    <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">+{stats.pendingOrders}</div>
                    <p className="text-xs text-muted-foreground">Pedidos nuevos por aceptar</p>
                </CardContent>
            </Card>
            <Card className="xl:col-span-1">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Envíos Activos</CardTitle>
                    <Bike className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.activeShipments}</div>
                    <p className="text-xs text-muted-foreground">Pedidos listos o en camino</p>
                </CardContent>
            </Card>
            
            {/* Nueva Tarjeta de Calificaciones */}
            <Card className="md:col-span-2 lg:col-span-3 xl:col-span-1">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-muted-foreground"/>
                        <CardTitle className="text-sm font-medium">Últimas Opiniones</CardTitle>
                    </div>
                </CardHeader>
                <CardContent className="space-y-3">
                    {ratings.length > 0 ? (
                        ratings.map(rating => <RatingCard key={rating.id} rating={rating} />)
                    ) : (
                        <div className="text-center text-xs text-muted-foreground py-4">
                            Aún no has recibido opiniones.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
