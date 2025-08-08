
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

export const metadata: Metadata = {
  title: 'SaborLocalRC',
  description: 'Tu delivery de comida local.',
  // manifest: "/manifest.json", // Comentado para evitar errores de CORS en el entorno de desarrollo de Firebase Studio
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
            <BuyerProvider>
              <SellerProvider>
                <DeliveryPersonProvider>
                  <ProductProvider>
                    <OrderProvider>
                      <ShippingAlertProvider>
                        <RatingProvider>
                          <CartProvider>
                            <div className="flex-grow flex flex-col">
                              {children}
                            </div>
                            <Toaster />
                            <footer className="text-center p-6 w-full flex-shrink-0 bg-gray-950/80 backdrop-blur-md">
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
