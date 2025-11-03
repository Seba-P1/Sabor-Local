
"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  doc, 
  updateDoc, 
  writeBatch, 
  getDocs,
  where,
  Timestamp
} from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { db } from '@/lib/firebase';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  ShoppingCart, 
  Package, 
  Edit, 
  Clock, 
  Truck, 
  CheckCircle, 
  CreditCard, 
  AlertTriangle, 
  X,
  Loader2,
  Inbox
} from 'lucide-react';
import type { Notification } from '@/types';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
  SheetDescription,
  SheetFooter
} from "@/components/ui/sheet";
import { ScrollArea } from './ui/scroll-area';

const NotificationIcon = React.memo(({ type }: { type: Notification['type'] }) => {
  const iconProps = { size: 20, "aria-hidden": true };
  switch (type) {
    case 'new_sale': return <ShoppingCart {...iconProps} className="text-green-500" />;
    case 'new_order': return <Package {...iconProps} className="text-orange-500" />;
    case 'product_modified': case 'order_modified': return <Edit {...iconProps} className="text-orange-500" />;
    case 'pending_shipment': return <Clock {...iconProps} className="text-yellow-500" />;
    case 'shipment_sent': return <Truck {...iconProps} className="text-orange-600" />;
    case 'shipment_delivered': return <CheckCircle {...iconProps} className="text-green-600" />;
    case 'payment_received': return <CreditCard {...iconProps} className="text-green-500" />;
    case 'cancellation_request': case 'payment_pending': case 'stock_low': return <AlertTriangle {...iconProps} className="text-red-500" />;
    default: return <Bell {...iconProps} className="text-gray-500" />;
  }
});
NotificationIcon.displayName = 'NotificationIcon';

const formatTimeAgo = (timestamp?: Timestamp) => {
  if (!timestamp) return '';
  try {
    return formatDistanceToNow(timestamp.toDate(), { addSuffix: true, locale: es });
  } catch (error) {
    return 'hace un momento';
  }
};

const filterMap: { [key: string]: Notification['type'][] } = {
  all: [],
  sales: ['new_sale', 'payment_received', 'cancellation_request', 'new_order'],
  shipments: ['pending_shipment', 'shipment_sent', 'shipment_delivered'],
  products: ['product_modified', 'product_created', 'product_deleted', 'stock_low']
};
const filterTabs = [
  { key: 'all', label: 'Todas' },
  { key: 'sales', label: 'Ventas' },
  { key: 'shipments', label: 'Envíos' },
  { key: 'products', label: 'Productos' }
];

const NotificationItem = React.memo(({ notification, onMarkAsRead, closeSheet }: { 
  notification: Notification, 
  onMarkAsRead: (id: string) => void,
  closeSheet: () => void
}) => {
  const router = useRouter();
  
  const handleItemClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
    closeSheet();
    if (notification.metadata?.orderId) {
      router.push(`/dashboard/vendedor?tab=sales#order-${notification.metadata.orderId}`);
    } else if (notification.metadata?.productId) {
      router.push(`/dashboard/vendedor?tab=products#product-${notification.metadata.productId}`);
    }
  };

  return (
    <li
      onClick={handleItemClick}
      className={cn(
        "flex items-start gap-4 p-4 cursor-pointer transition-all duration-200 ease-in-out border-b border-border/50",
        !notification.isRead ? "bg-primary/5 dark:bg-primary/10 hover:bg-primary/10 dark:hover:bg-primary/20" : "opacity-80 hover:bg-muted/50"
      )}
      role="listitem"
    >
      <div className="flex-shrink-0 pt-1">
        <NotificationIcon type={notification.type} />
      </div>
      <div className="flex-grow min-w-0">
        <div className="flex justify-between items-start gap-2">
          <span className={cn("text-sm font-semibold", !notification.isRead && 'font-bold')}>
            {notification.title}
          </span>
          <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
            {formatTimeAgo(notification.createdAt)}
          </span>
        </div>
        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
          {notification.message}
        </p>
      </div>
    </li>
  );
});
NotificationItem.displayName = 'NotificationItem';

export function NotificationsModal({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const router = useRouter();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [currentFilter, setCurrentFilter] = useState('all');

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setIsLoading(false);
      return;
    };
    
    setIsLoading(true);
    
    const collectionPath = `users/${user.uid}/notifications`;
    const q = query(collection(db, collectionPath), orderBy("createdAt", "desc"), limit(50));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const notifs: Notification[] = [];
      let unread = 0;
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        notifs.push({ id: doc.id, ...data } as Notification);
        if (!data.isRead) unread++;
      });
      setNotifications(notifs);
      setUnreadCount(unread);
      setIsLoading(false);
      setError(null);
    }, (err) => {
      console.error("Error en onSnapshot:", err);
      setError("Error al cargar notificaciones.");
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleMarkAsRead = useCallback(async (id: string) => {
    if (!user) return;
    const docRef = doc(db, `users/${user.uid}/notifications`, id);
    try {
      await updateDoc(docRef, { isRead: true });
    } catch (err) {
      console.error("Error al marcar como leída:", err);
    }
  }, [user]);

  const handleMarkAllAsRead = useCallback(async () => {
    if (!user || unreadCount === 0) return;
    const q = query(collection(db, `users/${user.uid}/notifications`), where("isRead", "==", false));
    try {
      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);
      querySnapshot.forEach((doc) => batch.update(doc.ref, { isRead: true }));
      await batch.commit();
    } catch (err) {
      console.error("Error al marcar todas como leídas:", err);
    }
  }, [user, unreadCount]);

  const handleViewAll = () => {
    setIsSheetOpen(false);
    router.push('/notificaciones');
  };

  const sortedAndFilteredNotifications = useMemo(() => {
    let filtered = notifications;
    if (currentFilter !== 'all') {
      const typesToDisplay = filterMap[currentFilter] || [];
      filtered = notifications.filter(n => typesToDisplay.includes(n.type));
    }
    return filtered.sort((a, b) => {
      if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
      return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
    });
  }, [notifications, currentFilter]);

  return (
    <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
      <SheetTrigger asChild>
        <div className="relative">
          {children}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 md:h-5 md:w-5 items-center justify-center rounded-full bg-red-500 text-[9px] md:text-[10px] font-bold text-white border-2 border-background animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </div>
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col p-0 sm:max-w-lg">
        <SheetHeader className="p-4 border-b">
          <SheetTitle>Notificaciones</SheetTitle>
          <SheetDescription className="sr-only">Actividad reciente de tu tienda.</SheetDescription>
        </SheetHeader>

        <div className="flex border-b border-border bg-muted/30 flex-shrink-0 overflow-x-auto">
          {filterTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setCurrentFilter(tab.key)}
              className={cn(
                "flex-1 min-w-[70px] py-2.5 px-2 text-sm font-medium text-center transition-all duration-200 relative whitespace-nowrap",
                currentFilter === tab.key 
                  ? 'text-primary' 
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
              {currentFilter === tab.key && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
              )}
            </button>
          ))}
        </div>

        <ScrollArea className="flex-grow">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground p-8">
              <Loader2 className="animate-spin mb-2" size={28} />
              <span className="text-sm">Cargando...</span>
            </div>
          ) : error ? (
            <div className="p-8 text-center text-destructive">
              <AlertTriangle className="mx-auto mb-2" size={30} />
              <p className="text-sm font-medium">{error}</p>
            </div>
          ) : sortedAndFilteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground p-8">
              <Inbox size={36} className="mb-3 opacity-50" />
              <span className="font-medium text-base">Todo al día</span>
              <p className="text-sm text-center mt-1">No hay notificaciones para mostrar.</p>
            </div>
          ) : (
            <ul role="list">
              {sortedAndFilteredNotifications.map(notif => (
                <NotificationItem 
                  key={notif.id} 
                  notification={notif} 
                  onMarkAsRead={handleMarkAsRead}
                  closeSheet={() => setIsSheetOpen(false)}
                />
              ))}
            </ul>
          )}
        </ScrollArea>

        <SheetFooter className="p-3 border-t bg-muted/30 flex-row justify-between items-center">
            <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleMarkAllAsRead} 
                disabled={unreadCount === 0}
                className="text-xs h-auto p-2"
            >
                Marcar leídas
            </Button>
            <Button 
                variant="link" 
                size="sm" 
                onClick={handleViewAll}
                className="text-primary text-xs h-auto p-2"
            >
                Ver todas
            </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
