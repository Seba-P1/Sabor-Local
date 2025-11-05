import type { Metadata } from 'next';
import './globals.css';
import { RootProvider } from '@/providers/root-provider';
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
        <link href="https://fonts.googleapis.com/css2?family=Lato:wght@300;400;500;600;700;800&family=Montserrat:wght@300;400;500;600;700;800&family=Nunito+Sans:wght@300;400;500;600;700;800&family=Open+Sans:wght@300;400;500;600;700;800&family=Red+Hat+Display:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
        <meta name="theme-color" content="#FF2301" />
      </head>
      <body className="font-body antialiased flex flex-col min-h-screen bg-white dark:bg-neutral-darkest scrollbar-hide">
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
