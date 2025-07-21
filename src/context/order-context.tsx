
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Order, OrderContextType, OrderStatus, PaymentStatus, OrderItem } from "@/types";
import { db } from "@/lib/firebase";
import { collection, addDoc, doc, updateDoc, getDoc, getDocs, query, orderBy, where, onSnapshot, setDoc } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider = ({ children }: { children: ReactNode }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setIsLoaded(true);
      return;
    }

    // Listener for orders where the current user is the buyer
    const buyerQuery = query(collection(db, "orders"), where("buyer.id", "==", user.uid), orderBy("createdAt", "asc"));
    const unsubscribeBuyer = onSnapshot(buyerQuery, (querySnapshot) => {
      const buyerOrders = querySnapshot.docs.map(doc => ({ ...doc.data() } as Order)).reverse();
      setOrders(prevOrders => {
        const otherOrders = prevOrders.filter(o => o.buyer.id !== user.uid);
        const newOrders = [...buyerOrders, ...otherOrders];
        // Remove duplicates
        return newOrders.filter((order, index, self) =>
            index === self.findIndex((o) => (o.id === order.id))
        );
      });
      setIsLoaded(true);
    }, (error) => {
        console.error("Error fetching buyer orders:", error);
        setIsLoaded(true);
    });

    // Listener for orders where the current user is the seller
    const sellerQuery = query(collection(db, "orders"), where("sellerId", "==", user.uid), orderBy("createdAt", "asc"));
    const unsubscribeSeller = onSnapshot(sellerQuery, (querySnapshot) => {
      const sellerOrders = querySnapshot.docs.map(doc => ({ ...doc.data() } as Order)).reverse();
       setOrders(prevOrders => {
        const otherOrders = prevOrders.filter(o => o.sellerId !== user.uid);
        const newOrders = [...sellerOrders, ...otherOrders];
         // Remove duplicates
        return newOrders.filter((order, index, self) =>
            index === self.findIndex((o) => (o.id === order.id))
        );
      });
      setIsLoaded(true);
    }, (error) => {
        console.error("Error fetching seller orders:", error);
        setIsLoaded(true);
    });

    return () => {
      unsubscribeBuyer();
      unsubscribeSeller();
    };

  }, [user]);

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
  }, []);

  const updateOrderPaymentStatus = useCallback(async (orderId: string, paymentStatus: PaymentStatus) => {
    const orderRef = doc(db, "orders", orderId);
    await updateDoc(orderRef, { paymentStatus });
  }, []);

  const getOrderById = useCallback((id: string): Order | null => {
    return orders.find(o => o.id === id) || null;
  }, [orders]);
  
  const setRatedFlag = async (orderId: string, flag: 'isSellerRated' | 'isBuyerRated' | 'isDeliveryRated') => {
    const orderRef = doc(db, "orders", orderId);
    await updateDoc(orderRef, { [flag]: true });
  };

  const setDeliveryAsRated = useCallback((orderId: string) => setRatedFlag(orderId, 'isDeliveryRated'), []);
  const setSellerAsRated = useCallback((orderId: string) => setRatedFlag(orderId, 'isSellerRated'), []);
  const setBuyerAsRated = useCallback((orderId: string) => setRatedFlag(orderId, 'isBuyerRated'), []);

  const value = useMemo(() => ({
    orders,
    addOrder,
    updateOrderStatus,
    updateOrderPaymentStatus,
    getOrderById,
    setDeliveryAsRated,
    setSellerAsRated,
    setBuyerAsRated,
    isLoaded,
  }), [orders, addOrder, updateOrderStatus, updateOrderPaymentStatus, getOrderById, setDeliveryAsRated, setSellerAsRated, setBuyerAsRated, isLoaded]);

  return (
    <OrderContext.Provider value={value}>
      {children}
    </OrderContext.Provider>
  );
};
