
"use server";

import { adminApp } from "@/lib/auth/admin";
import { getStorage, getDownloadURL } from "firebase-admin/storage";
import { nanoid } from "nanoid";

interface UploadResult {
    success: boolean;
    imageUrl?: string;
    message?: string;
}

export async function uploadAndProcessImage(formData: FormData): Promise<UploadResult> {
  const imageFile = formData.get("image") as File | null;
  const userId = formData.get("userId") as string;
  let uploadPath = formData.get("path") as string | `banners/${string}`;

  // 1. Validar la configuración del servidor primero
  const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!bucketName) {
    const errorMessage = "La configuración del servidor es incorrecta: falta el nombre del bucket de almacenamiento.";
    console.error(`[Server Action] ${errorMessage}`);
    return { success: false, message: errorMessage };
  }

  const storage = getStorage(adminApp);
  const bucket = storage.bucket(bucketName);
  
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
    const buffer = Buffer.from(await imageFile.arrayBuffer());
    
    const file = bucket.file(filePath);
    await file.save(buffer, {
      metadata: {
        contentType: imageFile.type,
      },
    });

    const downloadURL = await getDownloadURL(file);
    
    console.log(`[Server Action] Imagen subida exitosamente a ${filePath}. URL: ${downloadURL}`);
    
    return { success: true, imageUrl: downloadURL };

  } catch (error: any) {
    console.error(`[Server Action] Error al subir la imagen a Firebase Storage:`, error);
    // Devuelve un mensaje más específico si es un error de API de Google
    if (error.response && error.response.data) {
       const detailedError = JSON.stringify(error.response.data);
       return { success: false, message: "Error del servidor al procesar la imagen. Detalles: " + detailedError };
    }
    return { success: false, message: "Error del servidor al procesar la imagen." };
  }
}
