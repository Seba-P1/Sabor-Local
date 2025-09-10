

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

export async function createDeliveryPersonProfile(uid: string, data: Partial<DeliveryPerson>) {
  if (!uid || !data.email) {
    console.error("[DeliveryService] FATAL: Attempted to create profile with missing UID or email.", { uid, data });
    throw new Error("Authentication UID and email are required to create a profile.");
  }
  
  const ref = doc(db, 'deliveryPersons', uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    console.warn(`[DeliveryService] Profile for UID ${uid} already exists. Aborting creation.`);
    throw new Error('El perfil de repartidor ya existe.');
  }

  const payload = {
    name: data.name?.trim() || "",
    dni: data.dni?.trim() || "",
    phone: data.phone?.trim() || "",
    email: data.email,
    avatar: data.avatar || "",
    isAvailable: data.isAvailable ?? false,
    workZones: Array.isArray(data.workZones) ? data.workZones.filter(Boolean) : [],
    rating: data.rating ?? { average: 0, count: 0 },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // --- DEBUG LOGGING ---
  console.info("[DeliveryService] Attempting to CREATE profile. Analyzing payload...", {
    path: ref.path,
    payload: payload
  });
  // --- END DEBUG LOGGING ---
  
  await setDoc(ref, payload);
}


export async function updateDeliveryPersonProfile(uid: string, data: Partial<DeliveryPerson>) {
  if (!uid) {
     console.error("[DeliveryService] FATAL: Attempted to update profile with missing UID.", { data });
    throw new Error("Authentication UID is required to update a profile.");
  }
  
  const ref = doc(db, 'deliveryPersons', uid);
  
  const cleaned: Partial<DeliveryPerson> & { updatedAt: any } = {
    updatedAt: serverTimestamp(),
  };

  if (data.name !== undefined) cleaned.name = data.name;
  if (data.dni !== undefined) cleaned.dni = data.dni;
  if (data.phone !== undefined) cleaned.phone = data.phone;
  if (data.avatar !== undefined) cleaned.avatar = data.avatar;
  if (data.isAvailable !== undefined) cleaned.isAvailable = data.isAvailable;
  if (data.workZones !== undefined) cleaned.workZones = data.workZones;
  if (data.rating !== undefined) cleaned.rating = data.rating;

  console.info("[DeliveryService] Attempting to UPDATE profile...", { path: ref.path, payload: cleaned });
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

