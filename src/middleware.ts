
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
  
  // Workaround for Cloud Workstations environment proxy issues
  if (pathname.startsWith('/_workstation')) {
      return NextResponse.next();
  }

  const sessionCookie = request.cookies.get('session')?.value || '';

  let isAuthenticated = false;

  // Only verify the session if the cookie exists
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
        // Treat error as not authenticated
        isAuthenticated = false;
    }
  }


  // If the user is authenticated and tries to go to /login, redirect to the main page
  if (isAuthenticated && pathname === '/login') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // If the user is not authenticated and tries to access a protected route, redirect to /login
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
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - and PWA assets
     */
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.json|logo.png|logo-dark.svg|icon-192x192.png|icon-512x512.png|icon-1200x800.png).*)',
  ],
}
