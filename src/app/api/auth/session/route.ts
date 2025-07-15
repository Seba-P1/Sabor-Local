import {auth} from 'firebase-admin';
import {NextRequest, NextResponse} from 'next/server';
import {app} from '@/lib/auth/admin';

export async function POST(req: NextRequest) {
  const an = app;
  const idToken = (await req.json()).idToken;
  const expiresIn = 60 * 60 * 24 * 5 * 1000;

  try {
    const sessionCookie = await auth().createSessionCookie(idToken, {
      expiresIn,
    });
    return NextResponse.json({sessionCookie});
  } catch (e) {
    console.log(e);
    return new Response('Failed to create session', {status: 400});
  }
}
