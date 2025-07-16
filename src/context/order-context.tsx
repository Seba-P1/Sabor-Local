
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Order, OrderContextType, OrderStatus } from "@/types";

const ORDERS_STORAGE_KEY = 'saborlocalrc-orders';

export const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider = ({ children }: { children: ReactNode }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (storedOrders) {
        setOrders(JSON.parse(storedOrders));
      }
    } catch (error) {
      console.error("Failed to access localStorage for orders:", error);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        // Filter out completed/cancelled orders before saving to localStorage to save space
        const activeOrders = orders.filter(
          (order) => order.status !== 'entregado' && order.status !== 'cancelado'
        );
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(activeOrders));
      } catch (error) {
        console.error("Failed to save orders to localStorage:", error);
      }
    }
  }, [orders, isLoaded]);

  const addOrder = useCallback((orderData: Omit<Order, 'id' | 'createdAt' | 'status'>, showToast?: () => void) => {
    const newOrder: Order = {
      ...orderData,
      id: new Date().getTime().toString(),
      createdAt: new Date().toISOString(),
      status: 'pendiente',
    };
    setOrders((prevOrders) => [newOrder, ...prevOrders]);
    if(showToast) {
        showToast();
    }
  }, []);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId ? { ...order, status } : order
      )
    );
  }, []);

  const value = useMemo(() => ({
    orders,
    addOrder,
    updateOrderStatus,
  }), [orders, addOrder, updateOrderStatus]);

  return (
    <OrderContext.Provider value={value}>
      {isLoaded ? children : null}
    </OrderContext.Provider>
  );
};
