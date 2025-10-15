
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "./firebase";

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

  const storageRef = ref(storage, `${path}/${Date.now()}_${file.name}`);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log(`Imagen subida exitosamente: ${downloadURL}`);
    return downloadURL;
  } catch (error) {
    console.error("Error al subir la imagen a Firebase Storage:", error);
    throw new Error("No se pudo subir la imagen.");
  }
}

/**
 * Elimina una imagen de Firebase Storage a partir de su URL.
 * @param url La URL completa de la imagen a eliminar.
 */
export async function deleteImage(url: string): Promise<void> {
  if (!url) {
    console.warn("Se intentó eliminar una imagen sin proporcionar URL.");
    return;
  }

  try {
    const imageRef = ref(storage, url);
    await deleteObject(imageRef);
    console.log(`Imagen eliminada exitosamente: ${url}`);
  } catch (error: any) {
    // Si la imagen ya no existe (error 'storage/object-not-found'), no es un error crítico.
    if (error.code === 'storage/object-not-found') {
      console.warn(`La imagen a eliminar no se encontró en Storage (puede haber sido eliminada previamente): ${url}`);
    } else {
      console.error("Error al eliminar la imagen de Firebase Storage:", error);
      throw new Error("No se pudo eliminar la imagen anterior.");
    }
  }
}
