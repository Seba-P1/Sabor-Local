
import imageCompression from 'browser-image-compression';

const options = {
  maxSizeMB: 0.8, // Apunta a un tamaño máximo de 800KB
  maxWidthOrHeight: 1920, // Redimensiona a un máximo de 1920px en el lado más largo
  useWebWorker: true, // Usa Web Workers para no bloquear el hilo principal
  fileType: 'image/webp', // Intenta convertir a WebP para máxima eficiencia
  initialQuality: 0.8, // Calidad inicial antes de los intentos de compresión
};

/**
 * Comprime una imagen en el navegador antes de subirla.
 * @param file El archivo de imagen original a comprimir.
 * @returns El archivo de imagen comprimido.
 */
export async function compressImage(file: File): Promise<File> {
  console.log(`[compressImage] Tamaño original: ${(file.size / 1024 / 1024).toFixed(2)} MB`);
  const startTime = Date.now();

  try {
    const compressedFile = await imageCompression(file, options);
    const endTime = Date.now();
    
    console.log(`[compressImage] Tamaño comprimido: ${(compressedFile.size / 1024 / 1024).toFixed(2)} MB`);
    console.log(`[compressImage] Reducción de tamaño del ${(100 - (compressedFile.size / file.size) * 100).toFixed(2)}%`);
    console.log(`[compressImage] Tiempo de compresión: ${endTime - startTime} ms`);
    
    return compressedFile;
  } catch (error) {
    const endTime = Date.now();
    console.error(`[compressImage] Error durante la compresión (${endTime - startTime} ms):`, error);
    // Si la compresión falla, devuelve el archivo original
    // para no interrumpir el flujo del usuario.
    return file;
  }
}
