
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
    // This context no longer pre-fetches all alerts to avoid security rule conflicts.
    // Data is now fetched directly by the components that need it (e.g., repartidor/page).
    setIsLoaded(true);
  }, [user]);


  const createShippingAlert = useCallback(async (data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId'>) => {
    const newAlert: Omit<ShippingAlert, 'id'> = {
      ...data,
      status: 'pending',
      zone: getZoneFromAddress(data.deliveryAddress),
      createdAt: new Date().toISOString(),
      deliveryPersonId: null,
    };
    await addDoc(collection(db, "alerts"), newAlert);
  }, []);

  const acceptShippingAlert = useCallback(async (alertId: string, deliveryPersonId: string) => {
    const alertRef = doc(db, "alerts", alertId);
    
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

  const updateShippingAlertStatus = useCallback(async (alertId: string, status: ShippingAlertStatus) => {
    const alertRef = doc(db, "alerts", alertId);
    await updateDoc(alertRef, { status });
  }, []);

  const value = useMemo(() => ({
    alerts: [], // This context no longer holds the central list of alerts
    createShippingAlert,
    acceptShippingAlert,
    updateShippingAlertStatus,
    isLoaded,
  }), [createShippingAlert, acceptShippingAlert, updateShippingAlertStatus, isLoaded]);

  return (
    <ShippingAlertContext.Provider value={value}>
      {children}
    </ShippingAlertContext.Provider>
  );
};
