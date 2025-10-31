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

// --- Helper: Hook para detectar clics fuera ---
function useClickOutside(ref: React.RefObject<HTMLElement>, handler: (event: MouseEvent | TouchEvent) => void) {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) {
        return;
      }
      handler(event);
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

// --- Helper: Obtener icono y color por tipo ---
const NotificationIcon = React.memo(({ type }: { type: Notification['type'] }) => {
  const iconProps = { size: 22, "aria-hidden": true };
  switch (type) {
    case 'new_sale':
      return <ShoppingCart {...iconProps} className="text-green-500" />;
    case 'new_order':
      return <Package {...iconProps} className="text-orange-500" />;
    case 'product_modified':
    case 'order_modified':
      return <Edit {...iconProps} className="text-orange-500" />;
    case 'pending_shipment':
      return <Clock {...iconProps} className="text-yellow-500" />;
    case 'shipment_sent':
      return <Truck {...iconProps} className="text-orange-600" />;
    case 'shipment_delivered':
      return <CheckCircle {...iconProps} className="text-green-600" />;
    case 'payment_received':
      return <CreditCard {...iconProps} className="text-green-500" />;
    case 'cancellation_request':
    case 'payment_pending':
      return <AlertTriangle {...iconProps} className="text-red-500" />;
    case 'stock_low':
      return <AlertTriangle {...iconProps} className="text-red-500" />;
    default:
      return <Bell {...iconProps} className="text-gray-500" />;
  }
});
NotificationIcon.displayName = 'NotificationIcon';

// --- Helper: Formatear tiempo relativo ---
const formatTimeAgo = (timestamp?: Timestamp) => {
  if (!timestamp) return '';
  try {
    const date = timestamp.toDate();
    return formatDistanceToNow(date, { addSuffix: true, locale: es });
  } catch (error) {
    console.error("Error formatting time:", error);
    return 'hace un momento';
  }
};

// --- Helper: Mapeo de filtros ---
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

// --- Componente: Item de Notificación Individual ---
const NotificationItem = React.memo(({ notification, onMarkAsRead, onClose }: { 
  notification: Notification, 
  onMarkAsRead: (id: string) => void,
  onClose: () => void
}) => {
  const router = useRouter();
  
  const priorityClasses: { [key in Notification['priority']]: string } = {
    high: 'border-red-500',
    medium: 'border-yellow-500',
    low: 'border-gray-300'
  };

  const handleItemClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
    
    // Cerrar modal
    onClose();
    
    // Redirección según el tipo y metadata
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
        "relative flex items-start gap-3 p-3 md:p-4 cursor-pointer transition-all duration-200 ease-in-out border-b border-border/50",
        !notification.isRead ? "bg-orange-50/50 dark:bg-orange-950/20 hover:bg-orange-100/50 dark:hover:bg-orange-950/30" : "opacity-80 hover:bg-muted/50",
        !notification.isRead && `border-l-4 ${priorityClasses[notification.priority] || 'border-orange-500'}`
      )}
      role="listitem"
      aria-label={`Notificación: ${notification.title}`}
    >
      <div className="flex-shrink-0 pt-0.5">
        <NotificationIcon type={notification.type} />
      </div>
      <div className="flex-grow min-w-0">
        <div className="flex justify-between items-start gap-2">
          <span className={cn("text-xs md:text-sm font-semibold leading-tight", !notification.isRead ? 'text-foreground font-bold' : 'text-foreground/80')}>
            {notification.title}
          </span>
          <span className="text-[10px] md:text-xs text-muted-foreground flex-shrink-0">
            {formatTimeAgo(notification.createdAt)}
          </span>
        </div>
        <p className="text-xs md:text-sm text-muted-foreground mt-1 line-clamp-2">
          {notification.message}
        </p>
        <span className="text-[11px] md:text-xs text-orange-600 dark:text-orange-400 font-medium hover:underline mt-1.5 inline-block">
          Ver detalles &rarr;
        </span>
      </div>
    </li>
  );
});
NotificationItem.displayName = 'NotificationItem';

// --- Componente Principal: Modal de Notificaciones ---
export function NotificationsModal() {
  const { user } = useUser();
  const router = useRouter();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentFilter, setCurrentFilter] = useState('all');
  
  const modalRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  
  // Efecto: Listener de Notificaciones en Tiempo Real
  useEffect(() => {
    if (!user) return;
    
    setIsLoading(true);
    
    const collectionPath = `users/${user.uid}/notifications`;
    
    const q = query(
      collection(db, collectionPath),
      orderBy("createdAt", "desc"),
      limit(50) 
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const notifs: Notification[] = [];
      let unread = 0;
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        notifs.push({ id: doc.id, ...data } as Notification);
        if (!data.isRead) {
          unread++;
        }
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
    const collectionPath = `users/${user.uid}/notifications`;
    const docRef = doc(db, collectionPath, id);
    try {
      await updateDoc(docRef, { isRead: true });
    } catch (err) {
      console.error("Error al marcar como leída:", err);
    }
  }, [user]);

  const handleMarkAllAsRead = useCallback(async () => {
    if (!user || unreadCount === 0) return;

    const collectionPath = `users/${user.uid}/notifications`;
    const q = query(
      collection(db, collectionPath),
      where("isRead", "==", false)
    );
    
    try {
      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);
      
      querySnapshot.forEach((doc) => {
        batch.update(doc.ref, { isRead: true });
      });
      
      await batch.commit();
      
    } catch (err) {
      console.error("Error al marcar todas como leídas:", err);
    }
  }, [user, unreadCount]);

  const handleViewAllNotifications = useCallback(() => {
    setIsModalOpen(false);
    router.push('/notificaciones');
  }, [router]);

  useClickOutside(modalRef, () => setIsModalOpen(false));

  const filteredNotifications = useMemo(() => {
    if (currentFilter === 'all') {
      return notifications;
    }
    const typesToDisplay = filterMap[currentFilter] || [];
    return notifications.filter(n => typesToDisplay.includes(n.type));
  }, [notifications, currentFilter]);
  
  const sortedAndFilteredNotifications = useMemo(() => {
    const priorityOrder: { [key in Notification['priority']]: number } = { high: 1, medium: 2, low: 3 };
    
    return filteredNotifications.sort((a, b) => {
      if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
      if (!a.isRead) {
        const priorityA = priorityOrder[a.priority] || 4;
        const priorityB = priorityOrder[b.priority] || 4;
        if (priorityA !== priorityB) return priorityA - priorityB;
      }
      return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
    });
  }, [filteredNotifications]);
  
  const toggleModal = () => setIsModalOpen(prev => !prev);

  return (
    <>
      {/* Botón de la Campana - RELATIVO */}
      <div className="relative">
        <Button
          ref={buttonRef}
          variant="ghost" 
          size="icon"
          onClick={toggleModal}
          aria-label={`Ver notificaciones (${unreadCount} no leídas)`}
          className="relative h-9 w-9 md:h-10 md:w-10 p-2 rounded-full bg-background/60 backdrop-blur-sm hover:bg-background/80 transition-all"
        >
          <Bell className="h-4 w-4 md:h-5 md:w-5 text-foreground" />
          {unreadCount > 0 && (
            <span 
              className="absolute -top-1 -right-1 flex h-4 w-4 md:h-5 md:w-5 items-center justify-center rounded-full bg-red-500 text-[9px] md:text-[10px] font-bold text-white border-2 border-background animate-pulse"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>

        {/* Modal - Posicionamiento correcto según resolución */}
        {isModalOpen && (
          <>
            {/* Overlay para mobile */}
            <div 
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setIsModalOpen(false)}
            />
            
            {/* Contenedor del Modal */}
            <div
              ref={modalRef}
              className={cn(
                "bg-background shadow-2xl border border-border flex flex-col",
                // Mobile: Bottom sheet FIXED
                "fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl max-h-[85vh]",
                // Tablet & Desktop: Dropdown ABSOLUTE desde este contenedor
                "md:absolute md:bottom-auto md:left-auto md:right-0 md:top-[calc(100%+0.5rem)] md:w-[380px] lg:w-[420px] md:max-h-[600px] md:rounded-xl",
                // Animación de entrada
                "animate-slide-up-fade md:animate-slide-down-fade"
              )}
              role="dialog"
              aria-modal="true"
              aria-labelledby="notifications-title"
            >
              {/* Header */}
              <div className="flex justify-between items-center p-3 md:p-4 border-b border-border flex-shrink-0 bg-background">
                <div className="flex items-baseline gap-2">
                  <h3 id="notifications-title" className="text-base md:text-lg font-bold text-foreground">Notificaciones</h3>
                  {unreadCount > 0 && <span className="text-xs md:text-sm font-medium text-muted-foreground">({unreadCount})</span>}
                </div>
                <div className="flex items-center gap-1 md:gap-2">
                  <Button 
                    variant="ghost"
                    size="sm"
                    onClick={handleMarkAllAsRead}
                    disabled={unreadCount === 0}
                    className="text-[11px] md:text-xs h-auto p-1.5 md:p-2 text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-950/20 disabled:opacity-50"
                  >
                    Marcar leídas
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsModalOpen(false)}
                    className="h-7 w-7 md:h-8 md:w-8 md:hidden"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Tabs de Filtro */}
              <div className="flex border-b border-border bg-muted/30 flex-shrink-0 overflow-x-auto">
                {filterTabs.map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setCurrentFilter(tab.key)}
                    className={cn(
                      "flex-1 min-w-[70px] md:min-w-[80px] py-2 md:py-2.5 px-2 md:px-3 text-xs md:text-sm font-medium text-center transition-all duration-200 relative whitespace-nowrap",
                      currentFilter === tab.key 
                        ? 'text-orange-600 dark:text-orange-400' 
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    )}
                  >
                    {tab.label}
                    {currentFilter === tab.key && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-600 dark:bg-orange-400" />
                    )}
                  </button>
                ))}
              </div>

              {/* Lista de Notificaciones */}
              <div className="flex-grow overflow-y-auto overscroll-contain">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center h-40 md:h-48 text-muted-foreground p-6 md:p-8">
                    <Loader2 className="animate-spin mb-2" size={28} />
                    <span className="text-xs md:text-sm">Cargando notificaciones...</span>
                  </div>
                ) : error ? (
                  <div className="p-6 md:p-8 text-center text-destructive">
                    <AlertTriangle className="mx-auto mb-2" size={28} />
                    <p className="text-xs md:text-sm font-medium">{error}</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-3 md:mt-4 text-xs"
                      onClick={() => window.location.reload()}
                    >
                      Reintentar
                    </Button>
                  </div>
                ) : sortedAndFilteredNotifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 md:h-48 text-muted-foreground p-6 md:p-8">
                    <Inbox size={36} className="mb-2 md:mb-3 opacity-50" />
                    <span className="font-medium text-sm md:text-base">Todo al día</span>
                    <p className="text-xs md:text-sm text-center mt-1">
                      No tienes notificaciones {currentFilter !== 'all' ? 'en esta categoría' : 'nuevas'}.
                    </p>
                  </div>
                ) : (
                  <ul role="list">
                    {sortedAndFilteredNotifications.map(notif => (
                      <NotificationItem 
                        key={notif.id} 
                        notification={notif} 
                        onMarkAsRead={handleMarkAsRead}
                        onClose={() => setIsModalOpen(false)}
                      />
                    ))}
                  </ul>
                )}
              </div>
              
              {/* Footer */}
              <div className="flex justify-center items-center p-2.5 md:p-3 border-t border-border bg-muted/30 flex-shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleViewAllNotifications}
                  className="text-xs md:text-sm font-medium text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-950/20 h-auto p-2"
                >
                  Ver todas las notificaciones
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}