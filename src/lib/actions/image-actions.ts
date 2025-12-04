"use server";

import { createServerClient } from '@supabase/ssr';
import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { compressImage } from '../image-compression';

interface UploadResult {
  success: boolean;
  imageUrl?: string;
  message?: string;
  errorDetail?: string;
}

const determineBucket = (path: string): 'products' | 'avatars' | 'banners' => {
  if (path?.includes('products')) return 'products';
  if (path?.includes('banners')) return 'banners';
  return 'avatars';
};

export async function uploadAndProcessImage(formData: FormData): Promise<UploadResult> {
  const imageFile = formData.get("image") as File | null;
  const pathHint = formData.get("path") as string | null;

  if (!imageFile) {
    return { success: false, message: "No se recibió ningún archivo de imagen." };
  }

  const cookieStore = cookies();
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: any) {
          try {
            cookieStore.set({ name, value, ...options })
          } catch (error) {
            // The `set` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
        remove(name: string, options: any) {
          try {
            cookieStore.set({ name, value: '', ...options })
          } catch (error) {
            // The `delete` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  );

  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("[Server Action] ❌ Fallo de Autenticación:", authError?.message);
    return { 
      success: false, 
      message: "Sesión expirada o inválida. Por favor, recarga la página." 
    };
  }

  const bucket = determineBucket(pathHint || 'avatars');
  const imageId = nanoid();
  const fileExtension = imageFile.name.split('.').pop()?.toLowerCase() || 'webp';
  
  const filePath = `${user.id}/${imageId}.${fileExtension}`;

  try {
    const compressedFile = await compressImage(imageFile);

    const { data, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, compressedFile, {
        cacheControl: '3600',
        upsert: true,
        contentType: compressedFile.type,
      });

    if (uploadError) {
      console.error(`[Server Action] ❌ Error Storage Upload:`, uploadError);
      return { 
        success: false, 
        message: "Error de permisos o almacenamiento al guardar la imagen.", 
        errorDetail: uploadError.message 
      };
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    console.log(`[Server Action] ✅ Imagen subida: ${publicUrl}`);
    return { success: true, imageUrl: publicUrl };

  } catch (error: any) {
    console.error(`[Server Action] ❌ Excepción:`, error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al procesar la imagen.",
      errorDetail: error.message
    };
  }
}
