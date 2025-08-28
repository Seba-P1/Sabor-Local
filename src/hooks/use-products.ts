
"use client";

import { useContext } from "react";
import { ProductContext } from "@/context/product-context";
import type { ProductContextType } from "@/types";

// This hook now correctly uses the exported ProductContext
export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (context === undefined) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};
