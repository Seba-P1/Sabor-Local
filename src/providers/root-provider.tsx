
"use client";

import React, { ReactNode } from 'react';
import { SupabaseAuthProvider } from '@/context/supabase-auth-context';
import { ThemeProvider } from "@/context/theme-provider";
import { ProductProvider } from '@/context/product-context';
import { ShippingAlertProvider } from '@/context/shipping-alert-context';
import { RatingProvider } from '@/context/rating-context';
import { CartProvider } from '@/context/cart-context';

// NOTA: SellerProvider y OrderProvider fueron eliminados porque su lógica
// ahora reside en SupabaseAuthProvider (para sellers) y en un store de Zustand
// (para orders), que no requieren un Provider en el árbol.

const MemoizedThemeProvider = React.memo(ThemeProvider);
const MemoizedSupabaseAuthProvider = React.memo(SupabaseAuthProvider);
const MemoizedProductProvider = React.memo(ProductProvider);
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
        <MemoizedProductProvider>
            <MemoizedShippingAlertProvider>
                <MemoizedRatingProvider>
                <MemoizedCartProvider>
                    {children}
                </MemoizedCartProvider>
                </MemoizedRatingProvider>
            </MemoizedShippingAlertProvider>
        </MemoizedProductProvider>
      </MemoizedSupabaseAuthProvider>
    </MemoizedThemeProvider>
  ), [children]);

  return providerTree;
}
