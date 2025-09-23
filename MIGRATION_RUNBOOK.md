
# Runbook de Migración y Diagnóstico de Firestore

Esta guía te llevará paso a paso a través del proceso de diagnóstico y migración de datos para unificar la información de tus vendedores en la colección `/users`. Sigue cada paso con cuidado. **No procedas a la migración real sin un backup y sin haber revisado los resultados del `dry-run`**.

### Paso 1: Backup Completo de Firestore (Crítico)

**Objetivo:** Crear una copia de seguridad completa de tu base de datos de producción antes de realizar cualquier cambio.

1.  Ve a la **Consola de Google Cloud** (no la de Firebase).
2.  Asegúrate de estar en el proyecto correcto.
3.  En el menú de navegación, busca **"Firestore"**.
4.  En el panel de Firestore, haz clic en **"Importar/Exportar"** en el menú de la izquierda.
5.  Haz clic en el botón **"Exportar"**.
6.  Selecciona **"Exportar toda la base de datos"**.
7.  En "Destino de Cloud Storage", haz clic en **"Explorar"** y elige un bucket de Cloud Storage para guardar el backup. Si no tienes uno, crea uno nuevo (ej: `[tu-project-id]-firestore-backup`).
8.  Haz clic en **"Exportar"**. El proceso puede tardar unos minutos. Una vez completado, tendrás una copia de seguridad segura de tus datos.

**¡No continúes hasta que la exportación haya finalizado con éxito!**

### Paso 2: Crear y Configurar la Service Account

**Objetivo:** Obtener una clave (archivo JSON) que le dé a tus scripts permiso para leer (y luego escribir) en tu base de datos.

1.  Ve a la **Consola de Google Cloud** → **IAM y Administración** → **Cuentas de servicio**.
2.  Haz clic en **"+ CREAR CUENTA DE SERVICIO"** en la parte superior.
3.  **Nombre de la cuenta:** `firestore-migration-runner`.
4.  **ID de cuenta de servicio:** Se generará automáticamente.
5.  Haz clic en **"CREAR Y CONTINUAR"**.
6.  **Rol:** En el filtro, busca y selecciona **`Propietario de Cloud Datastore`**. Este rol otorga los permisos necesarios para leer y escribir. Es un rol con privilegios; lo eliminaremos después de la migración.
7.  Haz clic en **"CONTINUAR"** y luego en **"LISTO"**.
8.  Busca la cuenta que acabas de crear en la lista. Haz clic en los tres puntos bajo **"Acciones"** y selecciona **"Administrar claves"**.
9.  Haz clic en **"AGREGAR CLAVE"** → **"Crear clave nueva"**.
10. Selecciona **"JSON"** y haz clic en **"CREAR"**. Se descargará un archivo `.json`.
11. **Guarda este archivo en un lugar seguro** en tu máquina local. Por ejemplo: `~/keys/saborlocalrc-migration-key.json`. **No compartas este archivo ni lo subas a un repositorio de código.**

### Paso 3: Ejecutar los Scripts de Diagnóstico (Modo `dry-run`)

**Objetivo:** Recopilar toda la información necesaria sobre el estado de tu base de datos sin modificar nada.

1.  Abre una terminal en tu máquina.
2.  Navega a la raíz de tu proyecto.
3.  Ejecuta el siguiente comando, **reemplazando la ruta de ejemplo** por la ruta real de tu archivo JSON descargado. Este comando establece la variable de entorno para que los scripts sepan cómo autenticarse.

    ```bash
    export GOOGLE_APPLICATION_CREDENTIALS="/ruta/a/tu/saborlocalrc-migration-key.json"
    ```

4.  Ahora, ejecuta el script `run-all-dryrun.sh` que te he proporcionado. Este script ejecutará todos los diagnósticos y guardará los resultados en archivos `out-*.txt`.

    ```bash
    bash ./scripts/run-all-dryrun.sh
    ```

### Paso 4: Revisar los Resultados

**Objetivo:** Analizar los archivos generados para entender el estado de tus datos.

1.  Al finalizar el script, verás un mensaje: `DONE: outputs saved in out-*.txt`.
2.  Abre y revisa los 4 archivos generados:
    *   **`out-collectiongroup.txt`:** ¿Ves una lista de productos o un error de `permission-denied`? Si ves productos, el índice funciona. Si ves un error, algo está mal en las reglas a nivel de `collectionGroup`.
    *   **`out-sellers.txt`:** Busca líneas que digan `has_user: false` o `has_publicUser: false`. Esto indica vendedores que no tienen una contraparte en `/users` o `/publicUsers`.
    *   **`out-orphans.txt`:** Si este archivo contiene alguna ruta, significa que tienes productos "huérfanos" que no están en una estructura esperada.
    *   **`out-migration-dryrun.txt`:** Este es el más importante. Revisa si el script lista las acciones que esperas (ej: "Se actualizaría /users/{uid}...", "Se moverían X productos..."). Si hay errores, aparecerán aquí.

### Paso 5: Proceder con la Migración Real (con Confirmación)

**¡ADVERTENCIA!** Solo ejecuta este paso si el **backup se completó** y los resultados del **`dry-run` son correctos**.

1.  Asegúrate de que la variable de entorno `GOOGLE_APPLICATION_CREDENTIALS` todavía está activa en tu terminal.
2.  Ejecuta el script de migración con el flag `--apply`. Esto aplicará los cambios a tu base de datos.

    ```bash
    node scripts/migrate-sellers-to-users.js --apply
    ```

3.  El script te mostrará en tiempo real las acciones que está realizando. Espera a que finalice.

### Paso 6: Verificación Post-Migración

1.  **Vuelve a ejecutar los scripts de auditoría** para confirmar que ya no hay inconsistencias.
    ```bash
    bash ./scripts/run-all-dryrun.sh
    ```
2.  **Resultados esperados:**
    *   `out-sellers.txt` debería mostrar que la colección `/sellers` está vacía.
    *   `out-migration-dryrun.txt` debería indicar que no hay nada que migrar.
3.  **Verifica en la consola de Firebase:**
    *   Abre documentos en `/users` y confirma que ahora tienen el objeto `sellerProfile` y sus productos en la subcolección.
    *   Confirma que la colección `/sellers` ya no es necesaria.

### Paso 7: Rollback (Plan de Emergencia)

Si algo sale catastróficamente mal, puedes restaurar la base de datos desde el backup que creaste en el Paso 1 usando la funcionalidad de **"Importar"** en la consola de Google Cloud Firestore.
