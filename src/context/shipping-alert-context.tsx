
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { ShippingAlert, ShippingAlertContextType, ShippingAlertStatus } from "@/types";
import { OrderContext } from "./order-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, updateDoc, onSnapshot, query, doc, getDoc, where, getDocs, collectionGroup, writeBatch, runTransaction, DocumentReference, orderBy } from "firebase/firestore";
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
  const [alerts, setAlerts] = useState<ShippingAlert[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { user } = useAuth();
  
  useEffect(() => {
    if (!user) {
        setAlerts([]);
        setIsLoaded(true);
        return;
    }

    const q = query(
        collectionGroup(db, 'alerts'), 
        where('status', 'in', ['pending', 'accepted'])
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const fetchedAlerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
        setAlerts(fetchedAlerts);
        setIsLoaded(true);
    }, (error) => {
        console.error("Error fetching shipping alerts:", error);
        setAlerts([]);
        setIsLoaded(true);
    });

    return () => unsubscribe();
  }, [user]);


  const createShippingAlert = useCallback(async (data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId'>) => {
    const sellerAlertsCollection = collection(db, `sellers/${data.sellerId}/alerts`);
    const newAlert: Omit<ShippingAlert, 'id'> = {
      ...data,
      status: 'pending',
      zone: getZoneFromAddress(data.deliveryAddress),
      createdAt: new Date().toISOString(),
      deliveryPersonId: null,
    };
    await addDoc(sellerAlertsCollection, newAlert);
  }, []);

  const acceptShippingAlert = useCallback(async (alertId: string, deliveryPersonId: string, sellerId: string) => {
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
        
        transaction.update(alertRef, { status: 'accepted', deliveryPersonId: deliveryPersonId });
    });

  }, []);

  const updateShippingAlertStatus = useCallback(async (alertId: string, sellerId: string, status: ShippingAlertStatus) => {
    const alertRef = doc(db, `sellers/${sellerId}/alerts`, alertId);
    await updateDoc(alertRef, { status });
  }, []);
  
  const getAlertsBySeller = useCallback(async (sellerId: string): Promise<ShippingAlert[]> => {
    const alerts: ShippingAlert[] = [];
    if (!sellerId) return alerts;

    const q = query(collection(db, `sellers/${sellerId}/alerts`));
    const snapshot = await getDocs(q);
    snapshot.forEach(doc => {
      alerts.push({ id: doc.id, ...doc.data() } as ShippingAlert);
    });
    return alerts;
  }, []);

  const getAlertsByDeliveryPerson = useCallback(async (deliveryPersonId: string): Promise<ShippingAlert[]> => {
     if (!deliveryPersonId) return [];
    
    const q = query(collectionGroup(db, 'alerts'), where('deliveryPersonId', '==', deliveryPersonId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
  }, []);
  
   const getAvailableAlerts = useCallback((): ShippingAlert[] => {
    return alerts.filter(alert => alert.status === 'pending');
  }, [alerts]);


  const value = useMemo(() => ({
    alerts,
    createShippingAlert,
    acceptShippingAlert,
    updateShippingAlertStatus,
    getAlertsBySeller,
    getAlertsByDeliveryPerson,
    getAvailableAlerts,
    isLoaded,
  }), [alerts, createShippingAlert, acceptShippingAlert, updateShippingAlertStatus, getAlertsBySeller, getAlertsByDeliveryPerson, getAvailableAlerts, isLoaded]);

  return (
    <ShippingAlertContext.Provider value={value}>
      {children}
    </ShippingAlertContext.Provider>
  );
};

