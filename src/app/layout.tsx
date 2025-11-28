import type { Metadata } from 'next';
import { Nunito_Sans } from 'next/font/google';
import './globals.css';
import { RootProvider } from '@/providers/root-provider';
import { Toaster } from '@/components/ui/toaster';

// Optimización de fuentes: Cargar solo la fuente y los pesos necesarios.
const nunito_sans = Nunito_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-nunito-sans',
});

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
        {/* Los enlaces a Google Fonts se eliminan para usar next/font */}
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
        <meta name="theme-color" content="#FF2301" />
      </head>
      {/* Se aplica la variable de la fuente y la clase de la fuente al body */}
      <body className={`${nunito_sans.variable} font-body antialiased flex flex-col min-h-screen bg-white dark:bg-neutral-darkest scrollbar-hide`}>
        <RootProvider>
          <div className="flex-grow flex flex-col">
            {children}
          </div>
          <Toaster />
        </RootProvider>
      </body>
    </html>
  );
}
