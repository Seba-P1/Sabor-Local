
import type { Metadata } from 'next';
import { AuthProvider } from '@/context/auth-context';
import { CartProvider } from '@/context/cart-context';
import { ProductProvider } from '@/context/product-context';
import { SellerProvider } from '@/context/seller-context';
import { OrderProvider } from '@/context/order-context';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import { BuyerProvider } from '@/context/buyer-context';
import { DeliveryPersonProvider } from '@/context/delivery-person-context';
import { ShippingAlertProvider } from '@/context/shipping-alert-context';
import { RatingProvider } from '@/context/rating-context';
import Link from 'next/link';
import { ThemeProvider } from '@/context/theme-provider';
import { UserSessionProvider } from '@/context/user-session-provider';

export const metadata: Metadata = {
  title: 'SaborLocalRC',
  description: 'Tu delivery de comida local.',
  manifest: "/manifest.json",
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
      <body className="font-body antialiased flex flex-col h-full">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <UserSessionProvider>
              <BuyerProvider>
                <SellerProvider>
                  <DeliveryPersonProvider>
                    <ProductProvider>
                      <OrderProvider>
                        <ShippingAlertProvider>
                          <RatingProvider>
                            <CartProvider>
                              <div className="flex-grow">
                                {children}
                              </div>
                              <Toaster />
                              <footer className="bg-muted/50 text-muted-foreground text-center p-6 mt-12 w-full flex-shrink-0">
                                <div className="container mx-auto text-sm">
                                  <div className="flex justify-center items-center gap-4 mb-2">
                                    <Link href="/legal/terminos" className="hover:text-primary transition-colors">Términos y Condiciones</Link>
                                    <span className='text-gray-400'>•</span>
                                    <Link href="/legal/privacidad" className="hover:text-primary transition-colors">Política de Privacidad</Link>
                                    <span className='text-gray-400'>•</span>
                                    <Link href="/legal" className="hover:text-primary transition-colors">Ayuda</Link>
                                  </div>
                                  <p>&copy; 2025 SaborLocal-RC. Todos los derechos reservados.</p>
                                </div>
                              </footer>
                            </CartProvider>
                          </RatingProvider>
                        </ShippingAlertProvider>
                      </OrderProvider>
                    </ProductProvider>
                  </DeliveryPersonProvider>
                </SellerProvider>
              </BuyerProvider>
            </UserSessionProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
