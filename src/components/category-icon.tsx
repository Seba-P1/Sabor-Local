
import { Utensils } from 'lucide-react';

interface CategoryIconProps {
    category: string;
    className?: string;
}

export function CategoryIcon({ category, className }: CategoryIconProps) {
    const commonProps = {
        className: className,
        "aria-label": category,
    };

    switch (category) {
        case 'Pizzas':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#4CAF50" />
                    <path d="M50 15L25 70h50L50 15zm0 10l15 35H35L50 25z" fill="white" />
                    <circle cx="45" cy="45" r="4" fill="white" />
                    <circle cx="55" cy="55" r="3" fill="white" />
                    <circle cx="40" cy="60" r="3" fill="white" />
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#FF9800" />
                    <rect x="25" y="35" width="50" height="8" rx="4" fill="white" />
                    <rect x="25" y="55" width="50" height="8" rx="4" fill="white" />
                    <rect x="30" y="45" width="40" height="8" rx="4" fill="white" />
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#9C27B0" />
                    <path d="M40 75l10-40 10 40z" fill="white" />
                    <circle cx="50" cy="30" r="15" fill="white" />
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#FF5722" />
                    <path d="M25 40 a 25 25 0 0 1 50 0 v 20 a 25 25 0 0 1 -50 0 z" fill="white" />
                    <rect x="25" y="48" width="50" height="4" fill="#FFC107"/>
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#009688" />
                    <path d="M30 65 h40 v-20 h-40 z" fill="white" />
                    <path d="M25 45 h50 l-5 -10 h-40 z" fill="white" />
                    <circle cx="50" cy="30" r="5" fill="#E91E63" />
                </svg>
            );
        case 'Panadería':
            return (
                 <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#795548" />
                    <path d="M25 65 C 25 45, 75 45, 75 65" fill="white" />
                    <path d="M30 65 C 30 50, 70 50, 70 65" fill="#A1887F"/>
                    <path d="M25 65 h50 v-10 h-50 z" fill="white" />
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#F44336" />
                    <path d="M30 30 L70 70 M70 30 L30 70" stroke="white" strokeWidth="10" strokeLinecap="round"/>
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#2196F3" />
                    <rect x="25" y="30" width="20" height="20" rx="4" fill="white" />
                    <rect x="55" y="30" width="20" height="40" rx="4" fill="white" />
                    <rect x="25" y="55" width="20" height="15" rx="4" fill="white" />
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#E91E63" />
                    <path d="M35 25 l-5 50 h40 l-5 -50 z" fill="white" />
                    <rect x="30" y="75" width="40" height="5" fill="white" />
                    <rect x="60" y="15" width="5" height="15" fill="white" />
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#CDDC39" />
                    <path d="M25 50 A 25 25 0 0 1 75 50 L 25 50" fill="white" />
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#A1887F" />
                    <path d="M40 30 C 20 50, 20 70, 40 70 C 60 90, 80 70, 70 50 C 60 30, 40 30, 40 30 Z" fill="white" />
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#00BCD4" />
                    <path d="M30 75 V 50 h 40 v 25 z" fill="white" />
                    <rect x="35" y="30" width="5" height="20" fill="white" />
                    <rect x="47.5" y="30" width="5" height="20" fill="white" />
                    <rect x="60" y="30" width="5" height="20" fill="white" />
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#3F51B5" />
                    <circle cx="50" cy="50" r="25" fill="white" />
                    <circle cx="50" cy="50" r="10" fill="#FF4081" />
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#FFEB3B" />
                    <path d="M25 70 h 50 v 5 h -50 z" fill="white" />
                    <path d="M30 40 q 20 30 40 0" stroke="white" strokeWidth="5" fill="none" />
                    <path d="M35 50 q 15 20 30 0" stroke="white" strokeWidth="5" fill="none" />
                    <path d="M40 60 q 10 15 20 0" stroke="white" strokeWidth="5" fill="none" />
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#607D8B" />
                    <rect x="20" y="45" width="60" height="10" rx="5" fill="white"/>
                    <rect x="25" y="35" width="10" height="30" rx="5" fill="white"/>
                    <circle cx="50" cy="50" r="8" fill="white"/>
                    <rect x="65" y="40" width="10" height="20" rx="5" fill="white"/>
                </svg>
            );
        case 'Desayunos':
            return (
                 <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#FFC107" />
                    <path d="M30 75 h40 v-40 h-40 z" fill="white" />
                    <path d="M70 35 h10 v30 h-10 z" fill="white" />
                    <rect x="30" y="25" width="40" height="5" fill="white" />
                </svg>
            );
        default:
             return (
                <svg {...commonProps} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="50" fill="#9E9E9E" />
                    <Utensils className="w-1/2 h-1/2 text-white translate-x-1/2 translate-y-1/2" />
                </svg>
            );
    }
}
