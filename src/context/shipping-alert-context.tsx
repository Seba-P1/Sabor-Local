
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { ShippingAlert, ShippingAlertContextType, ShippingAlertStatus } from "@/types";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, updateDoc, onSnapshot, query, doc, getDoc } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const ShippingAlertContext = createContext<ShippingAlertContextType | undefined>(undefined);

export const ShippingAlertProvider = ({ children }: { children: ReactNode }) => {
  const [shippingAlerts, setShippingAlerts] = useState<ShippingAlert[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const orderContext = useContext(OrderContext);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
        setShippingAlerts([]);
        setIsLoaded(true);
        return;
    }
    const q = query(collection(db, "shippingAlerts"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const alertsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
        setShippingAlerts(alertsList);
        setIsLoaded(true);
    }, (error) => {
        console.error("Error fetching shipping alerts:", error);
        setIsLoaded(true);
    });
    return () => unsubscribe();
  }, [user]);


  const createShippingAlert = useCallback(async (data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId'>) => {
    const newAlert: Omit<ShippingAlert, 'id'> = {
      ...data,
      status: 'pending',
      createdAt: new Date().toISOString(),
      deliveryPersonId: null,
    };
    await addDoc(collection(db, "shippingAlerts"), newAlert);
  }, []);

  const acceptShippingAlert = useCallback(async (alertId: string, deliveryPersonId: string) => {
    if (!orderContext) return;
    const { updateOrderStatus } = orderContext;
    
    const alertRef = doc(db, "shippingAlerts", alertId);
    const alertDoc = await getDoc(alertRef);

    if (alertDoc.exists()) {
        const alertData = alertDoc.data() as ShippingAlert;
        await updateOrderStatus(alertData.orderId, 'aceptado', deliveryPersonId);
        await updateDoc(alertRef, { status: 'accepted', deliveryPersonId });
    }
  }, [orderContext]);

  const updateShippingAlertStatus = useCallback(async (alertId: string, status: ShippingAlertStatus) => {
    const alertRef = doc(db, "shippingAlerts", alertId);
    await updateDoc(alertRef, { status });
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
