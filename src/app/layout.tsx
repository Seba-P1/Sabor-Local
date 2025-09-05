
import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from "@/context/theme-provider";
import { BuyerProvider } from '@/context/buyer-context';
import { SellerProvider } from '@/context/seller-context';
import { DeliveryPersonProvider } from '@/context/delivery-person-context';
import { ProductProvider } from '@/context/product-context';
import { OrderProvider } from '@/context/order-context';
import { ShippingAlertProvider } from '@/context/shipping-alert-context';
import { RatingProvider } from '@/context/rating-context';
import { CartProvider } from '@/context/cart-context';
import { Toaster } from '@/components/ui/toaster';


export const metadata: Metadata = {
  title: 'SaborLocalRC',
  description: 'Tu delivery de comida local.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="es" className="h-full" suppressHydrationWarning>
       <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
        <meta name="theme-color" content="#FF8000" />
      </head>
      <body className="font-body antialiased flex flex-col min-h-screen bg-background">
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <AuthProvider>
                <SellerProvider>
                  <ProductProvider>
                    <BuyerProvider>
                      <DeliveryPersonProvider>
                        <OrderProvider>
                          <ShippingAlertProvider>
                            <RatingProvider>
                                <CartProvider>
                                  <div className="flex-grow flex flex-col">
                                    {children}
                                  </div>
                                  <Toaster />
                                </CartProvider>
                            </RatingProvider>
                          </ShippingAlertProvider>
                        </OrderProvider>
                      </DeliveryPersonProvider>
                    </BuyerProvider>
                  </ProductProvider>
                </SellerProvider>
            </AuthProvider>
          </ThemeProvider>
      </body>
    </html>
  );
}
