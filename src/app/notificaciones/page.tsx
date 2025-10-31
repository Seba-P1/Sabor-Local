
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, writeBatch, getDocs, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Notification } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { 
  Bell, ShoppingCart, Package, Edit, Clock, Truck, 
  CheckCircle, CreditCard, AlertTriangle, Loader2, 
  Inbox, ArrowLeft, Filter 
} from 'lucide-react';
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

const NotificationIcon = ({ type }: { type: Notification['type'] }) => {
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

const formatTimeAgo = (timestamp?: Timestamp) => {
  if (!timestamp) return '';
  try {
    return formatDistanceToNow(timestamp.toDate(), { addSuffix: true, locale: es });
  } catch {
    return 'hace un momento';
  }
};

const filterMap: { [key: string]: Notification['type'][] } = {
  all: [],
  unread: [],
  sales: ['new_sale', 'payment_received', 'cancellation_request', 'new_order'],
  shipments: ['pending_shipment', 'shipment_sent', 'shipment_delivered'],
  products: ['product_modified', 'product_created', 'product_deleted', 'stock_low']
};

export default function NotificationsPage() {
  const { user, isLoading: authLoading } = useUser();
  const router = useRouter();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    
    const q = query(
      collection(db, `users/${user.uid}/notifications`),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs: Notification[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Notification));
      setNotifications(notifs);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user, authLoading, router]);

  const handleMarkAsRead = async (id: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, `users/${user.uid}/notifications`, id), { isRead: true });
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!user) return;
    const q = query(
      collection(db, `users/${user.uid}/notifications`),
      where("isRead", "==", false)
    );
    const snapshot = await getDocs(q);
    const batch = writeBatch(db);
    snapshot.forEach(doc => batch.update(doc.ref, { isRead: true }));
    await batch.commit();
  };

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
      return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
    });
  }, [notifications, filter]);

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      handleMarkAsRead(notification.id);
    }
    
    if (notification.metadata?.orderId) {
      router.push(`/dashboard/vendedor?tab=sales#order-${notification.metadata.orderId}`);
    } else if (notification.metadata?.productId) {
      router.push(`/dashboard/vendedor?tab=products#product-${notification.metadata.productId}`);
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
                      {formatTimeAgo(notif.createdAt)}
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
