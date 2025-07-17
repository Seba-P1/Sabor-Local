
"use client"
import { Utensils } from 'lucide-react';

interface CategoryIconProps {
    category: string;
    className?: string;
}

export function CategoryIcon({ category, className }: CategoryIconProps) {
    const commonProps = {
        className: className,
        "aria-label": category,
        viewBox: "0 0 100 100",
        xmlns: "http://www.w3.org/2000/svg"
    };

    switch (category) {
        case 'Pizzas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#F44336"/>
                    <path d="M50 15 a 35 35 0 0 1 0 70 a 35 35 0 0 1 0 -70" fill="white" />
                    <path d="M50 15 L 25 75 L 75 75 Z" fill="#F44336" />
                    <circle cx="40" cy="55" r="5" fill="white" />
                    <circle cx="60" cy="45" r="5" fill="white" />
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF9800"/>
                    <rect x="25" y="30" width="50" height="10" rx="5" fill="white" />
                    <rect x="25" y="45" width="50" height="10" fill="white" />
                    <rect x="25" y="60" width="50" height="10" rx="5" fill="white" />
                </svg>
            );
        case 'Helados':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#E91E63"/>
                    <path d="M35 70 L 50 25 L 65 70 Z" fill="white"/>
                    <circle cx="50" cy="25" r="15" fill="white"/>
                </svg>
            );
        case 'Sándwiches':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50"/>
                    <rect x="20" y="30" width="60" height="10" fill="white" />
                    <rect x="20" y="45" width="60" height="15" fill="white" />
                    <rect x="20" y="65" width="60" height="10" fill="white" />
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#673AB7"/>
                    <path d="M25 70 L 25 40 L 75 40 L 75 70 Z" fill="white"/>
                    <path d="M25 40 Q 50 20 75 40" fill="white" />
                    <circle cx="50" cy="30" r="5" fill="#673AB7" />
                </svg>
            );
        case 'Panadería':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#795548"/>
                    <path d="M20 70 Q 50 30 80 70 L 20 70 Z" fill="white" />
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#2196F3"/>
                    <path d="M25 25 L 75 25 L 75 75 L 25 75 Z" fill="white"/>
                    <circle cx="50" cy="50" r="10" fill="#2196F3"/>
                    <path d="M50 40 L 50 60" stroke="white" strokeWidth="5" />
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF5722"/>
                    <rect x="25" y="45" width="25" height="30" fill="white" />
                    <rect x="55" y="30" width="20" height="15" rx="3" fill="white" />
                    <rect x="55" y="50" width="20" height="5" fill="white" />
                    <rect x="55" y="60" width="20" height="15" rx="3" fill="white" />
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#00BCD4"/>
                    <path d="M35 20 L 65 20 L 60 75 L 40 75 Z" fill="white" />
                    <rect x="30" y="20" width="40" height="5" fill="white" />
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FFC107"/>
                    <path d="M25 65 A 30 30 0 0 1 75 65 L 25 65" fill="white" />
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#B71C1C"/>
                    <path d="M30 30 C 20 50, 20 70, 30 80 C 50 90, 70 90, 80 80 C 90 70, 90 50, 80 30 C 70 20, 50 20, 30 30" fill="white" />
                    <circle cx="50" cy="55" r="15" fill="#B71C1C" />
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#D32F2F"/>
                    <path d="M30 75 L 25 35 L 75 35 L 70 75 Z" fill="white" />
                    <rect x="35" y="25" width="5" height="15" fill="white" />
                    <rect x="47.5" y="25" width="5" height="15" fill="white" />
                    <rect x="60" y="25" width="5" height="15" fill="white" />
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#333"/>
                    <circle cx="50" cy="50" r="25" fill="white" />
                    <circle cx="50" cy="50" r="10" fill="#333" />
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#8BC34A"/>
                    <path d="M25 75 H 75" stroke="white" strokeWidth="5" />
                    <path d="M25 70 A 25 25 0 0 1 75 70" stroke="white" strokeWidth="5" fill="none" />
                    <path d="M30 60 A 20 20 0 0 1 70 60" stroke="white" strokeWidth="5" fill="none" />
                    <path d="M35 50 A 15 15 0 0 1 65 50" stroke="white" strokeWidth="5" fill="none" />
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#A1887F"/>
                    <rect x="20" y="25" width="60" height="50" rx="5" fill="white" />
                    <circle cx="40" cy="40" r="8" fill="#A1887F" />
                    <rect x="55" y="55" width="15" height="10" fill="#A1887F" />
                    <rect x="30" y="60" width="20" height="10" fill="#A1887F" />
                </svg>
            );
        case 'Sin Tacc':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#03A9F4"/>
                    <path d="M40 25 L 45 20 L 50 25 M 50 25 L 50 80 M 55 20 L 60 25" stroke="white" strokeWidth="5" strokeLinecap="round"/>
                    <path d="M40 45 L 60 45" stroke="white" strokeWidth="5" strokeLinecap="round"/>
                    <path d="M40 60 L 60 60" stroke="white" strokeWidth="5" strokeLinecap="round"/>
                    <path d="M25 75 L 75 25" stroke="white" strokeWidth="7" strokeLinecap="round"/>
                </svg>
            );
        case 'Vegano':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50"/>
                    <path d="M50 20 A 30 30 0 0 1 50 80" fill="none" stroke="white" strokeWidth="8" />
                    <path d="M50 50 L 75 25" stroke="white" strokeWidth="8" />
                </svg>
            );
        default:
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#BDBDBD" />
                    <g transform="translate(25, 25) scale(0.5)">
                       <Utensils className="w-full h-full text-white" strokeWidth="1.5" />
                    </g>
                </svg>
            );
    }
}
