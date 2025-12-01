import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { CartItem } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const getCartItemIdentifier = (item: CartItem): string => {
    const variantsId = item.selected_variants
        .map(v => `${v.variantGroup}:${v.selectedOptions.map(o => `${o.id}x${o.quantity}${o.extraQuantity ? `_extra${o.extraQuantity}`: ''}`).sort().join(',')}`)
        .sort()
        .join(';');
    return `${item.productId}::${variantsId || 'no-variant'}`;
}

/**
 * Formatea un número como moneda ARS.
 * @param price El número a formatear.
 * @returns El precio formateado como string.
 */
export const formatPrice = (price: number): string => {
    return price.toLocaleString('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
    });
};
