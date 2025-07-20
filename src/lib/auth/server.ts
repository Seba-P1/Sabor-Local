import {auth} from 'firebase-admin';
import {headers} from 'next/headers';

import {app} from './admin';

export async function currentUser() {
  const an = app;
  const authorization = await headers().get('Authorization');
  const idToken = authorization?.split('Bearer ')[1];

  if (!idToken) return null;
  
  try {
    const decodedIdToken = await auth().verifyIdToken(idToken);
    return decodedIdToken;
  } catch (e) {
    return null;
  }
}
