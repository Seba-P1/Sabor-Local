
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Order, OrderContextType, OrderStatus, PaymentStatus, OrderItem } from "@/types";
import { db } from "@/lib/firebase";
import { collection, addDoc, doc, updateDoc, getDoc, getDocs, query, orderBy, where, onSnapshot, setDoc } from "firebase/firestore";
import { useUser } from "@/hooks/use-user";

export const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider = ({ children }: { children: ReactNode }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useUser();

  const loadUserOrders = useCallback(async (uid: string) => {
    if (!uid) {
      setOrders([]);
      setIsLoaded(true);
      return;
    }

    setIsLoaded(false);
    
    try {
      const buyerQuery = query(collection(db, "orders"), where("buyer.id", "==", uid));
      const sellerQuery = query(collection(db, "orders"), where("sellerId", "==", uid));

      const [buyerSnapshot, sellerSnapshot] = await Promise.all([
        getDocs(buyerQuery),
        getDocs(sellerQuery),
      ]);

      const buyerOrders = buyerSnapshot.docs.map(doc => ({ ...doc.data() } as Order));
      const sellerOrders = sellerSnapshot.docs.map(doc => ({ ...doc.data() } as Order));
      
      const combinedOrders = [...buyerOrders, ...sellerOrders];
      const uniqueOrders = Array.from(new Map(combinedOrders.map(order => [order.id, order])).values());
      
      uniqueOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      setOrders(uniqueOrders);
    } catch (error) {
      console.error("Error fetching user orders:", error);
      setOrders([]); // Clear orders on error
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const addOrder = useCallback(async (orderData: Omit<Order, 'createdAt'>) => {
    const docRef = doc(db, "orders", orderData.id);
    await setDoc(docRef, {
        ...orderData,
        createdAt: new Date().toISOString()
    });
  }, []);

  const updateOrderStatus = useCallback(async (orderId: string, status: OrderStatus, deliveryPersonId?: string | null) => {
    const orderRef = doc(db, "orders", orderId);
    const updateData: any = { status };
    if (deliveryPersonId !== undefined) {
        updateData.deliveryPersonId = deliveryPersonId;
    }
    await updateDoc(orderRef, updateData);
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...updateData } : o));
  }, []);

  const updateOrderPaymentStatus = useCallback(async (orderId: string, paymentStatus: PaymentStatus) => {
    const orderRef = doc(db, "orders", orderId);
    await updateDoc(orderRef, { paymentStatus });
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, paymentStatus } : o));
  }, []);

  const getOrderById = useCallback((id: string): Order | null => {
    return orders.find(o => o.id === id) || null;
  }, [orders]);
  
  const setRatedFlag = async (orderId: string, flag: 'isSellerRated' | 'isBuyerRated' | 'isDeliveryRated') => {
    const orderRef = doc(db, "orders", orderId);
    const updateData = { [flag]: true };
    await updateDoc(orderRef, updateData);
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...updateData } : o));
  };

  const setDeliveryAsRated = useCallback((orderId: string) => setRatedFlag(orderId, 'isDeliveryRated'), []);
  const setSellerAsRated = useCallback((orderId: string) => setRatedFlag(orderId, 'isSellerRated'), []);
  const setBuyerAsRated = useCallback((orderId: string) => setRatedFlag(orderId, 'isBuyerRated'), []);

  const value = useMemo(() => ({
    orders,
    loadUserOrders,
    addOrder,
    updateOrderStatus,
    updateOrderPaymentStatus,
    getOrderById,
    setDeliveryAsRated,
    setSellerAsRated,
    setBuyerAsRated,
    isLoaded,
  }), [orders, loadUserOrders, addOrder, updateOrderStatus, updateOrderPaymentStatus, getOrderById, setDeliveryAsRated, setSellerAsRated, setBuyerAsRated, isLoaded]);

  return (
    <OrderContext.Provider value={value}>
      {children}
    </OrderContext.Provider>
  );
};

    