
"use client";

import { useContext } from "react";
import { OrderContext } from "@/context/order-context";
import type { OrderContextType } from "@/types";

export const useOrders = (): OrderContextType => {
  const context = useContext(OrderContext);
  if (context === undefined) {
    throw new Error("useOrders must be used within an OrderProvider");
  }
  return context;
};
