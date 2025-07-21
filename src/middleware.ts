import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { auth } from 'firebase-admin';
import { app } from '@/lib/auth/admin';

// Initialize Firebase Admin App
const adminApp = app;

const protectedRoutes = [
    '/dashboard/comprador',
    '/dashboard/vendedor',
    '/dashboard/repartidor',
    '/welcome',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('session')?.value || '';

  // 1. Verify the session cookie
  let decodedToken: auth.DecodedIdToken | null = null;
  try {
    decodedToken = await auth().verifySessionCookie(sessionCookie, true);
  } catch (error) {
    // Session cookie is invalid or expired.
    // If the user is trying to access a protected route, redirect to login.
    if (protectedRoutes.some(p => pathname.startsWith(p))) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('redirect', pathname);
      return NextResponse.redirect(url);
    }
  }
  
  // 2. Handle routing based on authentication status
  if (decodedToken) {
    // User is authenticated
    // If they try to access login, redirect to home
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  } else {
    // User is not authenticated
    // If they try to access a protected route, redirect to login
    if (protectedRoutes.some(p => pathname.startsWith(p))) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('redirect', pathname);
      return NextResponse.redirect(url);
    }
  }
  
  // 3. Add user info to headers for Server Components
  const requestHeaders = new Headers(request.headers);
  if (decodedToken) {
    requestHeaders.set('X-User-ID', decodedToken.uid);
    requestHeaders.set('X-User-Email', decodedToken.email || '');
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - manifest.json and icons (PWA assets)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.json|logo.png|logo-dark.svg|icon-192x192.png|icon-512x512.png).*)',
  ],
}
