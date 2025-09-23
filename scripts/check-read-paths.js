/**
 * @fileoverview Script de diagnóstico para probar manualmente rutas de lectura de Firestore.
 * Se conecta al emulador si está configurado.
 * 
 * Uso:
 * 1. Inicia el emulador de Firestore: `firebase emulators:start --only firestore`
 * 2. (Opcional) Configura la variable de entorno: `export FIRESTORE_EMULATOR_HOST="localhost:8085"`
 * 3. Ejecuta el script: `node scripts/check-read-paths.js`
 */

const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

// --- CONFIGURACIÓN ---
// Cambia esto por un UID de ejemplo que exista en tu emulador/base de datos
const EXAMPLE_USER_ID = 'un-uid-de-ejemplo';
const EXAMPLE_SELLER_ID = 'un-uid-de-vendedor-de-ejemplo';
const EXAMPLE_PRODUCT_ID = 'un-id-de-producto-de-ejemplo';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'test',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'test.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'test',
};
// --- FIN CONFIGURACIÓN ---


const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

if (process.env.FIRESTORE_EMULATOR_HOST) {
    const { connectFirestoreEmulator } = require('firebase/firestore');
    console.log(`[INFO] Conectando al emulador de Firestore en: ${process.env.FIRESTORE_EMULATOR_HOST}`);
    const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
    connectFirestoreEmulator(db, host, parseInt(port, 10));
}

async function testRead(path, description) {
    console.log(`\n--- Probando lectura: ${description} ---`);
    console.log(`Ruta: ${path}`);
    try {
        const docRef = doc(db, path);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            console.log('[ÉXITO] ✅  Documento leído exitosamente.');
            console.log('Datos:', JSON.stringify(docSnap.data(), null, 2));
        } else {
            console.log('[ADVERTENCIA] ⚠️  La lectura fue exitosa, pero el documento no existe en esa ruta.');
        }
    } catch (error) {
        if (error.code === 'permission-denied') {
            console.error('[FALLO] ❌ ¡Error de PERMISSION-DENIED!');
        } else {
            console.error(`[FALLO] ❌ Error inesperado: ${error.message} (código: ${error.code})`);
        }
    }
}

async function runTests() {
    console.log('Iniciando scripts de diagnóstico de rutas de lectura...');
    
    // Antes de la migración, esta debería funcionar
    await testRead(`/sellers/${EXAMPLE_SELLER_ID}/products/${EXAMPLE_PRODUCT_ID}`, "Producto bajo /sellers (pre-migración)");
    
    // Después de la migración, esta debería funcionar
    await testRead(`/users/${EXAMPLE_SELLER_ID}/products/${EXAMPLE_PRODUCT_ID}`, "Producto bajo /users (post-migración)");

    // Debería fallar por permisos
    await testRead(`/users/${EXAMPLE_USER_ID}`, "Documento privado en /users");
    
    // Debería funcionar si el documento existe
    await testRead(`/publicUsers/${EXAMPLE_USER_ID}`, "Documento público en /publicUsers");

    console.log('\n--- Pruebas finalizadas ---');
    console.log('Si obtuviste "PERMISSION-DENIED" en /users, tus reglas están funcionando como se espera.');
    console.log('Si obtuviste éxito en las otras rutas, las reglas de lectura pública están correctas.');
}

runTests();
