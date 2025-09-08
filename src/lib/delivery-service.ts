
'use client';

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { DeliveryPerson } from '@/types';

// Función interna para crear un payload válido y seguro para la creación.
function buildCreatePayload(uid: string, data: Partial<DeliveryPerson>, email: string): any {
  console.info('[DeliveryService] Building payload for CREATE operation', { uid, email, data });
  return {
    name: data.name || '',
    dni: data.dni || '',
    phone: data.phone || '',
    email: email, // Campo obligatorio añadido
    avatar: data.avatar || '',
    isAvailable: data.isAvailable ?? false,
    workZones: Array.isArray(data.workZones) ? data.workZones.filter(Boolean) : [],
    rating: data.rating ?? { average: 0, count: 0 },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

// Función interna para crear un payload válido y seguro para la actualización.
function buildUpdatePayload(data: Partial<DeliveryPerson>): any {
  const payload: Partial<DeliveryPerson> & { updatedAt: any } = {
      updatedAt: serverTimestamp(),
  };

  if ('name' in data && data.name !== undefined) payload.name = data.name || '';
  if ('dni' in data && data.dni !== undefined) payload.dni = data.dni || '';
  if ('phone' in data && data.phone !== undefined) payload.phone = data.phone || '';
  if ('avatar' in data && data.avatar !== undefined) payload.avatar = data.avatar || '';
  if ('isAvailable' in data && data.isAvailable !== undefined) payload.isAvailable = data.isAvailable ?? false;
  if ('workZones' in data && data.workZones !== undefined) payload.workZones = Array.isArray(data.workZones) ? data.workZones.filter(Boolean) : [];
  
  console.info('[DeliveryService] Building payload for UPDATE operation', payload);
  return payload;
}


export async function createDeliveryPersonProfile(uid: string, email: string, data: Partial<DeliveryPerson>) {
  if (!uid || !email) throw new Error("Authentication UID and email are required to create a profile.");
  
  const ref = doc(db, 'deliveryPersons', uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    throw new Error('El perfil de repartidor ya existe.');
  }

  const payload = buildCreatePayload(uid, data, email);

  console.info("[DeliveryService] Attempting to CREATE profile...", { uid, payload });
  await setDoc(ref, payload);
}


export async function updateDeliveryPersonProfile(uid: string, data: Partial<DeliveryPerson>) {
  if (!uid) throw new Error("Authentication UID is required to update a profile.");
  
  const ref = doc(db, 'deliveryPersons', uid);
  const payload = buildUpdatePayload(data);

  console.info("[DeliveryService] Attempting to UPDATE profile...", { uid, payload });
  await updateDoc(ref, payload);
}

export async function getDeliveryPersonById(uid: string): Promise<DeliveryPerson | null> {
    if (!uid) return null;
    const ref = doc(db, 'deliveryPersons', uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
        return null;
    }
    return { id: snap.id, ...snap.data() } as DeliveryPerson;
}
