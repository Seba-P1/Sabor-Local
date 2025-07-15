import type {NextRequest} from 'next/server';
import {NextResponse} from 'next/server';

export async function middleware(request: NextRequest) {
  const session = request.cookies.get('session');
  const {pathname} = request.nextUrl;

  // Permite el acceso a la página de login siempre
  if (pathname.startsWith('/login')) {
    return NextResponse.next();
  }

  // Si no hay sesión, permite el acceso a la página principal para ver la pantalla de oportunidad.
  // Cualquier otra ruta protegida sin sesión será manejada por la lógica de la página (e.g. `currentUser()`).
  if (!session) {
    return NextResponse.next();
  }

  // Si hay sesión, la añadimos a los headers para que esté disponible en los Server Components
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('Authorization', `Bearer ${session.value}`);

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
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
