
"use client";

import { useContext } from "react";
import { RatingContext } from "@/context/rating-context";
import type { RatingContextType } from "@/types";

export const useRatings = (): RatingContextType => {
  const context = useContext(RatingContext);
  if (context === undefined) {
    throw new Error("useRatings must be used within a RatingProvider");
  }
  return context;
};
