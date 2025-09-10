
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


export async function createDeliveryPersonProfile(uid: string, email: string, profileData: any) {
  if (!uid) throw new Error("createDeliveryPersonProfile: missing uid");
  if (!email) throw new Error("createDeliveryPersonProfile: missing email");

  const docRef = doc(db, "deliveryPersons", uid);

  const payload = {
    uid: uid.toString(),
    email: String(email).trim(),
    name: String(profileData?.name ?? "").trim(),
    dni: String(profileData?.dni ?? "").trim(),
    phone: String(profileData?.phone ?? "").trim(),
    avatar: String(profileData?.avatar ?? "").trim(),
    isAvailable: profileData?.isAvailable ?? false,
    workZones: Array.isArray(profileData?.workZones) ? profileData.workZones.filter(Boolean) : [],
    rating: profileData?.rating ?? { average: 0, count: 0 },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  console.info("[DEBUG] Will attempt setDoc for deliveryPersons/%s with payload:", uid, payload);

  try {
    await setDoc(docRef, payload, { merge: true });
    console.info("[DEBUG] setDoc succeeded for", ref.path);
    return { ok: true };
  } catch (err: any) {
    const auth = getAuth();
    const currentUser = auth.currentUser;
    console.error("[DEBUG] setDoc FAILED", {
      code: err?.code,
      message: err?.message,
      stack: err?.stack,
      uidFromAuth: currentUser?.uid,
      authEmail: currentUser?.email,
      payload,
    });
    throw new Error(`createDeliveryPersonProfile failed: ${err?.message ?? err}`);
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
