
"use client";

import { useContext } from "react";
import { SellerContext } from "@/context/seller-context";
import type { SellerContextType } from "@/types";

export const useSellers = (): SellerContextType => {
  const context = useContext(SellerContext);
  if (context === undefined) {
    throw new Error("useSellers must be used within a SellerProvider");
  }
  return context;
};
