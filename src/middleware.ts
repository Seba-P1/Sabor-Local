
import type {NextRequest} from 'next/server';
import {NextResponse} from 'next/server';

export async function middleware(request: NextRequest) {
  const session = request.cookies.get('session');

  // If there's a session cookie, add it to the request headers
  // so it can be used by server-side logic (e.g., currentUser()).
  if (session) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('Authorization', `Bearer ${session.value}`);
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // For all other cases, just continue without modifying headers.
  // The logic inside pages/components will handle redirects or show
  // appropriate content based on the presence (or absence) of a user.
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
