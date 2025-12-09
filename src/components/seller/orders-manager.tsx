
"use client";

import { useState, useMemo, useTransition } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Clock, CookingPot, CheckCircle, XCircle, UtensilsCrossed,
  Bike, CheckCircle2, Loader2, AlertCircle, ShoppingBag
} from "lucide-react";

// UI Components
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

// Custom Hooks
import { useOrders, usePendingOrdersCount } from "@/hooks/use-orders-store";
import { useShippingAlerts } from "@/hooks/use-shipping-alerts";

// Types & Utils
import type { Order, OrderStatus } from "@/types";
import { cn, formatPrice } from "@/lib/utils";

// ========================================
// CONFIGURACIÓN UI (Extraída del componente)
// ========================================

const STATUS_CONFIG: Record<OrderStatus, { 
  label: string; 
  icon: any; 
  color: string;
  nextActions?: OrderStatus[];
}> = {
  pendiente: { label: 'Pendiente', icon: Clock, color: 'bg-yellow-500', nextActions: ['aceptado', 'cancelado'] },
  aceptado: { label: 'Aceptado', icon: CookingPot, color: 'bg-blue-500', nextActions: ['preparando'] },
  preparando: { label: 'Preparando', icon: UtensilsCrossed, color: 'bg-orange-500', nextActions: ['listo'] },
  listo: { label: 'Listo', icon: CheckCircle2, color: 'bg-indigo-500', nextActions: ['entregado'] },
  en_camino: { label: 'En Camino', icon: Bike, color: 'bg-cyan-500', nextActions: ['entregado'] },
  entregado: { label: 'Entregado', icon: CheckCircle, color: 'bg-green-500' },
  cancelado: { label: 'Cancelado', icon: XCircle, color: 'bg-red-500' },
  rechazado: { label: 'Rechazado', icon: XCircle, color: 'bg-red-700' },
  reembolsado: { label: 'Reembolsado', icon: XCircle, color: 'bg-gray-500' },
};


// ========================================
// COMPONENTE PRINCIPAL
// ========================================

interface OrdersManagerProps {
  sellerId: string;
}

export function OrdersManager({ sellerId }: OrdersManagerProps) {
  const { orders, updateOrderStatus, isLoading, error } = useOrders(sellerId);
  const { createShippingAlert } = useShippingAlerts();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<"active" | "history">("active");
  const [isPending, startTransition] = useTransition();
  
  const pendingCount = usePendingOrdersCount(sellerId);

  const filteredOrders = useMemo(() => {
    const activeStatuses: OrderStatus[] = [ 'pendiente', 'aceptado', 'preparando', 'listo', 'en_camino' ];
    return orders
      .filter(order => {
        const isSeller = order.sellerId === sellerId;
        const matchesTab = activeTab === "active" 
          ? activeStatuses.includes(order.status)
          : !activeStatuses.includes(order.status);
        return isSeller && matchesTab;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, sellerId, activeTab]);


  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    startTransition(async () => {
      try {
        await updateOrderStatus(orderId, newStatus);
        toast({
          title: "Estado actualizado",
          description: `Pedido marcado como ${STATUS_CONFIG[newStatus].label}`,
        });
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message || "No se pudo actualizar el pedido",
        });
      }
    });
  };

  const handleRequestDelivery = (order: Order) => {
    if (!order.deliveryAddress) {
      toast({ variant: "destructive", title: "Error", description: "El pedido no tiene dirección de entrega." });
      return;
    }
    createShippingAlert({
        orderId: order.id,
        sellerId,
        deliveryAddress: order.deliveryAddress,
        items: order.items,
        total: order.totalPrice
    });
    toast({ title: "Repartidor solicitado", description: "Notificando a repartidores disponibles..." });
  };

  if (isLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }
  
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Error al cargar pedidos: {error}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4" data-testid="orders-manager">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Gestión de Pedidos</h2>
        {pendingCount > 0 && (
          <Badge variant="destructive" className="animate-pulse">{pendingCount} pendientes</Badge>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full flex flex-col items-center">
        <TabsList className="grid w-full grid-cols-2 max-w-[300px] bg-muted/80">
          <TabsTrigger value="active" data-testid="tab-active" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Activos</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Historial</TabsTrigger>
        </TabsList>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3 w-full">
          {(isPending && filteredOrders.length === 0) && <div className="col-span-full flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>}
          
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onStatusChange={handleStatusChange}
              onRequestDelivery={() => handleRequestDelivery(order)}
              isPending={isPending}
            />
          ))}

          {!isPending && filteredOrders.length === 0 && <EmptyState activeTab={activeTab} />}
        </div>
      </Tabs>
    </div>
  );
}

// ========================================
// SUB-COMPONENTES PUROS
// ========================================

function OrderCard({ order, onStatusChange, onRequestDelivery, isPending }: {
  order: Order;
  onStatusChange: (id: string, status: OrderStatus) => void;
  onRequestDelivery: () => void;
  isPending: boolean;
}) {
  const statusInfo = STATUS_CONFIG[order.status];
  const StatusIcon = statusInfo.icon;

  return (
    <Card className={cn("flex flex-col h-full transition-all duration-200", isPending && "opacity-50")}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">#{order.id.slice(0, 8)}</CardTitle>
        <Badge className={cn(statusInfo.color, "text-white")}>
          <StatusIcon className="mr-1 h-3 w-3" />
          {statusInfo.label}
        </Badge>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="text-2xl font-bold">{formatPrice(order.totalPrice)}</div>
        <p className="text-xs text-muted-foreground mb-4">
          {format(new Date(order.createdAt), "PPP p", { locale: es })}
        </p>
        <div className="space-y-2">
          {order.items.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="truncate">{item.quantity}x {item.name}</span>
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 pt-2">
        <StatusActions
          order={order}
          statusInfo={statusInfo}
          onStatusChange={onStatusChange}
          onRequestDelivery={onRequestDelivery}
        />
      </CardFooter>
    </Card>
  );
}

function StatusActions({ order, statusInfo, onStatusChange, onRequestDelivery }: {
  order: Order;
  statusInfo: typeof STATUS_CONFIG[OrderStatus];
  onStatusChange: (id: string, status: OrderStatus) => void;
  onRequestDelivery: () => void;
}) {
  const nextActions = statusInfo.nextActions || [];

  if (nextActions.length === 0) return null;

  if (order.status === 'pendiente') {
    return (
      <div className="flex w-full gap-2">
        <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => onStatusChange(order.id, 'aceptado')}>Aceptar</Button>
        <Button variant="destructive" className="w-full" onClick={() => onStatusChange(order.id, 'cancelado')}>Rechazar</Button>
      </div>
    );
  }

  const nextStatus = nextActions[0];
  if (!nextStatus) return null;

  return (
    <>
      <Button className="w-full" onClick={() => onStatusChange(order.id, nextStatus)}>
        Marcar como {STATUS_CONFIG[nextStatus].label}
      </Button>
      {order.status === 'listo' && order.shippingOption === 'delivery' && (
        <Button variant="secondary" className="w-full" onClick={onRequestDelivery}>
          <Bike className="mr-2 h-4 w-4" /> Solicitar Repartidor
        </Button>
      )}
    </>
  );
}

function EmptyState({ activeTab }: { activeTab: string }) {
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
      <div className="rounded-full bg-muted p-4 mb-4">
        {activeTab === "active" ? <ShoppingBag className="h-10 w-10 text-muted-foreground" /> : <CheckCircle className="h-10 w-10 text-muted-foreground" />}
      </div>
      <h3 className="text-lg font-semibold mb-2">
        {activeTab === "active" ? "No hay pedidos activos" : "No hay historial"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-sm">
        {activeTab === "active" ? "Los nuevos pedidos que recibas aparecerán aquí." : "Los pedidos completados y cancelados se mostrarán en esta sección."}
      </p>
    </div>
  );
}

    