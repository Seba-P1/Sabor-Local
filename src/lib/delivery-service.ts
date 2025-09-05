
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { DeliveryPerson } from '@/types';


function sanitizeDeliveryPayload(data: Partial<DeliveryPerson>): Partial<DeliveryPerson> {
    const payload: Partial<DeliveryPerson> = {};
    if ('name' in data) payload.name = data.name || '';
    if ('dni' in data) payload.dni = data.dni || '';
    if ('phone' in data) payload.phone = data.phone || '';
    if ('email' in data) payload.email = data.email || '';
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
  
  const payload: any = {
      ...sanitizeDeliveryPayload(data),
      updatedAt: serverTimestamp(),
  };
  // Don't overwrite createdAt on update
  delete payload.createdAt;
  
  console.info("[DeliveryService] Attempting to update profile...", { uid, payload });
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
