
"use server";

import { adminApp } from "@/lib/auth/admin";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "firebase-admin/storage";
import { nanoid } from "nanoid";

const storage = getStorage(adminApp);
const bucket = storage.bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);

interface UploadResult {
    success: boolean;
    imageUrl?: string;
    message?: string;
}

export async function uploadAndProcessImage(formData: FormData): Promise<UploadResult> {
  const imageFile = formData.get("image") as File | null;
  const userId = formData.get("userId") as string;
  const oldImageUrl = formData.get("oldImageUrl") as string | null;
  let uploadPath = formData.get("path") as string | `banners/${string}`;
  
  if (!imageFile) {
    return { success: false, message: "No se proporcionó ningún archivo." };
  }
  if (!userId) {
    return { success: false, message: "No se proporcionó el ID de usuario." };
  }

  // Si no se especifica una ruta, usar la de banners por defecto.
  if (!uploadPath) {
      uploadPath = `banners/${userId}`;
  }

  // Si había una imagen antigua, eliminarla PRIMERO.
  if (oldImageUrl) {
    try {
      const oldImageRef = ref(storage, oldImageUrl);
      await deleteObject(oldImageRef);
      console.log(`[Server Action] Imagen antigua eliminada: ${oldImageUrl}`);
    } catch (error: any) {
      if (error.code !== 404) { // No es un error si el archivo no existía.
        console.error("[Server Action] Error al eliminar la imagen antigua:", error);
      }
    }
  }

  const imageId = nanoid();
  const fileExtension = imageFile.name.split('.').pop() || 'webp';
  const fileName = `${imageId}.${fileExtension}`;
  const filePath = `${uploadPath}/${fileName}`;
  
  try {
    const buffer = Buffer.from(await imageFile.arrayBuffer());
    
    // Subir el buffer al bucket de Firebase Storage
    const file = bucket.file(filePath);
    await file.save(buffer, {
      metadata: {
        contentType: imageFile.type,
      },
    });

    // Obtener la URL pública de la imagen subida
    const downloadURL = await getDownloadURL(file);
    
    console.log(`[Server Action] Imagen subida exitosamente a ${filePath}. URL: ${downloadURL}`);
    
    return { success: true, imageUrl: downloadURL };

  } catch (error: any) {
    console.error(`[Server Action] Error al subir la imagen a Firebase Storage:`, error);
    return { success: false, message: "Error del servidor al procesar la imagen." };
  }
}
