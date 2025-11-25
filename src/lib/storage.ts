import { createClient } from "@/lib/supabase/client";

/**
 * Sube una imagen a Supabase Storage.
 * Asegura que la estructura de carpetas sea: bucket/USER_ID/filename
 * para cumplir con las políticas RLS.
 */
export async function uploadImage(file: File, path: string): Promise<string> {
  const supabase = createClient();
  
  // Determinamos el bucket basado en el prefijo del path (ej: 'products/uid' -> bucket 'products')
  // El código del dashboard envía paths como: "products/USER_ID" o "banners/USER_ID"
  const parts = path.split('/');
  const bucketName = parts[0]; 
  
  // El resto del path es la carpeta y el nombre del archivo
  // Generamos un nombre único para evitar cacheo o colisiones
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
  
  // Reconstruimos el path relativo dentro del bucket: USER_ID/fileName
  // parts[1] debería ser el userID
  const filePath = `${parts[1]}/${fileName}`;

  try {
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      console.error("Error subiendo imagen a Supabase:", error);
      throw error;
    }

    // Obtener la URL pública para guardarla en la BD
    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    return publicUrl;
  } catch (error) {
    console.error("Excepción en uploadImage:", error);
    throw error;
  }
}

export async function deleteImage(url: string) {
  const supabase = createClient();
  
  try {
    // Intentar extraer el path de la URL pública
    // Url típica: https://PROJECT.supabase.co/storage/v1/object/public/BUCKET/FOLDER/FILE
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    
    // Encontrar dónde empieza 'public' para saber el bucket y el resto
    const publicIndex = pathParts.indexOf('public');
    if (publicIndex === -1 || publicIndex + 2 >= pathParts.length) return;

    const bucketName = pathParts[publicIndex + 1];
    const filePath = pathParts.slice(publicIndex + 2).join('/');

    await supabase.storage.from(bucketName).remove([filePath]);
  } catch (error) {
    console.error("Error eliminando imagen:", error);
    // No lanzamos error para no romper el flujo si la imagen ya no existía
  }
}