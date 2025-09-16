
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { ShippingAlert, ShippingAlertContextType, ShippingAlertStatus } from "@/types";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, updateDoc, onSnapshot, query, doc, getDoc, where, getDocs, collectionGroup } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";

export const ShippingAlertContext = createContext<ShippingAlertContextType | undefined>(undefined);

export const ShippingAlertProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const orderContext = useContext(OrderContext);
  const { user } = useAuth();

  useEffect(() => {
    setIsLoaded(true);
  }, [user]);


  const createShippingAlert = useCallback(async (sellerId: string, data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId' | 'sellerId'>) => {
    const newAlert: Omit<ShippingAlert, 'id'> = {
      ...data,
      sellerId: sellerId,
      status: 'pending',
      createdAt: new Date().toISOString(),
      deliveryPersonId: null,
    };
    await addDoc(collection(db, `sellers/${sellerId}/alerts`), newAlert);
  }, []);

  const acceptShippingAlert = useCallback(async (sellerId: string, alertId: string, deliveryPersonId: string) => {
    if (!orderContext) return;
    const { updateOrderStatus } = orderContext;
    
    const alertRef = doc(db, `sellers/${sellerId}/alerts`, alertId);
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

  const updateShippingAlertStatus = useCallback(async (sellerId: string, alertId: string, status: ShippingAlertStatus) => {
    const alertRef = doc(db, `sellers/${sellerId}/alerts`, alertId);
    await updateDoc(alertRef, { status });
  }, []);
  
  const getAlertsBySeller = useCallback(async (sellerId: string): Promise<ShippingAlert[]> => {
    const q = query(collection(db, `sellers/${sellerId}/alerts`));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
  }, []);
  
  const getAlertsByDeliveryPerson = useCallback(async (personId: string): Promise<ShippingAlert[]> => {
    const q = query(collectionGroup(db, "alerts"), where("deliveryPersonId", "==", personId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
  }, []);

  const getAvailableAlerts = useCallback(async (): Promise<ShippingAlert[]> => {
    const q = query(collectionGroup(db, "alerts"), where("status", "==", "pending"));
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

    