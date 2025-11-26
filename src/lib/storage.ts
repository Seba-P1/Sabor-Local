
import { createClient } from "@/lib/supabase/client";
import { nanoid } from "nanoid";

/**
 * Limpia un nombre de archivo para hacerlo seguro para URL y sistemas de archivos.
 * @param fileName El nombre del archivo original.
 * @returns El nombre de archivo sanitizado.
 */
const sanitizeFileName = (fileName: string): string => {
  const fileExt = fileName.split('.').pop() || '';
  // Si no hay extensión, no podemos sanitizar
  if (!fileExt) return nanoid(); 
  
  const baseName = fileName.substring(0, fileName.lastIndexOf('.'));
  
  const sanitizedBaseName = baseName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Elimina caracteres no alfanuméricos excepto espacios y guiones
    .trim()
    .replace(/\s+/g, '-'); // Reemplaza espacios con guiones

  return `${sanitizedBaseName || 'file'}.${fileExt}`;
};


/**
 * Sube una imagen a un bucket de Supabase Storage.
 * Genera un nombre de archivo único y seguro.
 * @param file El archivo a subir.
 * @param path La ruta de destino, que debe tener el formato 'bucketName/userId/...'.
 * @returns La URL pública de la imagen subida.
 */
export async function uploadImage(file: File, path: string): Promise<string> {
  const supabase = createClient();
  
  // Dividir la ruta para obtener el bucket y el path interno
  const pathSegments = path.split('/');
  if (pathSegments.length < 2) {
      throw new Error("La ruta proporcionada para la subida de imagen es inválida. Debe ser 'bucketName/userId/...'");
  }
  
  const bucketName = pathSegments[0];
  const internalPath = pathSegments.slice(1).join('/');

  const uniqueFileName = `${nanoid(10)}-${sanitizeFileName(file.name)}`;
  const filePath = `${internalPath}/${uniqueFileName}`;

  console.log(`[uploadImage] Preparando subida...`);
  console.log(`           -> Bucket: ${bucketName}`);
  console.log(`           -> Path Completo: ${filePath}`);

  try {
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true // Sobrescribe si el archivo ya existe
      });

    if (error) {
      console.error("[uploadImage] Error en Supabase Storage:", error);
      throw error;
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(data.path);
      
    console.log(`[uploadImage] ✅ Subida exitosa. URL pública: ${publicUrl}`);
    return publicUrl;

  } catch (error) {
    console.error("[uploadImage] Excepción al subir imagen:", error);
    throw new Error("No se pudo subir la imagen al servidor.");
  }
}


export async function deleteImage(url: string) {
  const supabase = createClient();
  
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    
    const publicIndex = pathParts.indexOf('public');
    if (publicIndex === -1 || publicIndex + 2 >= pathParts.length) {
        console.warn("[deleteImage] No se pudo determinar el path del archivo desde la URL:", url);
        return;
    }

    const bucketName = pathParts[publicIndex + 1];
    const filePath = pathParts.slice(publicIndex + 2).join('/');

    await supabase.storage.from(bucketName).remove([filePath]);
  } catch (error) {
    console.error("[deleteImage] Error eliminando imagen:", error);
  }
}
