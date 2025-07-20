
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Order, OrderContextType, OrderStatus, PaymentStatus, OrderItem } from "@/types";
import { db } from "@/lib/firebase";
import { collection, addDoc, doc, updateDoc, getDoc, getDocs, query, orderBy, where, onSnapshot } from "firebase/firestore";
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
    const buyerQuery = query(collection(db, "orders"), where("buyer.id", "==", user.uid), orderBy("createdAt", "desc"));
    const unsubscribeBuyer = onSnapshot(buyerQuery, (querySnapshot) => {
      const buyerOrders = querySnapshot.docs.map(doc => ({ ...doc.data() } as Order));
      setOrders(prevOrders => {
        const otherOrders = prevOrders.filter(o => o.buyer.id !== user.uid);
        return [...buyerOrders, ...otherOrders];
      });
      setIsLoaded(true);
    });

    // Listener for orders where the current user is the seller
    const sellerQuery = query(collection(db, "orders"), where("sellerId", "==", user.uid), orderBy("createdAt", "desc"));
    const unsubscribeSeller = onSnapshot(sellerQuery, (querySnapshot) => {
      const sellerOrders = querySnapshot.docs.map(doc => ({ ...doc.data() } as Order));
       setOrders(prevOrders => {
        const otherOrders = prevOrders.filter(o => o.sellerId !== user.uid);
        return [...sellerOrders, ...otherOrders];
      });
      setIsLoaded(true);
    });

    return () => {
      unsubscribeBuyer();
      unsubscribeSeller();
    };

  }, [user]);

  const addOrder = useCallback(async (orderData: Omit<Order, 'createdAt'>) => {
    const newOrder: Order = {
      ...orderData,
      createdAt: new Date().toISOString(),
    };
    await addDoc(collection(db, "orders"), newOrder);
  }, []);

  const updateOrderStatus = useCallback(async (orderId: string, status: OrderStatus, deliveryPersonId?: string | null) => {
    const q = query(collection(db, "orders"), where("id", "==", orderId));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        const docId = querySnapshot.docs[0].id;
        const orderRef = doc(db, "orders", docId);
        await updateDoc(orderRef, { status, deliveryPersonId: deliveryPersonId !== undefined ? deliveryPersonId : null });
    }
  }, []);

  const updateOrderPaymentStatus = useCallback(async (orderId: string, paymentStatus: PaymentStatus) => {
    const q = query(collection(db, "orders"), where("id", "==", orderId));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        const docId = querySnapshot.docs[0].id;
        const orderRef = doc(db, "orders", docId);
        await updateDoc(orderRef, { paymentStatus });
    }
  }, []);

  const getOrderById = useCallback(async (id: string): Promise<Order | null> => {
     const q = query(collection(db, "orders"), where("id", "==", id));
     const querySnapshot = await getDocs(q);
     if (!querySnapshot.empty) {
         return querySnapshot.docs[0].data() as Order;
     }
    return null;
  }, []);
  
  const setRatedFlag = async (orderId: string, flag: 'isSellerRated' | 'isBuyerRated' | 'isDeliveryRated') => {
    const q = query(collection(db, "orders"), where("id", "==", orderId));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        const docId = querySnapshot.docs[0].id;
        const orderRef = doc(db, "orders", docId);
        await updateDoc(orderRef, { [flag]: true });
    }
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
