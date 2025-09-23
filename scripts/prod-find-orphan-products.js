
/**
 * @fileoverview Script para encontrar productos "huérfanos", es decir, aquellos que
 * no residen en una ruta esperada como /sellers/{uid}/products/{pid} o
 * /users/{uid}/products/{pid}.
 * 
 * Uso:
 * 1. Configura tus credenciales de admin:
 *    export GOOGLE_APPLICATION_CREDENTIALS="/ruta/a/tu/clave.json"
 * 2. Ejecuta: `node scripts/prod-find-orphan-products.js`
 *
 * Salida esperada de ejemplo:
 * --- Buscando productos huérfanos...
 * Se analizaron 150 productos.
 * ✅ No se encontraron productos huérfanos.
 * ---
 * o si encuentra algo:
 * ---
 * ⚠️ ¡Se encontraron 2 productos huérfanos!
 *  - /some_other_collection/PRODUCT_ID_1
 *  - /sellers/PRODUCT_ID_2  (no está en una subcolección)
 * ---
 */

const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

try {
  admin.initializeApp();
} catch (e) {
  // Ya inicializado
}
const db = getFirestore();

// Expresión regular para validar las rutas de los productos.
// Acepta /sellers/{id}/products/{id} o /users/{id}/products/{id}
const validProductPathRegex = /^(sellers|users)\/[^/]+\/products\/[^/]+$/;

async function findOrphanProducts() {
  console.log('--- Buscando productos huérfanos...');
  let productsAnalyzed = 0;
  const orphanPaths = [];

  try {
    const productsSnapshot = await db.collectionGroup('products').get();
    productsAnalyzed = productsSnapshot.size;

    if (productsSnapshot.empty) {
      console.log('No se encontraron productos en la base de datos.');
      return;
    }

    for (const productDoc of productsSnapshot.docs) {
      const path = productDoc.ref.path;
      if (!validProductPathRegex.test(path)) {
        orphanPaths.push(path);
      }
    }

    console.log(`Se analizaron ${productsAnalyzed} productos.`);

    if (orphanPaths.length > 0) {
      console.log(`\n⚠️ ¡Se encontraron ${orphanPaths.length} productos huérfanos!`);
      orphanPaths.forEach(path => {
        console.log(` - ${path}`);
      });
      console.log("\nEstos productos no están en una estructura esperada y podrían no ser visibles en la app.");
    } else {
      console.log('\n✅ No se encontraron productos huérfanos.');
    }

  } catch (error) {
    console.error(`❌ ¡FALLO! Error al buscar productos huérfanos: ${error.message}`);
    console.error(error);
  } finally {
    console.log('--- Búsqueda finalizada ---');
  }
}

findOrphanProducts();
