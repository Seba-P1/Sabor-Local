
import type { Product } from '@/types';

type InitialProduct = Omit<Product, 'seller'> & { sellerId: string };

export const initialProductsData: InitialProduct[] = [
    {
        id: 'prod-1',
        name: 'Empanadas de Carne (Docena)',
        description: 'Empanadas de carne cortada a cuchillo, jugosas y fritas en grasa. La auténtica receta tradicional.',
        price: 8000,
        images: ['https://placehold.co/600x400.png'],
        category: 'Empanadas',
        stock: 15,
        isActive: true,
        sellerId: 'seller-1',
        dataAiHint: 'empanadas carne'
    },
    {
        id: 'prod-2',
        name: 'Milanesa a la Napolitana con Fritas',
        description: 'Milanesa de ternera cubierta con salsa de tomate, jamón, queso y un toque de orégano. Acompañada de papas fritas.',
        price: 9500,
        images: ['https://placehold.co/600x400.png'],
        category: 'Carnes',
        stock: 10,
        isActive: true,
        sellerId: 'seller-1',
        dataAiHint: 'milanesa napolitana'
    },
    {
        id: 'prod-3',
        name: 'Flan Casero con Dulce de Leche',
        description: 'Postre clásico, flan de huevos casero con abundante dulce de leche estilo campo.',
        price: 3500,
        images: ['https://placehold.co/600x400.png'],
        category: 'Postres',
        stock: 20,
        isActive: true,
        sellerId: 'seller-1',
        dataAiHint: 'flan postre'
    },
];
