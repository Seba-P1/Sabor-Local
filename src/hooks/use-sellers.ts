
"use client";

import { useContext } from "react";
import { SellerContext } from "@/context/seller-context";

export const useSellers = () => {
  const context = useContext(SellerContext);
  if (context === undefined) {
    throw new Error("useSellers must be used within a SellerProvider");
  }
  return context;
};
