
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { 
  Bell, ShoppingCart, Package, Edit, Clock, Truck, 
  CheckCircle, CreditCard, AlertTriangle, Loader2, 
  Inbox, ArrowLeft, Filter 
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/supabase';
import type { Notification as AppNotification } from '@/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AuthLoader } from '@/components/auth-loader';

type SupabaseNotification = Database['public']['Tables']['notifications']['Row'];

const NotificationIcon = ({ type }: { type: AppNotification['type'] }) => {
  const iconProps = { size: 20 };
  switch (type) {
    case 'new_sale': return <ShoppingCart {...iconProps} className="text-green-500" />;
    case 'new_order': return <Package {...iconProps} className="text-orange-500" />;
    case 'product_modified':
    case 'order_modified': return <Edit {...iconProps} className="text-orange-500" />;
    case 'pending_shipment': return <Clock {...iconProps} className="text-yellow-500" />;
    case 'shipment_sent': return <Truck {...iconProps} className="text-orange-600" />;
    case 'shipment_delivered': return <CheckCircle {...iconProps} className="text-green-600" />;
    case 'payment_received': return <CreditCard {...iconProps} className="text-green-500" />;
    case 'cancellation_request':
    case 'payment_pending': return <AlertTriangle {...iconProps} className="text-red-500" />;
    case 'stock_low': return <AlertTriangle {...iconProps} className="text-red-500" />;
    default: return <Bell {...iconProps} className="text-gray-500" />;
  }
};

const formatTimeAgo = (timestamp?: string) => {
  if (!timestamp) return '';
  try {
    return formatDistanceToNow(new Date(timestamp), { addSuffix: true, locale: es });
  } catch {
    return 'hace un momento';
  }
};

const mapSupabaseNotification = (n: SupabaseNotification): AppNotification => ({
    id: n.id,
    sellerId: (n.metadata as any)?.sellerId || '',
    type: n.type as AppNotification['type'],
    title: n.title,
    message: n.message,
    metadata: n.metadata,
    isRead: n.is_read,
    createdAt: n.created_at as any, // Cast for compatibility
    priority: 'medium', // Default priority
});

const filterMap: { [key: string]: AppNotification['type'][] } = {
  all: [],
  unread: [],
  sales: ['new_sale', 'payment_received', 'cancellation_request', 'new_order'],
  shipments: ['pending_shipment', 'shipment_sent', 'shipment_delivered'],
  products: ['product_modified', 'product_created', 'product_deleted', 'stock_low']
};

export default function NotificationsPage() {
  const { user, isLoading: authLoading } = useUser();
  const router = useRouter();
  const supabase = useMemo(createClient, []);
  
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    
    const fetchNotifications = async () => {
        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (error) {
            console.error("Error fetching notifications:", error);
        } else {
            setNotifications(data.map(mapSupabaseNotification));
        }
        setIsLoading(false);
    };

    fetchNotifications();

    const channel = supabase
        .channel(`notifications_user_${user.id}`)
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
            () => fetchNotifications()
        )
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
  }, [user, authLoading, router, supabase]);

  const handleMarkAsRead = useCallback(async (id: string) => {
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  }, [user, supabase]);

  const handleMarkAllAsRead = useCallback(async () => {
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
  }, [user, supabase]);

  const filteredNotifications = useMemo(() => {
    let result = notifications;
    
    if (filter === 'unread') {
      result = notifications.filter(n => !n.isRead);
    } else if (filter !== 'all') {
      const types = filterMap[filter] || [];
      result = notifications.filter(n => types.includes(n.type));
    }
    
    return result.sort((a, b) => {
      if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
      return new Date(b.createdAt as any).getTime() - new Date(a.createdAt as any).getTime();
    });
  }, [notifications, filter]);

  const handleNotificationClick = (notification: AppNotification) => {
    if (!notification.isRead) {
      handleMarkAsRead(notification.id);
    }
    const metadata = notification.metadata as any;
    if (metadata?.orderId) {
      router.push(`/dashboard/vendedor?tab=sales#order-${metadata.orderId}`);
    } else if (metadata?.productId) {
      router.push(`/dashboard/vendedor?tab=products#product-${metadata.productId}`);
    }
  };

  if (authLoading || isLoading) return <AuthLoader />;

  return (
    <div className="container max-w-4xl mx-auto px-4 py-6 md:py-10">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.back()}
          className="h-10 w-10"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-bold">Todas las Notificaciones</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gestiona y revisa tu historial completo
          </p>
        </div>
      </div>

      {/* Filtros y acciones */}
      <Card className="p-4 mb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="unread">No leídas</SelectItem>
                <SelectItem value="sales">Ventas</SelectItem>
                <SelectItem value="shipments">Envíos</SelectItem>
                <SelectItem value="products">Productos</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllAsRead}
            disabled={notifications.every(n => n.isRead)}
          >
            Marcar todas como leídas
          </Button>
        </div>
      </Card>

      {/* Lista de notificaciones */}
      {filteredNotifications.length === 0 ? (
        <Card className="p-12">
          <div className="flex flex-col items-center text-muted-foreground">
            <Inbox size={48} className="mb-4 opacity-50" />
            <p className="font-medium text-lg">No hay notificaciones</p>
            <p className="text-sm text-center mt-1">
              {filter === 'unread' 
                ? 'Todas tus notificaciones están marcadas como leídas' 
                : 'Cuando recibas notificaciones, aparecerán aquí'}
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredNotifications.map((notif) => (
            <Card
              key={notif.id}
              onClick={() => handleNotificationClick(notif)}
              className={cn(
                "p-4 cursor-pointer transition-all hover:shadow-md",
                !notif.isRead && "bg-orange-50/50 dark:bg-orange-950/20 border-l-4 border-l-orange-500"
              )}
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-1">
                  <NotificationIcon type={notif.type} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className={cn(
                      "text-sm font-semibold",
                      !notif.isRead && "font-bold"
                    )}>
                      {notif.title}
                    </h3>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatTimeAgo(notif.createdAt as unknown as string)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {notif.message}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
