"use client";

import { ReactNode } from 'react';
import { UserProvider } from '@/context/auth-context';
import { ThemeProvider } from "@/context/theme-provider";
import { SellerProvider } from '@/context/seller-context';
import { ProductProvider } from '@/context/product-context';
import { OrderProvider } from '@/context/order-context';
import { ShippingAlertProvider } from '@/context/shipping-alert-context';
import { RatingProvider } from '@/context/rating-context';
import { CartProvider } from '@/context/cart-context';

/**
 * Provider raíz optimizado
 * IMPORTANTE: NO memoizar providers individuales - causa problemas con context
 */
export function RootProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <UserProvider>
        <SellerProvider>
          <ProductProvider>
            <OrderProvider>
              <ShippingAlertProvider>
                <RatingProvider>
                  <CartProvider>
                    {children}
                  </CartProvider>
                </RatingProvider>
              </ShippingAlertProvider>
            </OrderProvider>
          </ProductProvider>
        </SellerProvider>
      </UserProvider>
    </ThemeProvider>
  );
}