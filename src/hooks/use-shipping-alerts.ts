
"use client";

import { useContext } from "react";
import { ShippingAlertContext } from "@/context/shipping-alert-context";
import type { ShippingAlertContextType } from "@/types";

export const useShippingAlerts = (): ShippingAlertContextType => {
  const context = useContext(ShippingAlertContext);
  if (context === undefined) {
    throw new Error("useShippingAlerts must be used within a ShippingAlertProvider");
  }
  return context;
};
