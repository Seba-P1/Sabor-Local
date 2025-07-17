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
                    <path d="M50 25 C 65 25 70 40 70 50 C 70 70 50 80 50 80 S 30 70 30 50 C 30 40 35 25 50 25 Z" {...iconProps} />
                    <circle cx="45" cy="48" r="4" {...iconProps} />
                    <circle cx="55" cy="62" r="3" {...iconProps} />
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#FF9800" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 40 Q 50 35 70 40" fill="none" {...iconProps} />
                    <rect x="30" y="42" width="40" height="7" rx="3" {...iconProps} />
                    <rect x="30" y="52" width="40" height="12" rx="3" {...iconProps} />
                    <path d="M30 67 Q 50 72 70 67" fill="none" {...iconProps} />
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#E91E63" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M40 75 L 50 45 L 60 75 Z" {...iconProps} />
                    <circle cx="50" cy="35" r="15" {...iconProps} />
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#4CAF50" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M25 40 L 75 40 L 65 65 L 35 65 Z" {...iconProps} />
                    <path d="M28 48 L 72 48" fill="none" {...iconProps} />
                    <path d="M30 56 L 70 56" fill="none" {...iconProps} />
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#009688" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 70 L 70 70 L 70 50 Q 70 35 50 35 Q 30 35 30 50 Z" {...iconProps} />
                    <circle cx="50" cy="30" r="5" {...iconProps} />
                </svg>
            );
        case 'Panadería':
            return (
                 <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#795548" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M25 70 C 25 50, 35 40, 50 40 C 65 40, 75 50, 75 70 Z" {...iconProps} />
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#673AB7" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M50 25 L 60 45 L 80 45 L 65 58 L 70 78 L 50 65 L 30 78 L 35 58 L 20 45 L 40 45 Z" {...iconProps} />
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#2196F3" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <rect x="30" y="50" width="20" height="20" rx="3" {...iconProps} />
                    <path d="M55 30 L 55 45 L 70 45 L 70 30 Z" {...iconProps} />
                    <circle cx="62" cy="62" r="12" {...iconProps} />
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#03A9F4" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M40 75 L 35 25 H 65 L 60 75 Z" {...iconProps} />
                    <path d="M38 35 H 62" fill="none" {...iconProps} />
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#CDDC39" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 65 A 30 30 0 0 1 70 65" {...iconProps} />
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#B71C1C" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M50 30 C 30 30, 25 50, 35 65 S 40 75 50 75 S 65 70 65 65 S 70 30 50 30 Z" {...iconProps} />
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#FFC107" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 75 L 40 40 H 60 L 70 75 Z" {...iconProps} />
                    <path d="M45 40 L 48 25 M52 40 L 52 25 M59 40 L 56 25" fill="none" {...iconProps} />
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#3F51B5" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <circle cx="50" cy="50" r="18" {...iconProps} />
                    <circle cx="50" cy="50" r="7" fill="#3F51B5" />
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#FFEB3B" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M35 70 A 20 20 0 0 1 65 70" fill="none" {...iconProps} strokeWidth="3"/>
                    <path d="M35 60 A 20 20 0 0 1 65 60" fill="none" {...iconProps} strokeWidth="3"/>
                    <path d="M35 50 A 20 20 0 0 1 65 50" fill="none" {...iconProps} strokeWidth="3"/>
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#607D8B" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <rect x="25" y="30" width="50" height="40" rx="5" {...iconProps} />
                    <path d="M35 40 L 35 60 M 50 40 L 50 60 M 65 40 L 65 60" fill="none" stroke="#607D8B" strokeWidth="4" />
                </svg>
            );
        case 'Desayunos':
            return (
                 <svg {...commonProps}>
                    <circle cx="50" cy="50" r="48" fill="#FF9800" />
                    <circle cx="50" cy="50" r="48" {...borderProps} />
                    <path d="M30 65 H 70 V 45 C 70 35, 65 30, 50 30 C 35 30, 30 35, 30 45 Z" {...iconProps} />
                    <path d="M75 45 C 80 50, 80 60, 75 65" fill="none" {...iconProps} />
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
