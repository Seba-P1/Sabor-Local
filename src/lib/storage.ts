

import { createClient } from "@/lib/supabase/client";
import { nanoid } from "nanoid";

/**
 * Limpia un nombre de archivo para hacerlo seguro para URL y sistemas de archivos.
 * @param fileName El nombre del archivo original.
 * @returns El nombre de archivo sanitizado.
 */
const sanitizeFileName = (fileName: string): string => {
  const fileExt = fileName.split('.').pop() || '';
  if (!fileExt) return nanoid(); 
  
  const baseName = fileName.substring(0, fileName.lastIndexOf('.'));
  
  const sanitizedBaseName = baseName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  return `${sanitizedBaseName || 'file'}.${fileExt}`;
};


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
