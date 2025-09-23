
/**
 * @fileoverview Script para auditar la colección /sellers, contando sus productos
 * y verificando la existencia de contrapartes en /users y /publicUsers.
 * 
 * Uso:
 * 1. Configura tus credenciales de admin:
 *    export GOOGLE_APPLICATION_CREDENTIALS="/ruta/a/tu/clave.json"
 * 2. Ejecuta: `node scripts/prod-audit-sellers.js`
 *
 * Salida esperada de ejemplo:
 * --- Iniciando auditoría de la colección /sellers...
 * Se encontraron 2 vendedores en /sellers.
 * --------------------------------------------------
 * Procesando vendedor SELLER_ID_1...
 *  - Productos en subcolección: 15
 *  - Existe en /users: ✅ SÍ
 *  - Existe en /publicUsers: ✅ SÍ
 * --------------------------------------------------
 * Procesando vendedor SELLER_ID_2...
 *  - Productos en subcolección: 0
 *  - Existe en /users: ❌ NO
 *  - Existe en /publicUsers: ❌ NO
 * --------------------------------------------------
 * Auditoría finalizada.
 */

const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

try {
  admin.initializeApp();
} catch (e) {
  // Ya inicializado
}
const db = getFirestore();

async function auditSellers() {
  console.log('--- Iniciando auditoría de la colección /sellers...');
  
  try {
    const sellersSnapshot = await db.collection('sellers').get();

    if (sellersSnapshot.empty) {
      console.log('No se encontraron documentos en la colección /sellers.');
      return;
    }

    console.log(`Se encontraron ${sellersSnapshot.size} vendedores en /sellers.`);
    console.log('--------------------------------------------------');

    for (const sellerDoc of sellersSnapshot.docs) {
      const sellerId = sellerDoc.id;
      console.log(`Procesando vendedor ${sellerId}...`);

      // Contar productos
      const productsSnapshot = await sellerDoc.ref.collection('products').get();
      console.log(` - Productos en subcolección: ${productsSnapshot.size}`);

      // Verificar existencia en /users
      const userRef = db.collection('users').doc(sellerId);
      const userDoc = await userRef.get();
      console.log(` - Existe en /users: ${userDoc.exists ? '✅ SÍ' : '❌ NO'}`);

      // Verificar existencia en /publicUsers
      const publicUserRef = db.collection('publicUsers').doc(sellerId);
      const publicUserDoc = await publicUserRef.get();
      console.log(` - Existe en /publicUsers: ${publicUserDoc.exists ? '✅ SÍ' : '❌ NO'}`);
      
      console.log('--------------------------------------------------');
    }
  } catch (error) {
    console.error(`❌ ¡FALLO! Error durante la auditoría: ${error.message}`);
    console.error(error);
  } finally {
      console.log('Auditoría finalizada.');
  }
}

auditSellers();
