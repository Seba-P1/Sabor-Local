"use client";

import { ReactNode, useMemo } from 'react';
import React from 'react';
import { UserProvider } from '@/context/auth-context';
import { ThemeProvider } from "@/context/theme-provider";
import { SellerProvider } from '@/context/seller-context';
import { ProductProvider } from '@/context/product-context';
import { OrderProvider } from '@/context/order-context';
import { ShippingAlertProvider } from '@/context/shipping-alert-context';
import { RatingProvider } from '@/context/rating-context';
import { CartProvider } from '@/context/cart-context';

// Memoized providers to prevent unnecessary re-renders
const MemoizedThemeProvider = React.memo(ThemeProvider);
const MemoizedUserProvider = React.memo(UserProvider);
const MemoizedSellerProvider = React.memo(SellerProvider);
const MemoizedProductProvider = React.memo(ProductProvider);
const MemoizedOrderProvider = React.memo(OrderProvider);
const MemoizedShippingAlertProvider = React.memo(ShippingAlertProvider);
const MemoizedRatingProvider = React.memo(RatingProvider);
const MemoizedCartProvider = React.memo(CartProvider);


export function RootProvider({ children }: { children: React.Node }) {
  // useMemo to stabilize the provider tree
  const providerTree = useMemo(() => (
    <MemoizedThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <MemoizedUserProvider>
        <MemoizedSellerProvider>
          <MemoizedProductProvider>
            <MemoizedOrderProvider>
              <MemoizedShippingAlertProvider>
                <MemoizedRatingProvider>
                  <MemoizedCartProvider>
                    {children}
                  </MemoizedCartProvider>
                </MemoizedRatingProvider>
              </MemoizedShippingAlertProvider>
            </MemoizedOrderProvider>
          </MemoizedProductProvider>
        </MemoizedSellerProvider>
      </MemoizedUserProvider>
    </MemoizedThemeProvider>
  ), [children]);

  return providerTree;
}
