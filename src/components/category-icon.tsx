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

    const borderProps = {
        stroke: "#4A5568",
        strokeWidth: "3",
        fill: "none"
    }

    const iconProps = {
        fill: "white",
        stroke: "white",
        strokeWidth: "1.5",
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
    };

    switch (category) {
        case 'Pizzas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#F44336" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M50 25 L 78 68 L 22 68 Z" fill="#FFC107" />
                    <path d="M50 25 C 65 25 70 40 70 50 C 70 70 50 80 50 80 S 30 70 30 50 C 30 40 35 25 50 25 Z" fill="#F44336" stroke="#B71C1C" strokeWidth="2" />
                    <circle cx="45" cy="48" r="4" fill="#B71C1C" />
                    <circle cx="55" cy="62" r="3" fill="#B71C1C" />
                    <circle cx="60" cy="40" r="3.5" fill="#B71C1C" />
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#FF9800" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 65 Q 50 75 70 65" stroke="#D2691E" fill="#F5DEB3" strokeWidth="2"/>
                    <rect x="30" y="52" width="40" height="12" rx="3" fill="#8B4513" />
                    <rect x="32" y="47" width="36" height="5" rx="2" fill="#32CD32" />
                    <rect x="32" y="42" width="36" height="5" rx="2" fill="#FFD700" />
                    <path d="M30 40 Q 50 30 70 40" stroke="#D2691E" fill="#F5DEB3" strokeWidth="2"/>
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#E91E63" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M40 75 L 50 40 L 60 75 Z" fill="#CD853F"/>
                    <circle cx="50" cy="30" r="18" fill="#FFC0CB" />
                    <circle cx="50" cy="30" r="10" fill="#FFF0F5" />
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#4CAF50" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M25 40 L 75 40 L 65 65 L 35 65 Z" fill="#F5DEB3" stroke="#D2691E" strokeWidth="2"/>
                    <path d="M28 48 L 72 48" stroke="#32CD32" strokeWidth="4" />
                    <path d="M30 56 L 70 56" stroke="#FF6347" strokeWidth="4" />
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#009688" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 70 L 70 70 L 70 50 Q 70 35 50 35 Q 30 35 30 50 Z" fill="#A52A2A" />
                    <path d="M30 55 Q 50 45 70 55" fill="#FFD700" />
                    <circle cx="50" cy="28" r="7" fill="#FF0000" />
                    <path d="M50 28 L 55 20" stroke="#006400" strokeWidth="3" />
                </svg>
            );
        case 'Panadería':
            return (
                 <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#795548" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M25 70 C 25 50, 35 40, 50 40 C 65 40, 75 50, 75 70 Z" fill="#DEB887" />
                    <path d="M35 55 S 45 50, 50 55 S 65 60, 65 55" stroke="#A0522D" strokeWidth="3" fill="none" />
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#673AB7" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30,30 L70,30 L70,70 L30,70 Z" fill="#fff" />
                    <path d="M30,30 L50,50 L70,30" stroke="#FFD700" strokeWidth="5" fill="none" />
                    <text x="50" y="60" textAnchor="middle" fontSize="30" fill="#673AB7" fontWeight="bold">%</text>
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#2196F3" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <rect x="28" y="50" width="25" height="25" rx="3" fill="#fff" />
                    <path d="M35 55 L 35 70 M 45 55 L 45 70" stroke="#FFC107" strokeWidth="3"/>
                    <circle cx="65" cy="40" r="15" fill="#fff"/>
                    <path d="M60 30 L 70 50 M70 30 L 60 50" stroke="#F44336" strokeWidth="3"/>
                    <text x="35" y="45" textAnchor="middle" fontSize="30" fill="#fff" fontWeight="bold">+</text>
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#03A9F4" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M40 75 L 35 25 H 65 L 60 75 Z" fill="#fff" />
                    <path d="M38 35 H 62" stroke="#03A9F4" strokeWidth="5" />
                    <circle cx="50" cy="55" r="5" fill="#FFEB3B"/>
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#CDDC39" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 65 A 30 30 0 0 1 70 65 L 30 65 Z" fill="#FFDAB9" />
                    <path d="M32 65 C 37 60, 42 60, 47 65" stroke="#8B4513" strokeWidth="2" fill="none" />
                    <path d="M47 65 C 52 60, 57 60, 62 65" stroke="#8B4513" strokeWidth="2" fill="none" />
                    <path d="M62 65 C 67 60, 67 60, 68 65" stroke="#8B4513" strokeWidth="2" fill="none" />
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#B71C1C" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M35,35 C 25,50 30,70 50,70 C 70,70 75,50 65,35 C 55,25 45,25 35,35 Z" fill="#D2B48C" />
                    <path d="M50,35 C 60,40 65,50 60,60" stroke="#fff" strokeWidth="3" fill="none" />
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#FFC107" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 75 L 40 40 H 60 L 70 75 Z" fill="#F44336" />
                    <g stroke="#FFEB3B" strokeWidth="4">
                      <path d="M45 40 V 25" />
                      <path d="M52 40 V 30" />
                      <path d="M59 40 V 25" />
                      <path d="M48 40 V 28" />
                      <path d="M55 40 V 22" />
                    </g>
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#3F51B5" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <circle cx="50" cy="50" r="22" fill="#000" />
                    <circle cx="50" cy="50" r="20" fill="#fff" />
                    <circle cx="50" cy="50" r="8" fill="#FF4500" />
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#FFEB3B" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M35 70 A 20 20 0 0 1 65 70" fill="none" stroke="#FBC02D" strokeWidth="5"/>
                    <path d="M35 60 A 20 20 0 0 1 65 60" fill="none" stroke="#FBC02D" strokeWidth="5"/>
                    <path d="M35 50 A 20 20 0 0 1 65 50" fill="none" stroke="#FBC02D" strokeWidth="5"/>
                    <path d="M25 75 L 35 40 M 75 75 L 65 40" stroke="#BCAAA4" strokeWidth="4" />
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#607D8B" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <rect x="25" y="30" width="50" height="40" rx="5" fill="#D2B48C" />
                    <circle cx="38" cy="42" r="5" fill="#FDD835" />
                    <circle cx="62" cy="58" r="6" fill="#C62828" />
                    <rect x="50" y="35" width="10" height="15" rx="2" fill="#795548" />
                </svg>
            );
        case 'Desayunos':
            return (
                 <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#FF9800" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 65 H 70 V 45 C 70 35, 65 30, 50 30 C 35 30, 30 35, 30 45 Z" fill="#fff" />
                    <path d="M75 45 C 80 50, 80 60, 75 65" stroke="#fff" strokeWidth="4" fill="none" />
                    <path d="M40,35 C 40,25 60,25 60,35" stroke="#795548" strokeWidth="3" fill="none"/>
                </svg>
            );
        default:
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#9E9E9E" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <g transform="translate(25, 25) scale(0.5)">
                       <Utensils className="w-full h-full text-white" strokeWidth="2" />
                    </g>
                </svg>
            );
    }
}
