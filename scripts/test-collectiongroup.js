/**
 * @fileoverview Script de diagnóstico para probar la consulta collectionGroup('products').
 * Se conecta al emulador si está configurado.
 * 
 * Uso:
 * 1. Inicia el emulador de Firestore: `firebase emulators:start --only firestore`
 * 2. (Opcional) Configura la variable de entorno: `export FIRESTORE_EMULATOR_HOST="localhost:8085"`
 * 3. Ejecuta el script: `node scripts/test-collectiongroup.js`
 */

const { initializeApp } = require('firebase/app');
const { getFirestore, collectionGroup, query, where, orderBy, limit, getDocs } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'test',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'test.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'test',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

if (process.env.FIRESTORE_EMULATOR_HOST) {
    const { connectFirestoreEmulator } = require('firebase/firestore');
    console.log(`[INFO] Conectando al emulador de Firestore en: ${process.env.FIRESTORE_EMULATOR_HOST}`);
    const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
    connectFirestoreEmulator(db, host, parseInt(port, 10));
}

async function testCollectionGroup() {
    console.log('\n--- Probando consulta collectionGroup("products") ---');
    console.log('Query: collectionGroup("products").where("isActive", "==", true).orderBy("createdAt", "desc").limit(5)');
    
    try {
        const productsQuery = query(
          collectionGroup(db, "products"),
          where("isActive", "==", true),
          orderBy("createdAt", "desc"),
          limit(5)
        );
        const snapshot = await getDocs(productsQuery);

        if (snapshot.empty) {
            console.log('[ADVERTENCIA] ⚠️  La consulta fue exitosa, pero no se encontraron productos que cumplan la condición.');
            console.log('Asegúrate de tener productos con `isActive: true` y un índice compuesto correcto en tu emulador.');
        } else {
            console.log(`[ÉXITO] ✅  Consulta collectionGroup exitosa. Se encontraron ${snapshot.size} productos.`);
            snapshot.forEach(doc => {
                console.log(`  - Producto ID: ${doc.id}, Ruta: ${doc.ref.path}`);
            });
        }
    } catch (error) {
        if (error.code === 'permission-denied') {
            console.error('[FALLO] ❌ ¡Error de PERMISSION-DENIED!');
            console.error('Revisa tus reglas de seguridad. La regla para `match /{path=**}/products/{productId}` debe permitir la lectura (`allow read`).');
        } else if (error.code === 'failed-precondition') {
             console.error('[FALLO] ❌ ¡Error de FAILED-PRECONDITION!');
             console.error('Este error usualmente significa que falta un índice compuesto en Firestore. Revisa tu archivo `firestore.indexes.json` y asegúrate de que el índice se haya creado correctamente en el emulador/producción.');
             console.error('Índice requerido: Colección `products` (group), Campos: `isActive` (asc), `createdAt` (desc).');
        } else {
            console.error(`[FALLO] ❌ Error inesperado: ${error.message} (código: ${error.code})`);
        }
    }
}

testCollectionGroup();
