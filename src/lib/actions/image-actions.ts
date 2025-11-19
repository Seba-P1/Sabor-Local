
"use server";

import { createClient } from "@/lib/supabase/server";
import { nanoid } from "nanoid";

interface UploadResult {
    success: boolean;
    imageUrl?: string;
    message?: string;
}

/**
 * Determina el bucket de Supabase correcto basado en la ruta proporcionada.
 * @param path La ruta contextual de la imagen.
 * @returns El nombre del bucket ('products', 'avatars', 'banners').
 */
const determineBucket = (path: string): 'products' | 'avatars' | 'banners' => {
  if (path.includes('products/') || path.includes('product')) return 'products';
  if (path.includes('banners/') || path.includes('banner')) return 'banners';
  return 'avatars'; // Por defecto (avatares de perfil)
};


export async function uploadAndProcessImage(formData: FormData): Promise<UploadResult> {
  const imageFile = formData.get("image") as File | null;
  const userId = formData.get("userId") as string;
  let path = formData.get("path") as string | null;
  
  const supabase = await createClient();

  // Validaciones
  if (!imageFile) {
    return { success: false, message: "No se proporcionó ningún archivo." };
  }
  if (!userId) {
    return { success: false, message: "No se proporcionó el ID de usuario." };
  }

  // Determinar bucket según el tipo de imagen
  const bucket = determineBucket(path || 'avatars');
  
  // Generar nombre único
  const imageId = nanoid();
  const fileExtension = imageFile.name.split('.').pop() || 'webp';
  const fileName = `${imageId}.${fileExtension}`;
  const filePath = `${userId}/${fileName}`;
  
  try {
    // Subir a Supabase Storage
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, imageFile, {
        cacheControl: '3600',
        upsert: true, // Permitir sobreescribir
      });

    if (error) {
      console.error(`[Server Action] Error de Supabase:`, error);
      throw error;
    }

    // Obtener URL pública
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    console.log(`[Server Action] ✅ Imagen subida a ${bucket}: ${publicUrl}`);
    
    return { success: true, imageUrl: publicUrl };

  } catch (error: any) {
    console.error(`[Server Action] ❌ Error al subir imagen:`, error);
    return { 
      success: false, 
      message: error.message || "Error del servidor al procesar la imagen." 
    };
  }
}
