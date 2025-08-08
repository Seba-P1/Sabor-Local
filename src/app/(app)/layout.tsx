
import { AuthProvider } from '@/context/auth-context';
import { CartProvider } from '@/context/cart-context';
import { ProductProvider } from '@/context/product-context';
import { SellerProvider } from '@/context/seller-context';
import { OrderProvider } from '@/context/order-context';
import { Toaster } from '@/components/ui/toaster';
import { BuyerProvider } from '@/context/buyer-context';
import { DeliveryPersonProvider } from '@/context/delivery-person-context';
import { ShippingAlertProvider } from '@/context/shipping-alert-context';
import { RatingProvider } from '@/context/rating-context';
import Link from 'next/link';
import { ThemeProvider } from '@/context/theme-provider';

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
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
                            <div className="flex-grow flex flex-col min-h-screen">
                              {children}
                            <footer className="text-center p-6 w-full flex-shrink-0 bg-gray-950">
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
                            </div>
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
  );
}
