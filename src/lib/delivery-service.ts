
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { DeliveryPerson } from '@/types';

function sanitizeDeliveryPayload(data: Partial<DeliveryPerson>): Partial<DeliveryPerson> {
    const payload: Partial<DeliveryPerson> = {};
    if ('name' in data) payload.name = data.name || '';
    if ('email' in data) payload.email = data.email || '';
    if ('dni' in data) payload.dni = data.dni || '';
    if ('phone' in data) payload.phone = data.phone || '';
    if ('avatar' in data) payload.avatar = data.avatar || '';
    if ('isAvailable' in data) payload.isAvailable = data.isAvailable ?? false;
    payload.workZones = Array.isArray(data.workZones) ? data.workZones.filter(Boolean) : [];
    payload.rating = data.rating ?? { average: 0, count: 0 };
    return payload;
}


export async function createDeliveryPersonProfile(uid: string, data: Partial<DeliveryPerson>) {
  if (!uid) throw new Error("Authentication UID is required to create a profile.");
  
  const ref = doc(db, 'deliveryPersons', uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    throw new Error('El perfil de repartidor ya existe.');
  }

  const payload = {
      ...sanitizeDeliveryPayload(data),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
  };
  
  console.info("[DeliveryService] Attempting to create profile...", { uid, payload });
  await setDoc(ref, payload);
}


export async function updateDeliveryPersonProfile(uid: string, data: Partial<DeliveryPerson>) {
  if (!uid) throw new Error("Authentication UID is required to update a profile.");
  
  const ref = doc(db, 'deliveryPersons', uid);
  
  const cleaned: any = {};
  if ('name' in data) cleaned.name = data.name ?? '';
  if ('dni' in data) cleaned.dni = data.dni ?? '';
  if ('phone' in data) cleaned.phone = data.phone ?? '';
  if ('avatar' in data) cleaned.avatar = data.avatar ?? '';
  if ('isAvailable' in data) cleaned.isAvailable = data.isAvailable ?? false;
  if ('workZones' in data) cleaned.workZones = Array.isArray(data.workZones) ? data.workZones.filter(Boolean) : [];
  
  cleaned.updatedAt = serverTimestamp();
  
  console.info("[DeliveryService] Attempting to update profile...", { uid, payload: cleaned });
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

    
