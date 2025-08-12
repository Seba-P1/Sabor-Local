
import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-provider';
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
      <body className="font-body antialiased flex flex-col h-full bg-background">
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <AuthProvider>
              <BuyerProvider>
                <SellerProvider>
                  <DeliveryPersonProvider>
                    <ProductProvider>
                      <OrderProvider>
                        <ShippingAlertProvider>
                          <RatingProvider>
                            <CartProvider>
                              <div className="flex flex-col flex-grow min-h-screen">
                                {children}
                              </div>
                              <footer className="text-center p-6 w-full flex-shrink-0 bg-background">
                                  <div className="container mx-auto text-sm text-muted-foreground">
                                  <div className="flex justify-center items-center gap-4 mb-2">
                                      <Link href="/legal/terminos" className="hover:text-primary transition-colors">Términos y Condiciones</Link>
                                      <span className='text-muted-foreground/50'>•</span>
                                      <Link href="/legal/privacidad" className="hover:text-primary transition-colors">Política de Privacidad</Link>
                                      <span className='text-muted-foreground/50'>•</span>
                                      <Link href="/legal" className="hover:text-primary transition-colors">Ayuda</Link>
                                  </div>
                                  <p>&copy; 2025 SaborLocal-RC. Todos los derechos reservados.</p>
                                  </div>
                              </footer>
                              <Toaster />
                            </CartProvider>
                          </RatingProvider>
                        </ShippingAlertProvider>
                      </OrderProvider>
                    </ProductProvider>
                  </DeliveryPersonProvider>
                </SellerProvider>
              </BuyerProvider>
            </AuthProvider>
          </ThemeProvider>
      </body>
    </html>
  );
}
