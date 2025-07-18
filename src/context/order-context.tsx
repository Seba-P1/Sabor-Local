
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Order, OrderContextType, OrderStatus, PaymentStatus, OrderItem } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { ProductContext } from "./product-context";

const ORDERS_STORAGE_KEY = 'saborlocalrc-orders';

export const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider = ({ children }: { children: ReactNode }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { toast } = useToast();
  const productContext = useContext(ProductContext);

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
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
      } catch (error) {
        console.error("Failed to save orders to localStorage:", error);
      }
    }
  }, [orders, isLoaded]);

  const addOrder = useCallback((orderData: Omit<Order, 'createdAt'>) => {
    if (!productContext) {
      console.error("Product context is not available");
      return;
    }
    const { getProductById } = productContext;

    const detailedItems: OrderItem[] = orderData.items.map(item => {
        const product = getProductById(item.id);
        return {
          id: item.id,
          name: product?.name || 'Producto no encontrado',
          price: item.price,
          quantity: item.quantity,
        }
    });

    const newOrder: Order = {
      ...orderData,
      items: detailedItems,
      createdAt: new Date().toISOString(),
    };
    setOrders((prevOrders) => {
        const existingOrder = prevOrders.find(o => o.id === newOrder.id);
        if (existingOrder) {
            return prevOrders; // Avoid duplicates
        }
        return [newOrder, ...prevOrders];
    });
  }, [productContext]);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus, deliveryPersonId?: string | null) => {
    setOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId ? { ...order, status, deliveryPersonId: deliveryPersonId !== undefined ? deliveryPersonId : order.deliveryPersonId } : order
      )
    );
  }, []);

  const updateOrderPaymentStatus = useCallback((orderId: string, paymentStatus: PaymentStatus, showToast?: () => void) => {
      setOrders(prevOrders => {
          const updatedOrders = prevOrders.map(order => {
              if (order.id === orderId) {
                  const updatedOrder = { ...order, paymentStatus };
                  if (paymentStatus === 'approved') {
                      if(showToast) showToast();
                  }
                  return updatedOrder;
              }
              return order;
          });
          return updatedOrders;
      });
  }, []);

  const getOrderById = useCallback((id: string): Order | null => {
    return orders.find(o => o.id === id) || null;
  }, [orders]);

  const setDeliveryAsRated = useCallback((orderId: string) => {
    setOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId ? { ...order, isDeliveryRated: true } : order
      )
    );
  }, []);

  const setSellerAsRated = useCallback((orderId: string) => {
    setOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId ? { ...order, isSellerRated: true } : order
      )
    );
  }, []);
  
  const setBuyerAsRated = useCallback((orderId: string) => {
    setOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId ? { ...order, isBuyerRated: true } : order
      )
    );
  }, []);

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
