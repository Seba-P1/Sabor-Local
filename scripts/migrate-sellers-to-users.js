
/**
 * @fileoverview Script para migrar datos de la colección /sellers a /users.
 * 
 * Uso:
 * 1. Simulación (no escribe en la BD): `node scripts/migrate-sellers-to-users.js` o `node scripts/migrate-sellers-to-users.js --dryrun`
 * 2. Migración real (escribe en la BD): `node scripts/migrate-sellers-to-users.js --apply`
 * 
 * **Requisitos:**
 * - Configurar credenciales de servicio de Firebase. Exportar la variable de entorno:
 *   `export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/service-account-file.json"`
 * 
 * Salida esperada de ejemplo (dry-run):
 * --- INICIANDO MODO SIMULACIÓN (DRY RUN) ---
 * Se encontraron 1 vendedores para migrar.
 * 
 * Procesando vendedor con ID: SELLER_ID_1
 * [DRY RUN] Se actualizaría /users/SELLER_ID_1 con el rol "seller" y sellerProfile.
 * [DRY RUN] Se crearía/actualizaría /publicUsers/SELLER_ID_1.
 * [DRY RUN] Se moverían 15 productos a /users/SELLER_ID_1/products.
 * ---
 */

const admin = require('firebase-admin');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

try {
  admin.initializeApp();
} catch (e) {
  // Ya inicializado
}
const db = getFirestore();

const isApplyMode = process.argv.includes('--apply');
const isDryRun = !isApplyMode;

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
    
    try {
      if (isDryRun) {
        const userDoc = await userRef.get();
        if (!userDoc.exists) {
            console.log(`[DRY RUN] ADVERTENCIA: No existe un documento en /users/${sellerId}. Se crearía uno nuevo.`);
        }
        console.log(`[DRY RUN] Se actualizaría /users/${sellerId} con el rol "seller" y el objeto sellerProfile.`);
        console.log(`[DRY RUN] Se crearía/actualizaría /publicUsers/${sellerId} con los datos públicos del vendedor.`);
        
        const productsSnapshot = await productsRef.get();
        if (!productsSnapshot.empty) {
            console.log(`[DRY RUN] Se moverían ${productsSnapshot.size} productos a la subcolección /users/${sellerId}/products.`);
        }
      } else {
        // --- MIGRACIÓN REAL ---
        await db.runTransaction(async (transaction) => {
          const userDoc = await transaction.get(userRef);
          const productsSnapshot = await productsRef.get();
          
          // 1. Actualizar el documento principal del usuario
          const currentUserData = userDoc.exists ? userDoc.data() : {};
          
          const sellerProfile = {
              storeName: sellerData.name || '',
              bio: sellerData.bio || '',
              address: sellerData.address || '',
              avatar: sellerData.avatar || '',
              shippingPrice: sellerData.shippingPrice || 0,
              reputation: sellerData.reputation || { average: 0, count: 0 },
              manualStatus: sellerData.manualStatus || 'closed',
              temporaryCloseUntil: sellerData.temporaryCloseUntil || null,
              workingDays: sellerData.workingDays || [],
              shifts: sellerData.shifts || [],
              mp_access_token: sellerData.mp_access_token || null,
              mp_refresh_token: sellerData.mp_refresh_token || null,
              mp_user_id: sellerData.mp_user_id || null,
              mp_expires_in: sellerData.mp_expires_in || null,
              mp_connected_at: sellerData.mp_connected_at || null,
          };

          transaction.set(userRef, { 
              roles: FieldValue.arrayUnion('seller'),
              sellerProfile: sellerProfile,
          }, { merge: true });

          // 2. Actualizar/Crear el perfil público
          const publicProfileData = {
              id: sellerId,
              name: currentUserData.name || sellerData.name || '',
              roles: FieldValue.arrayUnion('seller'),
              avatar: sellerData.avatar || currentUserData.avatar || '',
              sellerProfile: {
                  storeName: sellerData.name || '',
                  bio: sellerData.bio || '',
                  avatar: sellerData.avatar || '',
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
    console.log('\nPara ejecutar la migración real, usa el flag --apply');
  } else {
    console.log('\n**IMPORTANTE:** Ahora debes verificar los datos en Firestore y, si todo es correcto, puedes eliminar la colección /sellers manualmente.');
  }
}

migrateSellers().catch(console.error);
