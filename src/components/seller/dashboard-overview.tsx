
"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { DollarSign, ShoppingBag, Bike, Star } from "lucide-react";
import { useOrdersStore } from "@/hooks/use-orders-store";
import { useMemo, useState, useEffect } from "react";
import { formatPrice, cn } from "@/lib/utils";
import { useUser } from "@/hooks/use-user";
import { createClient } from "@/lib/supabase/client";
import type { Order, Rating } from "@/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface DashboardOverviewProps {
  sellerId: string;
}

// ========================================
// SUB-COMPONENTES PARA MODALES Y TARJETAS
// ========================================

function RatingCard({ rating }: { rating: Rating }) {
    return (
        <div className="flex items-start gap-3 border-t border-border pt-3">
            <div className="flex-1">
                <div className="flex items-center gap-1 mb-1">
                    {[...Array(5)].map((_, i) => (
                        <Star
                            key={i}
                            className={cn(
                                "h-4 w-4 text-yellow-400 fill-yellow-400"
                            )}
                        />
                    ))}
                </div>
                {rating.comment && <p className="text-xs text-muted-foreground italic">"{rating.comment}"</p>}
            </div>
        </div>
    );
}

function OrderListItem({ order }: { order: Order }) {
  return (
    <div className="flex justify-between items-center text-sm py-2 border-b last:border-none">
      <div>
        <p className="font-semibold text-foreground">Pedido #{order.id.slice(0, 6)}</p>
        <p className="text-xs text-muted-foreground">{format(new Date(order.createdAt), "dd MMM, HH:mm", { locale: es })}</p>
      </div>
      <p className="font-bold text-foreground">{formatPrice(order.totalPrice)}</p>
    </div>
  );
}

interface SummaryCardProps {
  title: string;
  value: string;
  subtext: string;
  icon: React.ReactNode;
  onClick: () => void;
  valueClassName?: string;
}

const SummaryCard = ({ title, value, subtext, icon, onClick, valueClassName }: SummaryCardProps) => (
  <Card onClick={onClick} className="cursor-pointer hover:border-primary/50 transition-colors">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      {icon}
    </CardHeader>
    <CardContent>
      <div className={cn("text-2xl font-bold", valueClassName)}>{value}</div>
      <p className="text-xs text-muted-foreground">{subtext}</p>
    </CardContent>
  </Card>
);

// ========================================
// COMPONENTE PRINCIPAL
// ========================================

export function DashboardOverview({ sellerId }: DashboardOverviewProps) {
    const allOrders = useOrdersStore(state => state.orders);
    const sellerOrders = useMemo(() => allOrders.filter(o => o.sellerId === sellerId), [allOrders, sellerId]);
    
    const { user } = useUser();
    const [ratings, setRatings] = useState<Rating[]>([]);
    const supabase = useMemo(() => createClient, []);
    
    const [modalContent, setModalContent] = useState<'revenue' | 'pending' | 'ratings' | 'shipments' | null>(null);

    useEffect(() => {
        if (!user) return;
        const fetchRatings = async () => {
            const { data, error } = await supabase()
                .from('ratings')
                .select('*')
                .eq('rated_user_id', user.id)
                .order('created_at', { ascending: false });

            if (!error && data) {
                setRatings(data as any[]);
            }
        };
        fetchRatings();
    }, [user, supabase]);

    const stats = useMemo(() => {
        const deliveredOrders = sellerOrders.filter(o => o.status === 'entregado');
        const totalRevenue = deliveredOrders.reduce((sum, order) => sum + order.totalPrice, 0);
        const pendingOrders = sellerOrders.filter(o => o.status === 'pendiente' && o.paymentStatus === 'approved');
        const activeShipments = sellerOrders.filter(o => ['preparando', 'listo', 'en_camino'].includes(o.status));
        return { totalRevenue, pendingOrders, deliveredOrders, activeShipments };
    }, [sellerOrders]);

    const modalData = {
      revenue: { title: "Detalle de Ingresos", description: "Pedidos completados que suman al total.", data: stats.deliveredOrders },
      pending: { title: "Pedidos Pendientes", description: "Pedidos que necesitan ser aceptados.", data: stats.pendingOrders },
      ratings: { title: "Todas las Opiniones", description: "Historial completo de calificaciones recibidas.", data: ratings },
      shipments: { title: "Envíos Activos", description: "Pedidos en preparación, listos para retirar o en camino.", data: stats.activeShipments },
    };

    return (
        <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <SummaryCard
                  title="Ingresos Totales"
                  value={formatPrice(stats.totalRevenue)}
                  subtext="Basado en pedidos entregados"
                  icon={<DollarSign className="h-5 w-5 text-green-500" />}
                  onClick={() => setModalContent('revenue')}
                  valueClassName="text-green-500"
                />
                <SummaryCard
                  title="Pedidos Pendientes"
                  value={`+${stats.pendingOrders.length}`}
                  subtext="Pedidos nuevos por aceptar"
                  icon={<ShoppingBag className="h-5 w-5 text-yellow-500" />}
                  onClick={() => setModalContent('pending')}
                />
                <SummaryCard
                  title="Envíos Activos"
                  value={String(stats.activeShipments.length)}
                  subtext="Pedidos listos o en camino"
                  icon={<Bike className="h-5 w-5 text-blue-500" />}
                  onClick={() => setModalContent('shipments')}
                />
                 <Card onClick={() => setModalContent('ratings')} className="cursor-pointer hover:border-primary/50 transition-colors">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Últimas Opiniones</CardTitle>
                        <Star className="h-5 w-5 text-yellow-400 fill-yellow-400"/>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-4">
                        <ScrollArea className="h-24">
                          {ratings.length > 0 ? (
                              ratings.slice(0, 3).map(rating => <RatingCard key={rating.id} rating={rating} />)
                          ) : (
                              <div className="text-center text-xs text-muted-foreground py-4">
                                  Aún no has recibido opiniones.
                              </div>
                          )}
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>

            <Dialog open={!!modalContent} onOpenChange={(isOpen) => !isOpen && setModalContent(null)}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>{modalData[modalContent!]?.title}</DialogTitle>
                  <DialogDescription>{modalData[modalContent!]?.description}</DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] -mx-6 px-6">
                  {modalContent === 'ratings' ? (
                      <div className="space-y-4 py-4 px-6">
                          {ratings.length > 0 ? ratings.map(r => <RatingCard key={r.id} rating={r} />) : <p className="text-sm text-muted-foreground">No hay opiniones.</p>}
                      </div>
                  ) : (
                      <div className="space-y-2 py-4 px-6">
                          {modalData[modalContent!]?.data.length > 0 ? modalData[modalContent!]?.data.map((order: Order) => <OrderListItem key={order.id} order={order} />) : <p className="text-sm text-muted-foreground">No hay datos para mostrar.</p>}
                      </div>
                  )}
                </ScrollArea>
              </DialogContent>
            </Dialog>
        </>
    );
}
