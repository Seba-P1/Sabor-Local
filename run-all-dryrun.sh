
#!/bin/bash

# Este script ejecuta todos los diagnósticos en modo de solo lectura.
# Guarda los resultados en archivos de texto para su posterior análisis.

# --- CONFIGURACIÓN ---
# Reemplaza esta ruta por la ubicación real de tu clave de Service Account.
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/service-account-key.json"
# ---------------------

echo "ADVERTENCIA: Asegúrate de haber editado este script para establecer la ruta correcta a tu clave de Service Account."
echo "Ejecutando scripts de auditoría en modo dry-run..."
echo "Los resultados se guardarán en archivos out-*.txt"

# 1. Auditar la consulta collectionGroup('products')
node scripts/prod-audit-collectiongroup.js > out-collectiongroup.txt 2>&1
echo "✓ Auditoría de collectionGroup completada."

# 2. Auditar la colección /sellers y sus relaciones
node scripts/prod-audit-sellers.js > out-sellers.txt 2>&1
echo "✓ Auditoría de /sellers completada."

# 3. Buscar productos huérfanos
node scripts/prod-find-orphan-products.js > out-orphans.txt 2>&1
echo "✓ Búsqueda de productos huérfanos completada."

# 4. Ejecutar la simulación de migración (dry-run)
node scripts/migrate-sellers-to-users.js --dryrun > out-migration-dryrun.txt 2>&1
echo "✓ Simulación de migración (dry-run) completada."

echo ""
echo "DONE: outputs saved in out-*.txt"
echo "Por favor, copia el contenido de los archivos generados y pégalo en el chat para su análisis."
