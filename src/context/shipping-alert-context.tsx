
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { ShippingAlert, ShippingAlertContextType, ShippingAlertStatus } from "@/types";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, updateDoc, onSnapshot, query, doc, getDoc, where, getDocs } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const ShippingAlertContext = createContext<ShippingAlertContextType | undefined>(undefined);

export const ShippingAlertProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const orderContext = useContext(OrderContext);
  const { user } = useAuth();

  useEffect(() => {
    // Global listeners have been removed to prevent permission-denied errors.
    // Alerts will now be fetched on-demand by the components that need them.
    setIsLoaded(true);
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
        if(alertData.status !== 'pending') {
            console.warn("Attempted to accept an alert that is not pending.");
            return;
        }
        await updateOrderStatus(alertData.orderId, 'aceptado', deliveryPersonId);
        await updateDoc(alertRef, { status: 'accepted', deliveryPersonId });
    }
  }, [orderContext]);

  const updateShippingAlertStatus = useCallback(async (alertId: string, status: ShippingAlertStatus) => {
    const alertRef = doc(db, "shippingAlerts", alertId);
    await updateDoc(alertRef, { status });
  }, []);
  
  const getAlertsBySeller = useCallback(async (sellerId: string): Promise<ShippingAlert[]> => {
    const q = query(collection(db, "shippingAlerts"), where("seller.id", "==", sellerId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
  }, []);
  
  const getAlertsByDeliveryPerson = useCallback(async (personId: string): Promise<ShippingAlert[]> => {
    const q = query(collection(db, "shippingAlerts"), where("deliveryPersonId", "==", personId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
  }, []);

  const getAvailableAlerts = useCallback(async (): Promise<ShippingAlert[]> => {
    const q = query(collection(db, "shippingAlerts"), where("status", "==", "pending"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
  }, []);


  const value = useMemo(() => ({
    createShippingAlert,
    acceptShippingAlert,
    updateShippingAlertStatus,
    getAlertsBySeller,
    getAlertsByDeliveryPerson,
    getAvailableAlerts,
    isLoaded,
  }), [createShippingAlert, acceptShippingAlert, updateShippingAlertStatus, getAlertsBySeller, getAlertsByDeliveryPerson, getAvailableAlerts, isLoaded]);

  return (
    <ShippingAlertContext.Provider value={value}>
      {children}
    </ShippingAlertContext.Provider>
  );
};
