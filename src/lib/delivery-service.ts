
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
import { getAuth } from "firebase/auth";

export async function createDeliveryPersonProfile(uid: string, data: Partial<DeliveryPerson>) {
  const auth = getAuth();
  const currentUser = auth.currentUser;

  console.info("[DEBUG] createDeliveryPersonProfile called", { uid, currentUser });

  if (!uid || !data.email) {
    console.error("[DeliveryService] FATAL: Missing UID or email", { uid, data });
    throw new Error("Authentication UID and email are required to create a profile.");
  }

  const payload = {
    name: (data.name || "").toString().trim(),
    dni: (data.dni || "").toString().trim(),
    phone: (data.phone || "").toString().trim(),
    email: data.email,
    avatar: (data.avatar ?? "").toString(),
    isAvailable: data.isAvailable ?? false,
    workZones: Array.isArray(data.workZones) ? data.workZones.filter(Boolean) : [],
    rating: data.rating ?? { average: 0, count: 0 },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  console.info("[DEBUG] Will attempt setDoc for deliveryPersons/%s with payload:", uid, payload);

  try {
    const ref = doc(db, 'deliveryPersons', uid);
    await setDoc(ref, payload);
    console.info("[DEBUG] setDoc succeeded for", ref.path);
  } catch (err: any) {
    // Logueá todo lo que puedas en cliente
    console.error("[DEBUG] setDoc FAILED", {
      code: err?.code,
      message: err?.message,
      stack: err?.stack,
      uidFromAuth: currentUser?.uid,
      authEmail: currentUser?.email,
      payload,
    });
    throw err;
  }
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
    try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
            return null;
        }
        return { id: snap.id, ...snap.data() } as DeliveryPerson;
    } catch (error) {
        console.error(`Error getting delivery person ${uid}:`, error);
        return null;
    }
}
