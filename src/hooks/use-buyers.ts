
"use client";

import { useContext } from "react";
import { BuyerContext } from "@/context/buyer-context";
import type { BuyerContextType } from "@/types";

export const useBuyers = (): BuyerContextType => {
  const context = useContext(BuyerContext);
  if (context === undefined) {
    throw new Error("useBuyers must be used within a BuyerProvider");
  }
  return context;
};
