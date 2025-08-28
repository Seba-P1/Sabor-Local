
"use client";

import { useContext } from "react";
import { DeliveryPersonContext } from "@/context/delivery-person-context";
import type { DeliveryPersonContextType } from "@/types";

export const useDeliveryPersons = (): DeliveryPersonContextType => {
  const context = useContext(DeliveryPersonContext);
  if (context === undefined) {
    throw new Error("useDeliveryPersons must be used within a DeliveryPersonProvider");
  }
  return context;
};
