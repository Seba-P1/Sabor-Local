
import { NextResponse, type NextRequest } from 'next/server';
import { auth } from 'firebase-admin';
import { adminApp } from '@/lib/auth/admin';

// This initializes Firebase Admin SDK.
const an = adminApp;

export async function POST(request: NextRequest) {
  const sessionCookie = request.cookies.get('session')?.value || '';

  if (!sessionCookie) {
    return NextResponse.json({ isAuthenticated: false }, { status: 401 });
  }

  try {
    const decodedToken = await auth().verifySessionCookie(sessionCookie, true);
    return NextResponse.json({ isAuthenticated: true, uid: decodedToken.uid }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ isAuthenticated: false }, { status: 401 });
  }
}
