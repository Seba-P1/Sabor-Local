
import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import type { Order, OrderStatus, UserProfile } from "@/types";
import type { Database } from "@/types/supabase";
import { useEffect } from "react";

type DbOrder = Database['public']['Tables']['orders']['Row'];
type DbUser = Database['public']['Tables']['users']['Row'];

// ========================================
// STORE GLOBAL CON ZUSTAND
// ========================================

interface OrdersState {
  orders: Order[];
  isLoading: boolean;
  error: string | null;
  isLoaded: boolean;
  
  loadUserOrders: (userId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  setBuyerAsRated: (orderId: string) => Promise<void>;
  
  // Subscripción centralizada
  subscribeToOrders: (userId: string) => () => void;
}

const mapDbOrderToOrder = (dbOrder: DbOrder, buyer?: DbUser): Order => ({
    id: dbOrder.id,
    buyer: {
        id: buyer?.id || dbOrder.buyer_id,
        name: buyer?.display_name || dbOrder.buyer_name || 'Comprador',
        email: buyer?.email || dbOrder.buyer_email || '',
    },
    sellerId: dbOrder.seller_id,
    items: (dbOrder.items as any) || [],
    totalPrice: dbOrder.total_price,
    shippingOption: dbOrder.delivery_address ? 'delivery' : 'pickup',
    deliveryAddress: dbOrder.delivery_address,
    createdAt: dbOrder.created_at,
    status: dbOrder.status as OrderStatus,
    paymentStatus: dbOrder.payment_status as any,
    deliveryPersonId: dbOrder.delivery_person_id,
    isBuyerRated: dbOrder.can_be_rated === false, // Suponiendo esta lógica
});


export const useOrdersStore = create<OrdersState>((set, get) => ({
  orders: [],
  isLoading: true,
  error: null,
  isLoaded: false,

  loadUserOrders: async (userId: string) => {
    if (!userId) {
      set({ orders: [], isLoading: false, isLoaded: true });
      return;
    }
    set({ isLoading: true, error: null });
    
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('orders')
        .select(`*, buyer:users!buyer_id(id, display_name, email)`)
        .or(`seller_id.eq.${userId},buyer_id.eq.${userId}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const mappedOrders = data.map(o => mapDbOrderToOrder(o as any, o.buyer as any));

      set({ 
        orders: mappedOrders, 
        isLoading: false,
        isLoaded: true,
      });
    } catch (error: any) {
      console.error('[useOrders] Load error:', error);
      set({ 
        error: error.message || 'Error cargando órdenes', 
        isLoading: false,
        isLoaded: true,
      });
    }
  },

  updateOrderStatus: async (orderId: string, status: OrderStatus) => {
    const previousOrders = get().orders;
    set(state => ({
      orders: state.orders.map(o => o.id === orderId ? { ...o, status } : o)
    }));

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', orderId);

      if (error) throw error;
    } catch (error: any) {
      set({ orders: previousOrders, error: error.message });
      throw error;
    }
  },

  setBuyerAsRated: async (orderId: string) => {
    set(state => ({
      orders: state.orders.map(o => o.id === orderId ? { ...o, isBuyerRated: true } : o)
    }));
    // Esta lógica debería idealmente estar en una función de Supabase
  },

  subscribeToOrders: (userId: string) => {
    const supabase = createClient();
    
    const channel = supabase
      .channel(`orders:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `seller_id=eq.${userId}`
        },
        async (payload) => {
          console.log('[Realtime] Order change received:', payload);
          // Recargar todo para simplicidad, ideal para granularidad.
          await get().loadUserOrders(userId);
        }
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          console.log(`[useOrders] Realtime conectado para usuario ${userId}`);
        }
        if (status === 'CHANNEL_ERROR') {
          console.error('[useOrders] Error en canal Realtime:', err);
          set({ error: 'Conexión en tiempo real perdida' });
        }
      });

    return () => {
      console.log(`[useOrders] Desconectando Realtime para usuario ${userId}`);
      supabase.removeChannel(channel);
    };
  }
}));

// ========================================
// HOOKS DE CONVENIENCIA
// ========================================

/**
 * Hook que auto-subscribe en mount y limpia en unmount
 */
export function useOrders(userId?: string) {
  const { 
    orders, 
    isLoading,
    isLoaded, 
    error,
    loadUserOrders,
    updateOrderStatus,
    setBuyerAsRated,
    subscribeToOrders,
   } = useOrdersStore();
  
  useEffect(() => {
    if (!userId) return;
    
    loadUserOrders(userId);
    const unsubscribe = subscribeToOrders(userId);
    
    return () => {
      unsubscribe();
    };
  }, [userId, loadUserOrders, subscribeToOrders]);

  return { orders, isLoading, isLoaded, error, updateOrderStatus, setBuyerAsRated };
}

/**
 * Hook optimizado para contar órdenes pendientes
 */
export function usePendingOrdersCount(sellerId: string) {
  return useOrdersStore(state => 
    state.orders.filter(o => 
      o.sellerId === sellerId && o.status === 'pendiente' && o.paymentStatus === 'approved'
    ).length
  );
}
