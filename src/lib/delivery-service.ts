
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
  
  // Construye un payload limpio solo con los campos que se van a actualizar
  const cleaned: Partial<DeliveryPerson> & { updatedAt: any } = {
    updatedAt: serverTimestamp(),
  };

  if (data.name !== undefined) cleaned.name = data.name;
  if (data.dni !== undefined) cleaned.dni = data.dni;
  if (data.phone !== undefined) cleaned.phone = data.phone;
  if (data.avatar !== undefined) cleaned.avatar = data.avatar;
  if (data.isAvailable !== undefined) cleaned.isAvailable = data.isAvailable;
  if (data.workZones !== undefined) cleaned.workZones = data.workZones;

  console.info("[DeliveryService] Attempting to UPDATE profile...", { uid, payload: cleaned });
  await updateDoc(ref, cleaned);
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
