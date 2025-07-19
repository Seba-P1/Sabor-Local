
import type { Seller } from '@/types';

// En un entorno real, estos datos vendrían de una base de datos.
// Para este prototipo, los manejamos en memoria y persistimos en localStorage.

export const initialSellersData: Seller[] = [
    // This data is no longer used by default.
    // It's kept here as a reference or for potential future use (e.g., seeding a database).
];

// Funciones helpers para simular una base de datos en memoria para el lado del servidor (API Routes)

export const getSellerById = (sellers: Seller[], id: string): Seller | null => {
    return sellers.find(s => s.id === id) || null;
};

export const updateSeller = (sellers: Seller[], updatedSeller: Seller): Seller[] => {
    const exists = sellers.some(s => s.id === updatedSeller.id);
    if (exists) {
        return sellers.map(s => (s.id === updatedSeller.id ? updatedSeller : s));
    }
    return [...sellers, updatedSeller];
};
