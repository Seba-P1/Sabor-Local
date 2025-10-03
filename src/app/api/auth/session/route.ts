
import {auth} from 'firebase-admin';
import {NextRequest, NextResponse} from 'next/server';
import { adminApp } from '@/lib/auth/admin';
import {cookies} from 'next/headers';

export async function POST(req: NextRequest) {
  const an = adminApp;
  const {idToken} = await req.json();
  const cookieStore = cookies();

  if (!idToken) {
    // Clear the cookie
    cookieStore.delete('session');
    return NextResponse.json({success: true});
  }

  const expiresIn = 60 * 60 * 24 * 5 * 1000;

  try {
    const sessionCookie = await auth().createSessionCookie(idToken, {
      expiresIn,
    });
    cookieStore.set('session', sessionCookie, {
      maxAge: expiresIn,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    });
    return NextResponse.json({success: true});
  } catch (e) {
    console.log(e);
    return new Response('Failed to create session', {status: 400});
  }
}
