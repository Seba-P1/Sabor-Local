import type {NextRequest} from 'next/server';
import {NextResponse} from 'next/server';

export async function middleware(request: NextRequest) {
  const session = request.cookies.get('session');

  // Si no hay sesión y se intenta acceder a una página protegida (que no sea login), redirigir a login
  if (!session && !request.nextUrl.pathname.startsWith('/login')) {
    // Para la página principal, simplemente continuamos para que muestre la pantalla de oportunidad
    if (request.nextUrl.pathname === '/') {
        return NextResponse.next();
    }
  }

  // Si hay sesión, la añadimos a los headers para que esté disponible en los Server Components
  if (session) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('Authorization', `Bearer ${session.value}`);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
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
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
