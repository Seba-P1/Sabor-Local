
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { ShippingAlert, ShippingAlertContextType, ShippingAlertStatus } from "@/types";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, updateDoc, onSnapshot, query, doc, getDoc, where, getDocs, collectionGroup, writeBatch, runTransaction } from "firebase/firestore";
import { useAuth } from "@/hooks/use-auth";
import { ZONAS_RIO_COLORADO } from "@/lib/constants";

export const ShippingAlertContext = createContext<ShippingAlertContextType | undefined>(undefined);

function getZoneFromAddress(address: string): string {
    const lowerCaseAddress = address.toLowerCase();
    for (const zone of ZONAS_RIO_COLORADO) {
        if (lowerCaseAddress.includes(zone.toLowerCase())) {
            return zone;
        }
    }
    return "Centro"; // Default zone
}


export const ShippingAlertProvider = ({ children }: { children: ReactNode }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const orderContext = useContext(OrderContext);
  const { user } = useAuth();

  useEffect(() => {
    setIsLoaded(true);
  }, [user]);


  const createShippingAlert = useCallback(async (sellerId: string, data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId' | 'sellerId' | 'zone'>) => {
    const newAlert: Omit<ShippingAlert, 'id'> = {
      ...data,
      sellerId: sellerId,
      status: 'pending',
      zone: getZoneFromAddress(data.deliveryAddress),
      createdAt: new Date().toISOString(),
      deliveryPersonId: null,
    };
    await addDoc(collection(db, `sellers/${sellerId}/alerts`), newAlert);
  }, []);

  const acceptShippingAlert = useCallback(async (sellerId: string, alertId: string, deliveryPersonId: string) => {
    if (!orderContext) return;
    const { updateOrderStatus } = orderContext;
    
    const alertRef = doc(db, `sellers/${sellerId}/alerts`, alertId);

    await runTransaction(db, async (transaction) => {
        const alertDoc = await transaction.get(alertRef);
        if (!alertDoc.exists()) {
            throw new Error("La alerta de envío ya no existe.");
        }
        const alertData = alertDoc.data() as ShippingAlert;
        if (alertData.status !== 'pending') {
            throw new Error("Este envío ya fue tomado por otro repartidor.");
        }
        
        await updateOrderStatus(alertData.orderId, 'aceptado', deliveryPersonId);
        transaction.update(alertRef, { status: 'accepted', deliveryPersonId: deliveryPersonId });
    });

  }, [orderContext]);

  const updateShippingAlertStatus = useCallback(async (sellerId: string, alertId: string, status: ShippingAlertStatus) => {
    const alertRef = doc(db, `sellers/${sellerId}/alerts`, alertId);
    await updateDoc(alertRef, { status });
  }, []);
  
  const getAlertsBySeller = useCallback(async (sellerId: string): Promise<ShippingAlert[]> => {
    const q = query(collection(db, `sellers/${sellerId}/alerts`), where("sellerId", "==", sellerId));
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
