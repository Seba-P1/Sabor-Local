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

    const iconStyles = {
        fill: "white",
        stroke: "none",
    };

    const iconProps = { ...iconStyles };

    switch (category) {
        case 'Pizzas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#F44336" />
                    <path d="M50 20 A 30 30 0 0 1 50 80 A 30 30 0 0 1 50 20 Z" fill="#FFC107"/>
                    <path d="M50 20 L 35 50 L 50 50 Z" fill="#F44336" opacity="0.8" />
                    <circle cx="65" cy="35" r="5" {...iconProps} />
                    <circle cx="60" cy="60" r="4" {...iconProps} />
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF9800" />
                    <rect x="25" y="30" width="50" height="10" rx="5" fill="#D2691E" />
                    <rect x="28" y="42" width="44" height="8" fill="#4CAF50" />
                    <rect x="28" y="52" width="44" height="12" fill="#8B4513" />
                    <rect x="25" y="66" width="50" height="10" rx="5" fill="#D2691E" />
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#E91E63" />
                    <path d="M35 75 L 50 40 L 65 75 Z" fill="#CD853F" />
                    <circle cx="50" cy="30" r="18" fill="#FFEB3B" />
                    <circle cx="38" cy="40" r="15" fill="#8BC34A" />
                    <circle cx="62" cy="40" r="15" fill="#03A9F4" />
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50" />
                    <path d="M20 35 L 50 60 L 80 35 Z" fill="#F5DEB3" />
                    <path d="M20 65 L 50 40 L 80 65 Z" fill="#F5DEB3" />
                    <rect x="25" y="48" width="50" height="5" fill="#E91E63" />
                    <rect x="25" y="55" width="50" height="5" fill="#FFC107" />
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#009688" />
                    <path d="M25 75 L 75 75 L 75 50 Q 75 40 65 40 L 35 40 Q 25 40 25 50 Z" fill="#D2691E" />
                    <path d="M30 40 A 20 20 0 0 1 70 40" fill="#FFF8E1" />
                    <circle cx="50" cy="25" r="7" fill="#F44336" />
                </svg>
            );
        case 'Panadería':
            return (
                 <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#795548" />
                    <path d="M20 70 C 20 50, 30 40, 50 40 C 70 40, 80 50, 80 70 Z" fill="#D2691E" />
                    <path d="M40 45 C 40 40, 60 40, 60 45" stroke="#A1887F" strokeWidth="4" strokeLinecap="round"/>
                    <path d="M35 55 C 35 50, 65 50, 65 55" stroke="#A1887F" strokeWidth="4" strokeLinecap="round"/>
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#673AB7" />
                    <path d="M50 15 L 60 35 L 85 35 L 65 50 L 75 70 L 50 60 L 25 70 L 35 50 L 15 35 L 40 35 Z" {...iconProps} />
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#2196F3" />
                    <rect x="25" y="50" width="25" height="25" rx="4" {...iconProps} />
                    <path d="M55 25 L 55 45 L 75 45 L 75 25 Z" fill="white" />
                    <path d="M30 30 L 30 45 L 45 45 L 45 30 Z" fill="#FFEB3B" stroke="white" strokeWidth="2" />
                    <circle cx="65" cy="65" r="12" fill="#4CAF50" />
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#03A9F4" />
                    <path d="M35 75 L 30 25 H 70 L 65 75 Z" fill="#FFFFFF" />
                    <path d="M32 30 H 68" stroke="#03A9F4" strokeWidth="4" />
                    <rect x="55" y="35" width="5" height="15" fill="#F44336" rx="2"/>
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#CDDC39" />
                    <path d="M25 60 A 30 30 0 0 1 75 60 L 25 60" fill="#FFC107" />
                    <path d="M28 60 C 35 52, 45 52, 52 60" stroke="#D2691E" strokeWidth="2" fill="none" />
                    <path d="M48 60 C 55 52, 65 52, 72 60" stroke="#D2691E" strokeWidth="2" fill="none" />
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#B71C1C" />
                    <path d="M50 25 C 20 25, 20 75, 50 75 C 80 75, 80 25, 50 25" fill="#FFCDD2"/>
                    <path d="M50 30 C 30 30, 30 70, 50 70 C 70 70, 70 30, 50 30" fill="#E57373"/>
                    <circle cx="35" cy="50" r="8" fill="#FFCDD2" />
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FFC107" />
                    <path d="M25 80 L 35 45 H 65 L 75 80 Z" fill="#F44336"/>
                    <rect x="38" y="25" width="8" height="20" fill="#FFEB3B" rx="4" transform="rotate(-10 42 35)"/>
                    <rect x="48" y="25" width="8" height="25" fill="#FFEB3B" rx="4" />
                    <rect x="58" y="25" width="8" height="22" fill="#FFEB3B" rx="4" transform="rotate(10 62 36)"/>
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#3F51B5" />
                    <circle cx="35" cy="40" r="18" fill="#FFF" />
                    <circle cx="35" cy="40" r="8" fill="#FF4081" />
                    <circle cx="65" cy="60" r="18" fill="#FFF" />
                    <circle cx="65" cy="60" r="8" fill="#4CAF50" />
                    <path d="M20 75 L 80 75" stroke="black" strokeWidth="6" strokeLinecap="round" />
                    <path d="M25 85 L 85 85" stroke="black" strokeWidth="6" strokeLinecap="round" />
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FFEB3B" />
                    <path d="M25 75 A 40 40 0 0 1 75 75" fill="none" stroke="#FFFFFF" strokeWidth="5"/>
                    <path d="M30 65 A 30 30 0 0 1 70 65" fill="none" stroke="#FFFFFF" strokeWidth="5"/>
                    <path d="M35 55 A 20 20 0 0 1 65 55" fill="none" stroke="#FFFFFF" strokeWidth="5"/>
                    <path d="M50 25 L 50 45" stroke="#8B4513" strokeWidth="8" strokeLinecap="round" />
                    <path d="M40 25 L 60 25" stroke="#8B4513" strokeWidth="8" strokeLinecap="round" />
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#607D8B" />
                    <rect x="20" y="20" width="60" height="60" rx="10" fill="#A1887F"/>
                    <circle cx="35" cy="35" r="8" fill="#FFC107" />
                    <circle cx="65" cy="35" r="8" fill="#CDDC39" />
                    <rect x="30" y="50" width="40" height="10" fill="#E91E63" rx="5" />
                    <rect x="30" y="65" width="20" height="10" fill="#FFF" rx="5" />
                </svg>
            );
        case 'Desayunos':
            return (
                 <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF9800" />
                    <path d="M25 75 H 75 V 45 C 75 35, 65 25, 50 25 C 35 25, 25 35, 25 45 Z" fill="white" />
                    <path d="M30 50 H 70" stroke="#4CAF50" strokeWidth="6" strokeLinecap="round" />
                    <path d="M30 60 H 70" stroke="#2196F3" strokeWidth="6" strokeLinecap="round" />
                    <path d="M80 50 C 85 55, 85 65, 80 70" fill="none" stroke="white" strokeWidth="5" />
                </svg>
            );
        default:
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#9E9E9E" />
                    <g transform="translate(25, 25) scale(0.5)">
                       <Utensils className="w-full h-full text-white" strokeWidth="2" />
                    </g>
                </svg>
            );
    }
}
