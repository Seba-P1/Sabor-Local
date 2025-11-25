
"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "./use-user";
import type { Order, OrderContextType, OrderStatus, PaymentStatus } from "@/types";
import { useToast } from "./use-toast";

export const useOrders = (): OrderContextType => {
  const { user } = useUser();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  const loadUserOrders = useCallback(async (uid: string) => {
    if (!uid) {
      setOrders([]);
      setIsLoading(false);
      setIsLoaded(true);
      return;
    }

    setIsLoading(true);
    setIsLoaded(false);
    console.log(`📦 [useOrders] Cargando órdenes para el usuario: ${uid}`);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .or(`seller_id.eq.${uid},buyer_id.eq.${uid}`)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      console.log(`📦 [useOrders] Órdenes recibidas de Supabase:`, data.length);

      const mappedOrders: Order[] = data.map((o: any) => ({
        id: o.id,
        buyer: { id: o.buyer_id, name: o.buyer_name || 'Comprador', email: o.buyer_email || '' },
        sellerId: o.seller_id,
        items: o.items || [],
        totalPrice: o.total_price,
        shippingOption: o.delivery_address ? 'delivery' : 'pickup',
        deliveryAddress: o.delivery_address,
        createdAt: o.created_at,
        status: o.status as OrderStatus,
        paymentStatus: o.payment_status as PaymentStatus,
        deliveryPersonId: o.delivery_person_id,
      }));
      
      setOrders(mappedOrders);

    } catch (error: any) {
      console.error("❌ [useOrders] Error al cargar órdenes:", error.message);
      toast({
        variant: "destructive",
        title: "Error al cargar órdenes",
        description: error.message,
      });
      setOrders([]);
    } finally {
      setIsLoading(false);
      setIsLoaded(true);
      console.log("✅ [useOrders] Carga finalizada. isLoaded: true");
    }
  }, [toast]);
  
  // Placeholder para futuras implementaciones
  const addOrder = useCallback(async (orderData: Omit<Order, 'createdAt'>) => {
    console.warn("addOrder no implementado en useOrders");
    return Promise.resolve();
  }, []);

  const updateOrderStatus = useCallback(async (orderId: string, status: OrderStatus, deliveryPersonId?: string | null) => {
    console.log(`🔄 [useOrders] Actualizando estado de orden ${orderId} a ${status}`);
    try {
        const supabase = createClient();
        const { error } = await supabase
            .from('orders')
            .update({ status: status })
            .eq('id', orderId);
        
        if (error) throw error;

        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
        toast({ title: "Orden actualizada", description: `El estado del pedido ahora es: ${status}`});
    } catch (error: any) {
        console.error("❌ [useOrders] Error al actualizar estado de la orden:", error.message);
        toast({
            variant: "destructive",
            title: "Error al actualizar orden",
            description: error.message,
        });
    }
  }, [toast]);

  const updateOrderPaymentStatus = useCallback(async (orderId: string, paymentStatus: PaymentStatus) => {
     console.warn("updateOrderPaymentStatus no implementado en useOrders");
     return Promise.resolve();
  }, []);

  const getOrderById = useCallback((id: string): Order | null => {
    return orders.find(o => o.id === id) || null;
  }, [orders]);

  const setRatedFlag = async (orderId: string, flag: 'isSellerRated' | 'isBuyerRated' | 'isDeliveryRated') => {
     console.warn("setRatedFlag no implementado en useOrders");
     return Promise.resolve();
  };

  const setDeliveryAsRated = useCallback(() => setRatedFlag('', 'isDeliveryRated'), []);
  const setSellerAsRated = useCallback(() => setRatedFlag('', 'isSellerRated'), []);
  const setBuyerAsRated = useCallback(() => setRatedFlag('', 'isBuyerRated'), []);
  

  const value = useMemo(() => ({
    orders,
    isLoading,
    isLoaded,
    loadUserOrders,
    addOrder,
    updateOrderStatus,
    updateOrderPaymentStatus,
    getOrderById,
    setDeliveryAsRated,
    setSellerAsRated,
    setBuyerAsRated,
  }), [orders, isLoading, isLoaded, loadUserOrders, addOrder, updateOrderStatus, updateOrderPaymentStatus, getOrderById, setDeliveryAsRated, setSellerAsRated, setBuyerAsRated]);

  return value;
};
