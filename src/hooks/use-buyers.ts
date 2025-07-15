
"use client";

import { useContext } from "react";
import { BuyerContext } from "@/context/buyer-context";

export const useBuyers = () => {
  const context = useContext(BuyerContext);
  if (context === undefined) {
    throw new Error("useBuyers must be used within a BuyerProvider");
  }
  return context;
};
