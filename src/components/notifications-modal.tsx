
"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  getFirestore, 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot, 
  doc, 
  updateDoc, 
  writeBatch, 
  getDocs,
  Timestamp
} from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { db } from '@/lib/firebase';
import { useUser } from '@/hooks/use-user';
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
      return <Edit {...iconProps} className="text-blue-500" />;
    case 'pending_shipment':
      return <Clock {...iconProps} className="text-yellow-500" />;
    case 'shipment_sent':
      return <Truck {...iconProps} className="text-blue-600" />;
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
const NotificationItem = React.memo(({ notification, onMarkAsRead }: { notification: Notification, onMarkAsRead: (id: string) => void }) => {
  
  const priorityClasses: { [key in Notification['priority']]: string } = {
    high: 'border-red-500',
    medium: 'border-yellow-500',
    low: 'border-gray-300'
  };

  const handleItemClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
    // Lógica de redirección
  };

  return (
    <li
      onClick={handleItemClick}
      className={cn(
        "relative flex items-start gap-4 p-4 cursor-pointer transition-all duration-200 ease-in-out border-b border-border/50",
        !notification.isRead ? "bg-primary/5 hover:bg-primary/10" : "opacity-80 hover:bg-muted/50",
        !notification.isRead && `border-l-4 ${priorityClasses[notification.priority] || 'border-primary'}`
      )}
      role="listitem"
      aria-label={`Notificación: ${notification.title}`}
    >
      <div className="flex-shrink-0 pt-1">
        <NotificationIcon type={notification.type} />
      </div>
      <div className="flex-grow min-w-0">
        <div className="flex justify-between items-center">
          <span className={cn("text-sm font-semibold", !notification.isRead ? 'text-foreground font-bold' : 'text-foreground/80')}>
            {notification.title}
          </span>
          <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
            {formatTimeAgo(notification.createdAt)}
          </span>
        </div>
        <p className="text-sm text-muted-foreground mt-1 truncate">
          {notification.message}
        </p>
        <a 
          href="#" 
          onClick={(e) => { e.stopPropagation(); handleItemClick(); }} 
          className="text-xs text-primary font-medium hover:underline mt-2 inline-block"
        >
          Ver detalles &rarr;
        </a>
      </div>
    </li>
  );
});
NotificationItem.displayName = 'NotificationItem';

// --- Componente Principal: Modal de Notificaciones ---
export function NotificationsModal() {
  const { user } = useUser();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentFilter, setCurrentFilter] = useState('all');
  
  const modalRef = useRef<HTMLDivElement>(null);
  
  // Efecto: Listener de Notificaciones en Tiempo Real
  useEffect(() => {
    if (!user) return;
    
    setIsLoading(true);
    
    // Asumiendo que las notificaciones del vendedor están en una subcolección de su documento de usuario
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
    <div className="relative">
      {/* Botón de la Campana */}
      <Button
        variant="ghost" size="icon"
        onClick={toggleModal}
        aria-label={`Ver notificaciones (${unreadCount} no leídas)`}
        className="h-10 w-10 p-2 rounded-full bg-background/60 backdrop-blur-sm"
      >
        <Bell className="h-5 w-5 text-foreground" />
        {unreadCount > 0 && (
          <span 
            className={cn(
              "absolute top-1 right-1 block h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-background",
              unreadCount > 0 && "animate-pulse-sm"
            )}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>
      
      {/* Modal */}
      <div
        ref={modalRef}
        className={cn(
          "fixed md:absolute z-50 bg-background shadow-2xl rounded-t-2xl md:rounded-lg border border-border transition-all duration-300 ease-in-out",
          "w-full max-w-full md:w-[450px] max-h-[80vh] md:max-h-[600px] flex flex-col",
          "bottom-0 left-0 right-0 md:top-14 md:right-0 md:left-auto md:bottom-auto",
          isModalOpen 
            ? 'transform translate-y-0 opacity-100' 
            : 'transform translate-y-full md:translate-y-[-10px] opacity-0 pointer-events-none'
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notifications-title"
      >
        <div className="flex justify-between items-center p-4 border-b border-border flex-shrink-0">
          <div className="flex items-baseline gap-2">
            <h3 id="notifications-title" className="text-lg font-bold text-foreground">Notificaciones</h3>
            {unreadCount > 0 && <span className="text-sm font-medium text-muted-foreground">({unreadCount} nuevas)</span>}
          </div>
          <Button 
            variant="link"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
            className="text-xs h-auto p-0 text-primary"
          >
            Marcar todas como leídas
          </Button>
        </div>
        
        <div className="flex border-b border-border bg-muted/50 flex-shrink-0">
          {filterTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setCurrentFilter(tab.key)}
              className={cn(
                "flex-1 py-2.5 px-3 text-sm font-medium text-center transition-colors duration-200 relative",
                currentFilter === tab.key 
                  ? 'text-primary' 
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
              {currentFilter === tab.key && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary animate-slide-in" />}
            </button>
          ))}
        </div>

        <div className="flex-grow overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8">
              <Loader2 className="animate-spin" size={24} />
              <span className="mt-2 text-sm">Cargando...</span>
            </div>
          ) : error ? (
            <div className="p-8 text-center text-destructive">
              <AlertTriangle className="mx-auto" size={30} />
              <p className="mt-2 text-sm">{error}</p>
            </div>
          ) : sortedAndFilteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8">
              <Inbox size={32} />
              <span className="mt-4 font-medium">Todo al día</span>
              <p className="text-sm text-center">No tienes notificaciones {currentFilter !== 'all' ? `en esta categoría` : ''}.</p>
            </div>
          ) : (
            <ul role="list" className="divide-y divide-border/50">
              {sortedAndFilteredNotifications.map(notif => (
                <NotificationItem key={notif.id} notification={notif} onMarkAsRead={handleMarkAsRead} />
              ))}
            </ul>
          )}
        </div>
        
        <div className="flex justify-center items-center p-3 border-t border-border bg-muted/50 flex-shrink-0 rounded-b-lg">
          <a href="#" className="text-sm font-medium text-primary hover:underline">
            Ver todas las notificaciones
          </a>
        </div>
      </div>
    </div>
  );
}
