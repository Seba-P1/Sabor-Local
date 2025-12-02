
"use server";

import { createServerClient as createSupabaseServerClient } from '@supabase/ssr'
import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { compressImage } from '../image-compression';

interface UploadResult {
    success: boolean;
    imageUrl?: string;
    message?: string;
}

const determineBucket = (path: string): 'products' | 'avatars' | 'banners' => {
  if (path.includes('products')) return 'products';
  if (path.includes('banners')) return 'banners';
  return 'avatars';
};

export async function uploadAndProcessImage(formData: FormData): Promise<UploadResult> {
  const imageFile = formData.get("image") as File | null;
  const userId = formData.get("userId") as string;
  const path = formData.get("path") as string | null;

  const cookieStore = cookies();
  const supabase = createSupabaseServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        set: (name, value, options) => cookieStore.set(name, value, options),
        remove: (name, options) => cookieStore.delete(name, options),
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: "No autenticado: inicia sesión antes de subir imágenes." };
  }
  
  if (!imageFile) {
    return { success: false, message: "No se proporcionó ningún archivo." };
  }
  if (!userId || user.id !== userId) {
    return { success: false, message: "Permiso denegado." };
  }
  
  const bucket = determineBucket(path || 'avatars');
  
  const imageId = nanoid();
  const fileExtension = imageFile.name.split('.').pop() || 'webp';
  const fileName = `${imageId}.${fileExtension}`;
  const filePath = `${userId}/${fileName}`;
  
  try {
    const compressedFile = await compressImage(imageFile);

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, compressedFile, {
        cacheControl: '3600',
        upsert: true,
      });

    if (error) {
      console.error(`[Server Action] Error de Supabase:`, error);
      throw error;
    }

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
