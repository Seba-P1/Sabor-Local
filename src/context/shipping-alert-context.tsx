
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { ShippingAlert, ShippingAlertContextType, Seller, Order, ShippingAlertStatus } from "@/types";
import { OrderContext } from "./order-context";

const SHIPPING_ALERTS_STORAGE_KEY = 'saborlocalrc-shipping-alerts';

export const ShippingAlertContext = createContext<ShippingAlertContextType | undefined>(undefined);

export const ShippingAlertProvider = ({ children }: { children: ReactNode }) => {
  const [shippingAlerts, setShippingAlerts] = useState<ShippingAlert[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const orderContext = useContext(OrderContext);

  useEffect(() => {
    try {
      const storedData = localStorage.getItem(SHIPPING_ALERTS_STORAGE_KEY);
      if (storedData) {
        setShippingAlerts(JSON.parse(storedData));
      }
    } catch (error) {
      console.error("Failed to access localStorage for shipping alerts:", error);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(SHIPPING_ALERTS_STORAGE_KEY, JSON.stringify(shippingAlerts));
      } catch (error) {
        console.error("Failed to save shipping alerts to localStorage:", error);
      }
    }
  }, [shippingAlerts, isLoaded]);

  const createShippingAlert = useCallback((data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId'>) => {
    if (!orderContext) return;
    const newAlert: ShippingAlert = {
      ...data,
      id: `alert_${new Date().getTime()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
      deliveryPersonId: null,
    };
    setShippingAlerts(prev => [newAlert, ...prev]);
  }, [orderContext]);

  const acceptShippingAlert = useCallback((alertId: string, deliveryPersonId: string) => {
    if (!orderContext) return;
    const { updateOrderStatus } = orderContext;
    
    setShippingAlerts(prev =>
      prev.map(alert => {
        if (alert.id === alertId) {
          // Associate delivery person with the order as well
          updateOrderStatus(alert.orderId, 'aceptado', deliveryPersonId);
          return { ...alert, status: 'accepted', deliveryPersonId };
        }
        return alert;
      })
    );
  }, [orderContext]);

  const updateShippingAlertStatus = useCallback((alertId: string, status: ShippingAlertStatus) => {
    setShippingAlerts(prev =>
      prev.map(alert =>
        alert.id === alertId ? { ...alert, status } : alert
      )
    );
  }, []);

  const value = useMemo(() => ({
    shippingAlerts,
    createShippingAlert,
    acceptShippingAlert,
    updateShippingAlertStatus,
    isLoaded,
  }), [shippingAlerts, createShippingAlert, acceptShippingAlert, updateShippingAlertStatus, isLoaded]);

  return (
    <ShippingAlertContext.Provider value={value}>
      {children}
    </ShippingAlertContext.Provider>
  );
};
