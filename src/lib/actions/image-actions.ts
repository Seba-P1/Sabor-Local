"use server";

import { createServerClient } from '@supabase/ssr';
import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { compressImage } from '../image-compression'; // Asegúrate de que esta importación sea correcta en tu proyecto

// Definición de tipos para respuesta estructurada
interface UploadResult {
  success: boolean;
  imageUrl?: string;
  message?: string;
  errorDetail?: string; // Para debugging interno
}

const determineBucket = (path: string): 'products' | 'avatars' | 'banners' => {
  if (path?.includes('products')) return 'products';
  if (path?.includes('banners')) return 'banners';
  return 'avatars';
};

export async function uploadAndProcessImage(formData: FormData): Promise<UploadResult> {
  const imageFile = formData.get("image") as File | null;
  const pathHint = formData.get("path") as string | null;

  // 1. Validación temprana (Fail Fast)
  if (!imageFile) {
    return { success: false, message: "No se recibió ningún archivo de imagen." };
  }

  // ✅ CORRECCIÓN CRÍTICA PARA NEXT.JS 15: await cookies()
  const cookieStore = await cookies();
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
           try {
             cookiesToSet.forEach(({ name, value, options }) => 
               cookieStore.set(name, value, options)
             )
           } catch {
             // Ignoramos errores de seteo en Server Action (manejado por Middleware)
           }
        },
      },
    }
  );

  // 2. Autenticación y Seguridad
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("[Server Action] ❌ Fallo de Autenticación:", authError?.message);
    return { 
      success: false, 
      message: "Sesión expirada o inválida. Por favor, recarga la página." 
    };
  }

  // 3. Preparación del archivo alineada con RLS
  // RLS Policy: (storage.foldername(name))[1] = auth.uid()
  // Por eso el path DEBE empezar con user.id
  const bucket = determineBucket(pathHint || 'avatars');
  const imageId = nanoid();
  const fileExtension = imageFile.name.split('.').pop()?.toLowerCase() || 'webp';
  
  // Secure path structure: {userId}/{imageId}.{ext}
  const filePath = `${user.id}/${imageId}.${fileExtension}`;

  try {
    // 4. Procesamiento y Subida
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

    // 5. Generación de URL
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