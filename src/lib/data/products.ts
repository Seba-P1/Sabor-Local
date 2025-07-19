
import type { Product } from '@/types';

type InitialProduct = Omit<Product, 'seller'> & { sellerId: string };

export const initialProductsData: InitialProduct[] = [
    {
        id: 'prod-1',
        name: 'Empanadas (por docena)',
        description: 'Empanadas caseras fritas en grasa. Elegí tus sabores favoritos.',
        basePrice: 8000,
        images: ['https://placehold.co/600x400.png'],
        category: 'Empanadas',
        stock: 15, // 15 docenas
        isActive: true,
        sellerId: 'seller-1',
        dataAiHint: 'empanadas carne',
        variants: [
            { id: 'var-1-1', name: 'Carne', priceModifier: 0 },
            { id: 'var-1-2', name: 'Jamón y Queso', priceModifier: 500 },
            { id: 'var-1-3', name: 'Pollo', priceModifier: 0 },
            { id: 'var-1-4', name: 'Humita', priceModifier: 500 },
        ]
    },
    {
        id: 'prod-2',
        name: 'Milanesa a la Napolitana con Fritas',
        description: 'Milanesa de ternera cubierta con salsa de tomate, jamón, queso y un toque de orégano. Acompañada de papas fritas.',
        basePrice: 9500,
        images: ['https://placehold.co/600x400.png'],
        category: 'Carnes',
        stock: 10,
        isActive: true,
        sellerId: 'seller-1',
        dataAiHint: 'milanesa napolitana',
        variants: [],
    },
    {
        id: 'prod-3',
        name: 'Flan Casero con Dulce de Leche',
        description: 'Postre clásico, flan de huevos casero con abundante dulce de leche estilo campo.',
        basePrice: 3500,
        images: ['https://placehold.co/600x400.png'],
        category: 'Postres',
        stock: 20,
        isActive: true,
        sellerId: 'seller-1',
        dataAiHint: 'flan postre',
        variants: [],
    },
];
