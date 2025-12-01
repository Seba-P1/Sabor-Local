
"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { DollarSign, ShoppingBag, Truck } from "lucide-react";
import { useOrdersStore } from "@/hooks/use-orders-store";
import { useMemo } from "react";
import { formatPrice } from "@/lib/utils";

interface DashboardOverviewProps {
  sellerId: string;
}

export function DashboardOverview({ sellerId }: DashboardOverviewProps) {
    const sellerOrders = useOrdersStore(state => state.orders.filter(o => o.sellerId === sellerId));

    const stats = useMemo(() => {
        const deliveredOrders = sellerOrders.filter(o => o.status === 'entregado');
        
        const totalRevenue = deliveredOrders.reduce((sum, order) => sum + order.totalPrice, 0);
        const pendingOrders = sellerOrders.filter(o => o.status === 'pendiente' && o.paymentStatus === 'approved').length;
        const activeShipments = sellerOrders.filter(o => ['listo', 'en_camino'].includes(o.status)).length;

        return { totalRevenue, pendingOrders, activeShipments };
    }, [sellerOrders]);

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{formatPrice(stats.totalRevenue)}</div>
                    <p className="text-xs text-muted-foreground">Basado en pedidos entregados</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Pedidos Pendientes</CardTitle>
                    <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">+{stats.pendingOrders}</div>
                    <p className="text-xs text-muted-foreground">Pedidos nuevos por aceptar</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Envíos Activos</CardTitle>
                    <Truck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.activeShipments}</div>
                    <p className="text-xs text-muted-foreground">Pedidos listos o en camino</p>
                </CardContent>
            </Card>
        </div>
    );
}
