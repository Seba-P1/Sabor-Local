
import type { Seller } from '@/types';

// En un entorno real, estos datos vendrían de una base de datos.
// Para este prototipo, los manejamos en memoria y persistimos en localStorage.

export const initialSellersData: Seller[] = [
    {
        id: 'seller-1',
        name: 'Doña Elvira',
        sellerType: 'cocinera',
        avatar: 'https://placehold.co/100x100.png',
        address: 'Av. Siempre Viva 742, Springfield',
        phone: '11-2233-4455',
        bio: 'Las mejores empanadas caseras de la ciudad, con recetas de la abuela.'
    }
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
