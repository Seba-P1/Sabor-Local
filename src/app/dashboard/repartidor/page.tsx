'use client';
import { useEffect } from 'react';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function DeliveryDashboard() {
  // DEBUGGING - Agrega esto temporalmente
  useEffect(() => {
    console.log('=== DEBUGGING AUTHENTICATION ===');
    console.log('1. Auth object:', auth);
    console.log('2. Current user (sync):', auth.currentUser);
    
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('3. Auth state changed:', user);
      console.log('4. User UID:', user?.uid);
      console.log('5. User email:', user?.email);
      
      if (user) {
        // Intenta la consulta solo cuando el usuario esté autenticado
        testFirestoreQuery(user.uid);
      }
    });

    return () => unsubscribe();
  }, []);

  const testFirestoreQuery = async (uid: string) => {
    try {
      console.log('6. Testing Firestore query with UID:', uid);
      
      // Importa aquí para evitar problemas de SSR
      const { collection, getDocs } = await import('firebase/firestore');
      const { db } = await import('@/lib/firebase');
      
      const alertsRef = collection(db, 'alerts');
      console.log('7. Collection reference created:', alertsRef);
      
      const snapshot = await getDocs(alertsRef);
      console.log('8. Query successful! Documents:', snapshot.size);
      
      snapshot.forEach(doc => {
        console.log('9. Document data:', doc.id, doc.data());
      });
      
    } catch (error: any) {
      console.error('10. Firestore query failed:', error);
      console.error('11. Error code:', error.code);
      console.error('12. Error message:', error.message);
    }
  };

  return (
    <div>
      <h1>Debug de Autenticación</h1>
      <p>Revisa la consola del navegador para ver los logs de debugging</p>
    </div>
  );
}
