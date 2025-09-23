# Guía de Migración: Unificación de Vendedores en la Colección `users`

Este documento detalla los pasos para migrar los datos de la colección obsoleta `/sellers` al nuevo esquema de datos unificado, donde la información del vendedor se almacena en un campo `sellerProfile` dentro del documento principal del usuario en `/users/{uid}`.

**ADVERTENCIA:** Realiza siempre un backup de tu base de datos de producción antes de ejecutar cualquier script de migración.

## Pasos de la Migración

### 1. Backup de Datos (Obligatorio)

Desde la consola de Google Cloud o usando la gcloud CLI, exporta tus colecciones de Firestore a un bucket de Cloud Storage.

```bash
gcloud firestore export gs://[YOUR_PROJECT_ID]-backups
```

### 2. Ejecutar el Script en Modo de Simulación (`--dry-run`)

El script `migrate-sellers-to-users.js` se ejecuta en modo de simulación por defecto. No escribirá ningún dato en la base de datos, solo mostrará en la consola las acciones que realizaría.

**Requisito:** Asegúrate de tener credenciales de administrador configuradas en tu entorno local (variable de entorno `GOOGLE_APPLICATION_CREDENTIALS`).

```bash
node scripts/migrate-sellers-to-users.js
```

**Output esperado:** Verás logs en la consola detallando qué documentos de `/users` se actualizarían y qué subcolecciones de productos se moverían. Verifica que los logs sean correctos antes de continuar.

### 3. Ejecutar la Migración Real

Para ejecutar el script y escribir los cambios en la base de datos, usa el flag `--migrate`.

```bash
node scripts/migrate-sellers-to-users.js --migrate
```

El script realizará las siguientes acciones:
1.  Para cada vendedor en `/sellers`, leerá sus datos.
2.  Actualizará el documento correspondiente en `/users/{uid}`, añadiendo el campo `sellerProfile` y el rol "seller".
3.  Creará/actualizará un documento en `/publicUsers/{uid}` con los datos públicos del vendedor.
4.  Moverá todos los productos de `/sellers/{uid}/products` a `/users/{uid}/products`.

### 4. Verificación Post-Migración

Una vez que el script finalice, verifica manualmente en la consola de Firebase:
- Que los documentos en `/users` ahora contienen el objeto `sellerProfile`.
- Que la subcolección `/users/{uid}/products` existe y contiene los productos.
- Que los documentos en `/publicUsers` tienen la información pública del vendedor.
- Que la aplicación funciona correctamente, leyendo los perfiles de vendedor y productos desde las nuevas ubicaciones.

### 5. (Opcional) Eliminar la Colección `/sellers`

**Solo después de haber verificado exhaustivamente que la migración fue exitosa y que la aplicación funciona correctamente**, puedes proceder a eliminar la colección `/sellers`. Esta acción es irreversible.

Puedes hacerlo desde la consola de Firebase o usando la Firebase CLI:

```bash
firebase firestore:delete sellers --recursive --yes
```
