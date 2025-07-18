"use client"; 
import type { Metadata } from 'next';
import { AuthProvider } from '@/context/auth-context';
import { CartProvider } from '@/context/cart-context';
import { ProductProvider } from '@/context/product-context';
import { SellerProvider } from '@/context/seller-context';
import { OrderProvider } from '@/context/order-context';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import { currentUser } from '@/lib/auth/server';
import { BuyerProvider } from '@/context/buyer-context';
import { initMercadoPago } from '@mercadopago/sdk-react';

// ▼▼▼ AQUÍ VA LA INICIALIZACIÓN ▼▼▼
// Reemplaza con tu Public Key de PRUEBA.
initMercadoPago('TEST-f1fd591e-6407-46ac-b991-26e2b0da396a');


export const metadata: Metadata = {
  title: 'SaborLocalRC',
  description: 'Tu delivery de comida local.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await currentUser();

  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <AuthProvider initialUser={user || null}>
          <BuyerProvider>
            <SellerProvider>
              <ProductProvider>
                <OrderProvider>
                  <CartProvider>
                    {children}
                    <Toaster />
                  </CartProvider>
                </OrderProvider>
              </ProductProvider>
            </SellerProvider>
          </BuyerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
