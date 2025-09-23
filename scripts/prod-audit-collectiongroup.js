
/**
 * @fileoverview Script de diagnóstico para auditar la consulta collectionGroup('products')
 * en un entorno de producción o local. Se conecta usando credenciales de administrador.
 * 
 * Uso:
 * 1. Asegúrate de tener credenciales de administrador configuradas en tu entorno:
 *    export GOOGLE_APPLICATION_CREDENTIALS="/ruta/a/tu/clave-de-servicio.json"
 * 2. Ejecuta el script: `node scripts/prod-audit-collectiongroup.js`
 * 
 * Salida esperada de ejemplo:
 * --- Iniciando auditoría de collectionGroup('products')...
 * ✅ ¡Éxito! La consulta collectionGroup('products') funciona. Se encontraron 50 productos.
 * --- Muestra de 5 productos ---
 *  - Path: /sellers/SELLER_ID_1/products/PRODUCT_ID_A, Created: 2024-07-29T10:00:00.000Z, SellerID: SELLER_ID_1
 *  - Path: /users/USER_ID_2/products/PRODUCT_ID_B, Created: 2024-07-29T09:55:00.000Z, SellerID: USER_ID_2
 * --------------------------------
 */
const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

try {
  admin.initializeApp();
} catch (e) {
  // Ya inicializado
}
const db = getFirestore();

async function auditCollectionGroup() {
  console.log("--- Iniciando auditoría de collectionGroup('products')...");
  try {
    const productsQuery = db.collectionGroup('products')
      .where('isActive', '==', true)
      .orderBy('createdAt', 'desc')
      .limit(50);
      
    const snapshot = await productsQuery.get();

    if (snapshot.empty) {
      console.log('⚠️ La consulta se ejecutó, pero no se encontraron productos activos.');
      return;
    }

    console.log(`✅ ¡Éxito! La consulta collectionGroup('products') funciona. Se encontraron ${snapshot.size} productos.`);
    console.log(`--- Muestra de ${Math.min(5, snapshot.size)} productos ---`);
    snapshot.docs.slice(0, 5).forEach(doc => {
      const data = doc.data();
      const sellerId = doc.ref.parent.parent ? doc.ref.parent.parent.id : 'N/A';
      const createdAt = data.createdAt ? new Date(data.createdAt._seconds * 1000).toISOString() : 'N/A';
      console.log(` - Path: ${doc.ref.path}, Created: ${createdAt}, SellerID: ${sellerId}`);
    });
    console.log("--------------------------------");

  } catch (error) {
    if (error.code === 7 /* PERMISSION_DENIED */) {
      console.error('❌ ¡FALLO! Error de PERMISSION_DENIED.');
      console.error('   Causa probable: Tus reglas de Firestore no permiten una lectura global en el collectionGroup "products".');
      console.error('   Regla sugerida para diagnóstico (NO USAR EN PRODUCCIÓN sin revisar):');
      console.error('   match /{path=**}/products/{productId} { allow read: if true; }');
    } else if (error.code === 9 /* FAILED_PRECONDITION */) {
        console.error('❌ ¡FALLO! Error de FAILED_PRECONDITION.');
        console.error('   Causa probable: Falta un índice compuesto en Firestore para esta consulta.');
        console.error('   Índice requerido: Colección `products` (collectionGroup), Campos: `isActive` (asc), `createdAt` (desc).');
        console.error('   Por favor, revisa el link en el mensaje de error para crearlo o verifica que el índice existente esté activo.');
    } else {
      console.error(`❌ ¡FALLO! Error inesperado: ${error.message} (Código: ${error.code})`);
    }
    console.error("\n--- Detalles del Error ---");
    console.error(JSON.stringify(error, null, 2));
  }
}

auditCollectionGroup();
