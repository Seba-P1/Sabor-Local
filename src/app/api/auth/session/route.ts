
import {auth} from 'firebase-admin';
import {NextRequest, NextResponse} from 'next/server';
import {app} from '@/lib/auth/admin';
import {cookies} from 'next/headers';

export async function POST(req: NextRequest) {
  const an = app;
  const {idToken} = await req.json();

  if (!idToken) {
    // Clear the cookie
    cookies().delete('session');
    return NextResponse.json({success: true});
  }

  const expiresIn = 60 * 60 * 24 * 5 * 1000;

  try {
    const sessionCookie = await auth().createSessionCookie(idToken, {
      expiresIn,
    });
    cookies().set('session', sessionCookie, {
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
