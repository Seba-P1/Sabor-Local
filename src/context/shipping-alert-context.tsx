
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { ShippingAlert, ShippingAlertContextType, ShippingAlertStatus } from "@/types";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, updateDoc, onSnapshot, query, doc, getDoc, where } from "firebase/firestore";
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

    // Listener for alerts assigned to the current delivery person
    const deliveryQuery = query(collection(db, "shippingAlerts"), where("deliveryPersonId", "==", user.uid));
    const unsubscribeDelivery = onSnapshot(deliveryQuery, (snapshot) => {
        const userAlerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
         setShippingAlerts(prev => {
            const otherAlerts = prev.filter(a => a.deliveryPersonId !== user.uid);
            return [...otherAlerts, ...userAlerts].filter((alert, index, self) => index === self.findIndex(a => a.id === alert.id));
        });
        setIsLoaded(true);
    }, (error) => {
        console.error("Error fetching user shipping alerts:", error);
        setIsLoaded(true);
    });
    
    // Listener for alerts created by the current seller
    const sellerQuery = query(collection(db, "shippingAlerts"), where("seller.id", "==", user.uid));
    const unsubscribeSeller = onSnapshot(sellerQuery, (snapshot) => {
        const sellerAlerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
        setShippingAlerts(prev => {
            const otherAlerts = prev.filter(a => a.seller.id !== user.uid);
            return [...otherAlerts, ...sellerAlerts].filter((alert, index, self) => index === self.findIndex(a => a.id === alert.id));
        });
        setIsLoaded(true);
    }, (error) => {
        console.error("Error fetching seller shipping alerts:", error);
        setIsLoaded(true);
    });


    // Listener for available alerts (for delivery persons)
    const availableQuery = query(collection(db, "shippingAlerts"), where("status", "==", "pending"));
    const unsubscribeAvailable = onSnapshot(availableQuery, (snapshot) => {
        const availableAlerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
        setShippingAlerts(prev => {
            const otherAlerts = prev.filter(a => a.status !== 'pending');
            return [...otherAlerts, ...availableAlerts].filter((alert, index, self) => index === self.findIndex(a => a.id === alert.id));
        });
        setIsLoaded(true);
    }, (error) => {
        console.error("Error fetching available shipping alerts:", error);
        setIsLoaded(true);
    });

    return () => {
        unsubscribeDelivery();
        unsubscribeSeller();
        unsubscribeAvailable();
    };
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
