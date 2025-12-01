
import * as z from "zod";
import { PREDEFINED_CATEGORIES } from "../constants";

// ========================================
// CONSTANTES DE VALIDACIÓN (OWASP ASVS L1)
// ========================================
export const VALIDATION_RULES = {
  PRODUCT_NAME_MIN: 3,
  PRODUCT_NAME_MAX: 100,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 500,
  BIO_MAX: 200,
  MAX_FILE_SIZE: 8 * 1024 * 1024, // 8MB
  MAX_VARIANTS: 10,
  MAX_OPTIONS_PER_VARIANT: 20,
  MIN_PRICE: 0,
  MAX_PRICE: 999999,
  PHONE_REGEX: /^[0-9-+\s()]*$/,
  ADDRESS_MIN: 5,
} as const;

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
] as const;

// ========================================
// SCHEMAS DE VALIDACIÓN SEGUROS
// ========================================

/**
 * Valida imágenes: URL existente o File nuevo con tipo/tamaño válido
 * @security Previene carga de archivos maliciosos
 */
export const imageSchema = z.union([
  // Caso 1: URL de imagen existente
  z.string().url("URL inválida").startsWith("https://", "Solo HTTPS permitido"),
  
  // Caso 2: Archivo nuevo (FileList que se transforma a File)
  z.custom<FileList>()
    .refine(files => files && files.length === 1, "Debes seleccionar un archivo.")
    .transform(files => files[0]!)
    .pipe(
      z.instanceof(File, { message: "Debe ser un archivo válido." })
        .refine((file) => file.size <= VALIDATION_RULES.MAX_FILE_SIZE, {
          message: `Archivo muy grande. Máximo ${VALIDATION_RULES.MAX_FILE_SIZE / (1024*1024)}MB`
        })
        .refine((file) => ACCEPTED_IMAGE_TYPES.includes(file.type as any), {
          message: `Tipo no permitido. Usa: .jpg, .png, .webp`
        })
    ),
    
   // Caso 3: Array de archivos (para el formulario de productos)
   z.array(z.instanceof(File))
     .refine(files => files.every(file => file.size <= VALIDATION_RULES.MAX_FILE_SIZE), `Cada archivo debe ser menor a ${VALIDATION_RULES.MAX_FILE_SIZE / (1024*1024)}MB`)
     .refine(files => files.every(file => ACCEPTED_IMAGE_TYPES.includes(file.type as any)), `Solo se permiten formatos .jpg, .png, .webp`)
]);

/**
 * Opción de variante (ej: "Grande", "Con queso")
 */
export const variantOptionSchema = z.object({
  id: z.string().uuid("ID inválido"),
  label: z.string()
    .min(1, "Nombre requerido")
    .max(50, "Máximo 50 caracteres")
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s\-,.()]+$/, "Caracteres inválidos"),
  stock: z.coerce.number().int().min(0).max(9999).default(0),
  extraUnitPrice: z.coerce.number()
    .min(VALIDATION_RULES.MIN_PRICE)
    .max(VALIDATION_RULES.MAX_PRICE)
    .default(0),
});

/**
 * Grupo de variantes (ej: "Tamaño", "Extras")
 */
export const variantGroupSchema = z.object({
  variantGroup: z.string()
    .min(1, "Nombre del grupo requerido")
    .max(50, "Máximo 50 caracteres"),
  type: z.enum(['single', 'multi'], {
    errorMap: () => ({ message: "Tipo debe ser 'single' o 'multi'" })
  }),
  selectionCount: z.coerce.number().int().min(1).max(10).default(1),
  options: z.array(variantOptionSchema)
    .min(1, "Mínimo una opción")
    .max(VALIDATION_RULES.MAX_OPTIONS_PER_VARIANT, `Máximo ${VALIDATION_RULES.MAX_OPTIONS_PER_VARIANT} opciones`)
});

/**
 * Schema de Producto con validaciones estrictas
 */
export const productSchema = z.object({
  name: z.string()
    .min(VALIDATION_RULES.PRODUCT_NAME_MIN, `Mínimo ${VALIDATION_RULES.PRODUCT_NAME_MIN} caracteres`)
    .max(VALIDATION_RULES.PRODUCT_NAME_MAX, `Máximo ${VALIDATION_RULES.PRODUCT_NAME_MAX} caracteres`)
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s\-,.()&']+$/, "Caracteres especiales no permitidos")
    .transform(val => val.trim()),
  
  description: z.string()
    .min(VALIDATION_RULES.DESCRIPTION_MIN, `Mínimo ${VALIDATION_RULES.DESCRIPTION_MIN} caracteres`)
    .max(VALIDATION_RULES.DESCRIPTION_MAX, `Máximo ${VALIDATION_RULES.DESCRIPTION_MAX} caracteres`),
  
  basePrice: z.coerce.number()
    .positive("El precio debe ser positivo")
    .min(VALIDATION_RULES.MIN_PRICE)
    .max(VALIDATION_RULES.MAX_PRICE)
    .transform(val => Math.round(val * 100) / 100),
  
  stock: z.coerce.number().int().min(0).max(9999),
  
  category: z.string()
    .refine(val => PREDEFINED_CATEGORIES.includes(val), { message: "Categoría inválida" }),
  
  isActive: z.boolean().default(true),
  
  images: z.array(z.union([z.string().url(), z.instanceof(File)]))
    .min(1, "Mínimo una imagen")
    .max(5, "Máximo 5 imágenes"),
  
  variants: z.array(variantGroupSchema)
    .max(VALIDATION_RULES.MAX_VARIANTS, `Máximo ${VALIDATION_RULES.MAX_VARIANTS} grupos de variantes`)
    .optional()
});

/**
 * Schema de Perfil de Vendedor
 */
export const sellerSchema = z.object({
  name: z.string()
    .min(3, "Mínimo 3 caracteres")
    .max(100, "Máximo 100 caracteres")
    .transform(val => val.trim()),
  
  sellerType: z.enum(["cocinero", "cocinera", "restaurante", "bar", "local"], {
    errorMap: () => ({ message: "Tipo de vendedor inválido" })
  }),
  
  bio: z.string()
    .max(VALIDATION_RULES.BIO_MAX, `Máximo ${VALIDATION_RULES.BIO_MAX} caracteres`)
    .optional()
    .or(z.literal("")),
  
  phone: z.string()
    .regex(VALIDATION_RULES.PHONE_REGEX, "Formato de teléfono inválido")
    .min(8, "Teléfono muy corto")
    .max(20, "Teléfono muy largo")
    .optional()
    .or(z.literal("")),
  
  street: z.string()
    .min(VALIDATION_RULES.ADDRESS_MIN, `Mínimo ${VALIDATION_RULES.ADDRESS_MIN} caracteres`)
    .max(100, "Dirección muy larga")
    .optional()
    .or(z.literal("")),
  
  streetNumber: z.string()
    .min(1, "Número requerido")
    .max(10, "Número muy largo")
    .regex(/^[0-9a-zA-Z\s\-]+$/, "Formato inválido")
    .optional()
    .or(z.literal("")),
  
  shippingPrice: z.coerce.number()
    .min(0, "El costo no puede ser negativo")
    .max(99999, "Costo muy alto")
    .optional(),
  
  avatar: z.any().optional(),
});


// ========================================
// TIPOS EXPORTADOS
// ========================================

export type ProductFormValues = z.infer<typeof productSchema>;
export type SellerFormValues = z.infer<typeof sellerSchema>;
export type VariantOption = z.infer<typeof variantOptionSchema>;
export type VariantGroup = z.infer<typeof variantGroupSchema>;
