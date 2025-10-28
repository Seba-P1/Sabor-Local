"use client";

import { ReactNode, useMemo, memo } from 'react';
import { UserProvider } from '@/context/auth-context';
import { ThemeProvider } from "@/context/theme-provider";
import { SellerProvider } from '@/context/seller-context';
import { ProductProvider } from '@/context/product-context';
import { OrderProvider } from '@/context/order-context';
import { ShippingAlertProvider } from '@/context/shipping-alert-context';
import { RatingProvider } from '@/context/rating-context';
import { CartProvider } from '@/context/cart-context';

// Memoizar cada provider individualmente para prevenir re-renders
const MemoizedThemeProvider = memo(({ children }: { children: ReactNode }) => (
  <ThemeProvider
    attribute="class"
    defaultTheme="dark"
    enableSystem={false}
    disableTransitionOnChange
  >
    {children}
  </ThemeProvider>
));

const MemoizedUserProvider = memo(({ children }: { children: ReactNode }) => (
  <UserProvider>
    {children}
  </UserProvider>
));

const MemoizedSellerProvider = memo(({ children }: { children: ReactNode }) => (
  <SellerProvider>
    {children}
  </SellerProvider>
));

const MemoizedProductProvider = memo(({ children }: { children: ReactNode }) => (
  <ProductProvider>
    {children}
  </ProductProvider>
));

const MemoizedOrderProvider = memo(({ children }: { children: ReactNode }) => (
  <OrderProvider>
    {children}
  </OrderProvider>
));

const MemoizedShippingAlertProvider = memo(({ children }: { children: ReactNode }) => (
  <ShippingAlertProvider>
    {children}
  </ShippingAlertProvider>
));

const MemoizedRatingProvider = memo(({ children }: { children: ReactNode }) => (
  <RatingProvider>
    {children}
  </RatingProvider>
));

const MemoizedCartProvider = memo(({ children }: { children: ReactNode }) => (
  <CartProvider>
    {children}
  </CartProvider>
));

export function RootProvider({ children }: { children: ReactNode }) {
  // Memoizar el árbol completo de providers
  const providerTree = useMemo(() => {
    return (
      <MemoizedThemeProvider>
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
    );
  }, [children]);

  return providerTree;
}