
import { NextResponse, type NextRequest } from 'next/server';
import { adminApp, adminAuth } from '@/lib/auth/admin';

// This line ensures the admin app is initialized before use.
const an = adminApp;

export async function POST(request: NextRequest) {
  const sessionCookie = request.cookies.get('session')?.value || '';

  if (!sessionCookie) {
    return NextResponse.json({ isAuthenticated: false }, { status: 401 });
  }

  try {
    // Use the imported adminAuth instance to verify the session cookie
    const decodedToken = await adminAuth.verifySessionCookie(sessionCookie, true);
    return NextResponse.json({ isAuthenticated: true, uid: decodedToken.uid }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ isAuthenticated: false }, { status: 401 });
  }
}
