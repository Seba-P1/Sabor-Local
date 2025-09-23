/**
 * @fileoverview Script para migrar datos de la colección /sellers a /users.
 * 
 * Uso:
 * 1. Simulación (no escribe en la BD): `node scripts/migrate-sellers-to-users.js` o `node scripts/migrate-sellers-to-users.js --dry-run`
 * 2. Migración real (escribe en la BD): `node scripts/migrate-sellers-to-users.js --migrate`
 * 
 * **Requisitos:**
 * - Instalar `firebase-admin`: `npm install firebase-admin`
 * - Configurar credenciales de servicio de Firebase. Exportar la variable de entorno:
 *   `export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/service-account-file.json"`
 */

const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

// --- Inicialización de Firebase Admin ---
try {
  admin.initializeApp();
} catch (e) {
  // Firebase Admin ya inicializado, ignorar error.
}
const db = getFirestore();
// -----------------------------------------

const isDryRun = !process.argv.includes('--migrate');

async function migrateSellers() {
  console.log(isDryRun ? '--- INICIANDO MODO SIMULACIÓN (DRY RUN) ---' : '--- INICIANDO MIGRACIÓN REAL ---');
  
  const sellersSnapshot = await db.collection('sellers').get();
  
  if (sellersSnapshot.empty) {
    console.log('No se encontraron documentos en la colección /sellers. Nada que migrar.');
    return;
  }

  console.log(`Se encontraron ${sellersSnapshot.size} vendedores para migrar.`);
  
  let successCount = 0;
  
  for (const sellerDoc of sellersSnapshot.docs) {
    const sellerId = sellerDoc.id;
    const sellerData = sellerDoc.data();
    
    console.log(`\nProcesando vendedor con ID: ${sellerId}`);

    const userRef = db.collection('users').doc(sellerId);
    const publicUserRef = db.collection('publicUsers').doc(sellerId);
    const productsRef = sellerDoc.ref.collection('products');
    const productsSnapshot = await productsRef.get();

    try {
      if (isDryRun) {
        console.log(`[DRY RUN] Se actualizaría /users/${sellerId} con el rol "seller" y sellerProfile.`);
        console.log(`[DRY RUN] Se crearía/actualizaría /publicUsers/${sellerId}.`);
        if (!productsSnapshot.empty) {
            console.log(`[DRY RUN] Se moverían ${productsSnapshot.size} productos a /users/${sellerId}/products.`);
        }
      } else {
        await db.runTransaction(async (transaction) => {
          const userDoc = await transaction.get(userRef);
          
          // 1. Actualizar el documento principal del usuario
          const currentUserData = userDoc.exists ? userDoc.data() : {};
          const currentRoles = currentUserData.roles || [];
          const newRoles = [...new Set([...currentRoles, 'seller'])];
          
          const sellerProfile = {
              storeName: sellerData.name, // Mapeo de campos
              bio: sellerData.bio,
              address: sellerData.address,
              avatar: sellerData.avatar,
              shippingPrice: sellerData.shippingPrice || 0,
              reputation: sellerData.reputation || { average: 0, count: 0 },
              manualStatus: sellerData.manualStatus || 'closed',
              temporaryCloseUntil: sellerData.temporaryCloseUntil || null,
              workingDays: sellerData.workingDays || [],
              shifts: sellerData.shifts || [],
              mp_access_token: sellerData.mp_access_token,
              mp_refresh_token: sellerData.mp_refresh_token,
              mp_user_id: sellerData.mp_user_id,
              mp_expires_in: sellerData.mp_expires_in,
              mp_connected_at: sellerData.mp_connected_at,
          };

          transaction.set(userRef, { 
              roles: newRoles,
              sellerProfile: sellerProfile,
          }, { merge: true });

          // 2. Actualizar/Crear el perfil público
          const publicProfileData = {
              id: sellerId,
              name: currentUserData.name || sellerData.name,
              roles: newRoles,
              avatar: sellerData.avatar,
              sellerProfile: {
                  storeName: sellerData.name,
                  bio: sellerData.bio,
                  avatar: sellerData.avatar,
                  reputation: sellerData.reputation || { average: 0, count: 0 },
              }
          };
          transaction.set(publicUserRef, publicProfileData, { merge: true });

          // 3. Mover la subcolección de productos
          if (!productsSnapshot.empty) {
            console.log(`  Moviendo ${productsSnapshot.size} productos...`);
            for (const productDoc of productsSnapshot.docs) {
              const newProductRef = userRef.collection('products').doc(productDoc.id);
              transaction.set(newProductRef, productDoc.data());
            }
          }
        });
        console.log(`  [ÉXITO] Migración completada para ${sellerId}.`);
      }
      successCount++;
    } catch (error) {
      console.error(`  [ERROR] Falló la migración para ${sellerId}:`, error.message);
    }
  }

  console.log(`\n--- MIGRACIÓN FINALIZADA ---`);
  console.log(`Total de vendedores procesados: ${sellersSnapshot.size}`);
  console.log(`Éxitos: ${successCount}`);
  console.log(`Fallos: ${sellersSnapshot.size - successCount}`);
  if (isDryRun) {
    console.log('\nPara ejecutar la migración real, usa el flag --migrate');
  } else {
    console.log('\n**IMPORTANTE:** Ahora debes verificar los datos en Firestore y, si todo es correcto, puedes eliminar la colección /sellers manualmente.');
  }
}

migrateSellers().catch(console.error);
