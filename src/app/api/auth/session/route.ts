
import {NextRequest, NextResponse} from 'next/server';
import { adminApp, adminAuth } from '@/lib/auth/admin';
import {cookies} from 'next/headers';

export async function POST(req: NextRequest) {
  // This line ensures the admin app is initialized before use.
  const an = adminApp;
  const {idToken} = await req.json();
  const cookieStore = cookies();

  if (!idToken) {
    // Clear the cookie
    cookieStore.delete('session');
    return NextResponse.json({success: true});
  }

  const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days

  try {
    // Use the imported adminAuth instance to create the session cookie
    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn,
    });
    cookieStore.set('session', sessionCookie, {
      maxAge: expiresIn,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    return NextResponse.json({success: true});
  } catch (e) {
    console.error('Failed to create session cookie:', e);
    return new Response('Failed to create session', {status: 401});
  }
}
