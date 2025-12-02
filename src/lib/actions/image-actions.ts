"use server";

import { createServerClient } from '@supabase/ssr'
import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { compressImage } from '../image-compression';

interface UploadResult {
    success: boolean;
    imageUrl?: string;
    message?: string;
}

const determineBucket = (path: string): 'products' | 'avatars' | 'banners' => {
  if (path?.includes('products')) return 'products';
  if (path?.includes('banners')) return 'banners';
  return 'avatars';
};

export async function uploadAndProcessImage(formData: FormData): Promise<UploadResult> {
  const imageFile = formData.get("image") as File | null;
  const pathHint = formData.get("path") as string | null;

  const cookieStore = cookies();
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
            );
          } catch {
            // Ignored for Server Actions
          }
        }
      },
    }
  );

  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("[Server Action] ❌ No autenticado:", authError?.message);
    return { success: false, message: "Sesión expirada o inválida. Recarga la página." };
  }
  
  if (!imageFile) {
    return { success: false, message: "No se recibió ningún archivo." };
  }
  
  const bucket = determineBucket(pathHint || 'avatars');
  const imageId = nanoid();
  const fileExtension = imageFile.name.split('.').pop() || 'webp';
  
  // Secure path using server-side user ID
  const filePath = `${user.id}/${imageId}.${fileExtension}`;
  
  try {
    const compressedFile = await compressImage(imageFile);

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, compressedFile, {
        cacheControl: '3600',
        upsert: true,
        contentType: compressedFile.type,
      });

    if (error) {
      console.error(`[Server Action] ❌ Error Storage:`, error);
      throw new Error(`Error al guardar en storage: ${error.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    console.log(`[Server Action] ✅ Éxito: ${publicUrl}`);
    return { success: true, imageUrl: publicUrl };

  } catch (error: any) {
    console.error(`[Server Action] ❌ Excepción:`, error);
    return { 
      success: false, 
      message: error.message || "Error interno del servidor." 
    };
  }
}
