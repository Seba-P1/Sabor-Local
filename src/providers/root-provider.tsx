
"use client";

import React, { ReactNode } from 'react';
import { SupabaseAuthProvider } from '@/context/supabase-auth-context';
import { ThemeProvider } from "@/context/theme-provider";
import { SellerProvider } from '@/context/seller-context';
import { ProductProvider } from '@/context/product-context';
import { OrderProvider } from '@/context/order-context';
import { ShippingAlertProvider } from '@/context/shipping-alert-context';
import { RatingProvider } from '@/context/rating-context';
import { CartProvider } from '@/context/cart-context';
// FirebaseErrorListener is no longer needed as Firebase is deprecated.
// import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

const MemoizedThemeProvider = React.memo(ThemeProvider);
const MemoizedSupabaseAuthProvider = React.memo(SupabaseAuthProvider);
const MemoizedSellerProvider = React.memo(SellerProvider);
const MemoizedProductProvider = React.memo(ProductProvider);
const MemoizedOrderProvider = React.memo(OrderProvider);
const MemoizedShippingAlertProvider = React.memo(ShippingAlertProvider);
const MemoizedRatingProvider = React.memo(RatingProvider);
const MemoizedCartProvider = React.memo(CartProvider);


/**
 * Provider raíz optimizado con memoización para prevenir re-renders en cascada.
 */
export function RootProvider({ children }: { children: ReactNode }) {
  
  const providerTree = React.useMemo(() => (
    <MemoizedThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <MemoizedSupabaseAuthProvider>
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
      </MemoizedSupabaseAuthProvider>
    </MemoizedThemeProvider>
  ), [children]);

  return providerTree;
}
