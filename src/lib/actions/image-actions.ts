
"use server";

import { createClient } from "@/lib/supabase/server";
import { nanoid } from "nanoid";

interface UploadResult {
    success: boolean;
    imageUrl?: string;
    message?: string;
}

// Nota: Esta función todavía usa Firebase Storage. Se mantendrá así por ahora.
// La migración a Supabase Storage se puede hacer en un paso posterior.
// Para que funcione, las credenciales de admin de Firebase deben estar disponibles como variables de entorno.
// Por ahora, se asume que la subida puede fallar y se maneja el error.
// Vamos a adaptarla para que intente usar Supabase Storage.

export async function uploadAndProcessImage(formData: FormData): Promise<UploadResult> {
  const imageFile = formData.get("image") as File | null;
  const userId = formData.get("userId") as string;
  let uploadPath = formData.get("path") as string | `banners/${string}`;
  
  const supabase = await createClient();

  if (!imageFile) {
    return { success: false, message: "No se proporcionó ningún archivo." };
  }
  if (!userId) {
    return { success: false, message: "No se proporcionó el ID de usuario." };
  }

  if (!uploadPath) {
      uploadPath = `banners/${userId}`;
  }

  const imageId = nanoid();
  const fileExtension = imageFile.name.split('.').pop() || 'webp';
  const fileName = `${imageId}.${fileExtension}`;
  const filePath = `${uploadPath}/${fileName}`;
  
  try {
    const { data, error } = await supabase.storage
      .from('saborlocalrc') // Nombre de tu bucket en Supabase
      .upload(filePath, imageFile, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw error;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('saborlocalrc')
      .getPublicUrl(data.path);

    console.log(`[Server Action] Imagen subida exitosamente a Supabase Storage. URL: ${publicUrl}`);
    
    return { success: true, imageUrl: publicUrl };

  } catch (error: any) {
    console.error(`[Server Action] Error al subir la imagen a Supabase Storage:`, error);
    return { success: false, message: "Error del servidor al procesar la imagen." };
  }
}

    