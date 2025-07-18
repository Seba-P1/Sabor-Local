
"use client";

import { useContext } from "react";
import { ShippingAlertContext } from "@/context/shipping-alert-context";

export const useShippingAlerts = () => {
  const context = useContext(ShippingAlertContext);
  if (context === undefined) {
    throw new Error("useShippingAlerts must be used within a ShippingAlertProvider");
  }
  return context;
};
