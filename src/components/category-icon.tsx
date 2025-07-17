
"use client"

import {
    UtensilsCrossed,
    Pizza,
    Beef,
    IceCream2,
    Sandwich,
    Cake,
    Croissant,
    Percent,
    Package,
    GlassWater,
    Coffee,
    FrenchFries,
    WheatOff,
    Leaf,
} from 'lucide-react';

interface CategoryIconProps {
    category: string;
    className?: string;
}

const iconMap: Record<string, React.ElementType> = {
    'Pizzas': Pizza,
    'Hamburguesas': Beef,
    'Helados': IceCream2,
    'Sándwiches': Sandwich,
    'Postres': Cake,
    'Panadería': Croissant,
    'Promociones': Percent,
    'Combos': Package,
    'Bebidas': GlassWater,
    'Empanadas': UtensilsCrossed,
    'Carnes': Beef,
    'Papas Fritas': FrenchFries,
    'Sushi': UtensilsCrossed,
    'Pastas': UtensilsCrossed,
    'Picadas': UtensilsCrossed,
    'Sin Tacc': WheatOff,
    'Vegano': Leaf,
    'Desayunos': Coffee,
    'Default': UtensilsCrossed,
};

const colorMap: Record<string, string> = {
    'Pizzas': 'bg-red-500',
    'Hamburguesas': 'bg-orange-500',
    'Helados': 'bg-pink-500',
    'Sándwiches': 'bg-yellow-500',
    'Postres': 'bg-purple-500',
    'Panadería': 'bg-amber-700',
    'Promociones': 'bg-blue-500',
    'Combos': 'bg-red-600',
    'Bebidas': 'bg-sky-400',
    'Empanadas': 'bg-lime-600',
    'Carnes': 'bg-red-800',
    'Papas Fritas': 'bg-yellow-400',
    'Sushi': 'bg-slate-800',
    'Pastas': 'bg-green-500',
    'Picadas': 'bg-stone-500',
    'Sin Tacc': 'bg-teal-500',
    'Vegano': 'bg-green-600',
    'Desayunos': 'bg-amber-800',
    'Default': 'bg-gray-400',
};

export function CategoryIcon({ category, className }: CategoryIconProps) {
    const IconComponent = iconMap[category] || iconMap['Default'];
    const bgColor = colorMap[category] || colorMap['Default'];

    return (
        <div className={`${className} ${bgColor} flex items-center justify-center rounded-full text-white`}>
            <IconComponent className="w-1/2 h-1/2" />
        </div>
    );
}
