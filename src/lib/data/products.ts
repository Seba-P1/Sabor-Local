
import type { Product } from '@/types';

type InitialProduct = Omit<Product, 'seller'> & { sellerId: string };

export const initialProductsData: InitialProduct[] = [
    // This data is no longer used by default.
    // It's kept here as a reference or for potential future use (e.g., seeding a database).
];
