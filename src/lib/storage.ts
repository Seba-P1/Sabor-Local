
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "./firebase";
import { nanoid } from "nanoid";

/**
 * Sube un archivo a Firebase Storage y devuelve su URL de descarga.
 * @param file El archivo a subir.
 * @param path La ruta en Storage donde se guardará el archivo (ej: 'banners/user-id').
 * @returns La URL pública de la imagen subida.
 */
export async function uploadImage(file: File, path: string): Promise<string> {
  if (!file) {
    throw new Error("No se proporcionó ningún archivo para subir.");
  }

  const imageId = nanoid();
  const fileExtension = file.name.split('.').pop() || 'webp';
  const fileName = `${imageId}.${fileExtension}`;
  const storageRef = ref(storage, `${path}/${fileName}`);
  
  console.log(`[uploadImage] Iniciando subida de '${file.name}' a la ruta: ${storageRef.fullPath}`);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log(`[uploadImage] Imagen subida exitosamente. URL: ${downloadURL}`);
    return downloadURL;
  } catch (error) {
    console.error(`[uploadImage] Error al subir la imagen a Firebase Storage en ${storageRef.fullPath}:`, error);
    // Re-lanzamos el error para que sea capturado por el llamador (handleBannerChange)
    throw new Error("No se pudo subir la imagen a Firebase.");
  }
}

/**
 * Elimina una imagen de Firebase Storage a partir de su URL.
 * @param url La URL completa de la imagen a eliminar.
 */
export async function deleteImage(url: string): Promise<void> {
  if (!url) {
    console.warn("[deleteImage] Se intentó eliminar una imagen sin proporcionar URL.");
    return;
  }
  
  console.log(`[deleteImage] Intentando eliminar imagen con URL: ${url}`);

  try {
    // Extrae la ruta del archivo desde la URL de Firebase Storage
    const imagePath = new URL(url).pathname.split('/o/')[1].split('?')[0];
    const decodedPath = decodeURIComponent(imagePath);
    const imageRef = ref(storage, decodedPath);

    await deleteObject(imageRef);
    console.log(`[deleteImage] Imagen en ruta '${decodedPath}' eliminada exitosamente.`);
  } catch (error: any) {
    if (error.code === 'storage/object-not-found') {
      console.warn(`[deleteImage] La imagen a eliminar no se encontró en Storage (puede haber sido eliminada previamente): ${url}`);
    } else {
      console.error(`[deleteImage] Error al eliminar la imagen de Firebase Storage:`, error);
      // No lanzamos un error crítico aquí, para no interrumpir flujos como la subida de una nueva imagen
      // si la eliminación de la antigua falla.
    }
  }
}
