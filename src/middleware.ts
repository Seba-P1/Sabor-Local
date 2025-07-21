
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const protectedRoutes = [
    '/dashboard/comprador',
    '/dashboard/vendedor',
    '/dashboard/repartidor',
    '/welcome',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('session')?.value || '';

  let isAuthenticated = false;

  // Solo verificar la sesión si la cookie existe
  if (sessionCookie) {
    const verifyUrl = new URL('/api/auth/verify-session', request.url);
    try {
      const response = await fetch(verifyUrl, {
        method: 'POST',
        headers: {
          'Cookie': `session=${sessionCookie}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        isAuthenticated = data.isAuthenticated;
      }
    } catch (error) {
        console.error('Error verifying session in middleware:', error);
        // Tratar el error como no autenticado
        isAuthenticated = false;
    }
  }


  // Si el usuario está autenticado y trata de ir a /login, redirigir a la página principal
  if (isAuthenticated && pathname === '/login') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Si el usuario no está autenticado e intenta acceder a una ruta protegida, redirigir a /login
  if (!isAuthenticated && protectedRoutes.some(p => pathname.startsWith(p))) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes, pero se excluye /api/auth/verify-session implicitamente por la lógica)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - manifest.json and icons (PWA assets)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.json|logo.png|logo-dark.svg|icon-192x192.png|icon-512x512.png|icon-1200x800.png).*)',
  ],
}
