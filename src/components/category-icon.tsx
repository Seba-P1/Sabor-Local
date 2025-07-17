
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
                    <circle cx="50" cy="50" r="45" fill="#FFD15C"/>
                    <path d="M50 5 L50 50 L85.3 64.7 A45 45 0 0 0 50 5 Z" fill="#F44336"/>
                    <path d="M50 50 L14.7 64.7 A45 45 0 0 0 50 95 L50 50 Z" fill="#FF5722"/>
                    <path d="M50 50 L85.3 64.7 A45 45 0 0 1 50 95 L50 50 Z" fill="#FF9800"/>
                    <circle cx="60" cy="30" r="5" fill="#FFFDE7"/>
                    <circle cx="35" cy="35" r="6" fill="#FFFDE7"/>
                    <circle cx="70" cy="55" r="4" fill="#FFFDE7"/>
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <rect x="20" y="25" width="60" height="12" rx="6" fill="#D4A121"/>
                    <rect x="22" y="37" width="56" height="8" rx="4" fill="#8D6E63"/>
                    <rect x="24" y="45" width="52" height="6" rx="3" fill="#689F38"/>
                    <rect x="24" y="51" width="52" height="6" rx="3" fill="#F57C00"/>
                    <rect x="20" y="57" width="60" height="12" rx="6" fill="#D4A121"/>
                    <circle cx="35" cy="31" r="1.5" fill="#FFF9C4"/>
                    <circle cx="45" cy="31" r="1.5" fill="#FFF9C4"/>
                    <circle cx="55" cy="31" r="1.5" fill="#FFF9C4"/>
                    <circle cx="65" cy="31" r="1.5" fill="#FFF9C4"/>
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps}>
                    <path d="M30 85 L50 40 L70 85 Z" fill="#CD853F"/>
                    <path d="M50,10 C30,10 25,30 50,50 C75,30 70,10 50,10 Z" fill="#F8BBD0"/>
                    <path d="M50,15 C35,15 30,30 50,45 C70,30 65,15 50,15 Z" fill="#F06292"/>
                    <path d="M50,20 C40,20 35,30 50,40 C65,30 60,20 50,20 Z" fill="#EC407A"/>
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps}>
                    <path d="M15 40 H 85 L 75 70 H 25 Z" fill="#FFD54F"/>
                    <path d="M25 70 H 75 L 80 60 H 20 Z" fill="#FBC02D"/>
                    <path d="M28 60 H 72 V 55 H 28 Z" fill="#E53935"/>
                    <path d="M28 55 H 72 V 50 H 28 Z" fill="#FB8C00"/>
                    <path d="M28 50 H 72 V 45 H 28 Z" fill="#689F38"/>
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <path d="M20 80 H 80 V 50 C 80 40 70 30 60 30 H 40 C 30 30 20 40 20 50 Z" fill="#8D6E63"/>
                    <path d="M22 55 H 78 V 45 H 22 Z" fill="#F5F5F5"/>
                    <path d="M22 55 H 78 C 78 65 70 75 60 75 H 40 C 30 75 22 65 22 55" fill="#D7CCC8" opacity="0.5"/>
                    <path d="M45,20 a5,5 0 1,1 10,0 a5,5 0 1,1 -10,0" fill="#E53935"/>
                </svg>
            );
        case 'Panadería':
            return (
                <svg {...commonProps}>
                    <path d="M20,60 C-10,60 20,20 50,30 C 80,20 110,60 80,60 C 80,80 20,80 20,60 Z" fill="#D2691E"/>
                    <path d="M30 45 L 40 55" stroke="#A1887F" strokeWidth="4" strokeLinecap="round"/>
                    <path d="M45 42 L 55 52" stroke="#A1887F" strokeWidth="4" strokeLinecap="round"/>
                    <path d="M60 45 L 70 55" stroke="#A1887F" strokeWidth="4" strokeLinecap="round"/>
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="45" fill="#4CAF50"/>
                    <path d="M50 10 L 60 35 H 85 L 65 50 L 75 75 L 50 60 L 25 75 L 35 50 L 15 35 H 40 Z" fill="#FFEB3B"/>
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps}>
                    <rect x="15" y="45" width="40" height="40" rx="5" fill="#FFCA28"/>
                    <rect x="22" y="52" width="6" height="26" fill="#FFE082"/>
                    <rect x="32" y="52" width="6" height="26" fill="#FFE082"/>
                    <path d="M50 20 H 85 V 70 H 50 L 60 45 Z" fill="#E53935"/>
                    <path d="M55 25 H 80 V 35 H 55 Z" fill="#FFF"/>
                    <path d="M55 40 H 80 V 50 H 55 Z" fill="#FFEB3B"/>
                    <path d="M55 55 H 80 V 65 H 55 Z" fill="#8D6E63"/>
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <path d="M30 85 H 70 L 65 30 H 35 Z" fill="#81D4FA"/>
                    <rect x="30" y="20" width="40" height="10" fill="#B0BEC5" rx="2" />
                    <path d="M40 75 Q 50 65 60 75" stroke="#FFF" strokeWidth="4" fill="none"/>
                    <path d="M38 65 Q 50 55 62 65" stroke="#FFF" strokeWidth="4" fill="none"/>
                    <path d="M55 20 L 60 10" stroke="#FFF" strokeWidth="4" strokeLinecap="round"/>
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <path d="M15 65 C 40 25, 60 25, 85 65 A 40 40 0 0 1 15 65" fill="#FFB74D"/>
                    <path d="M22 65 C 28 60, 28 60, 34 65 M34 65 C 40 60, 40 60, 46 65 M46 65 C 52 60, 52 60, 58 65 M58 65 C 64 60, 64 60, 70 65 M70 65 C 76 60, 76 60, 82 65" stroke="#A1887F" strokeWidth="3" fill="none" strokeLinecap="round"/>
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <path d="M20 40 C 20 20, 80 20, 80 40 C 90 70, 70 90, 50 85 C 30 90, 10 70, 20 40" fill="#B71C1C"/>
                    <path d="M35 45 C 25 55, 35 75, 50 75 C 65 75, 75 55, 65 45 C 50 30, 50 30, 35 45" fill="#FFF"/>
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <path d="M25 85 L 35 35 H 65 L 75 85 Z" fill="#D32F2F"/>
                    <path d="M27 85 L 37 37 H 63 L 73 85 Z" fill="#E53935"/>
                    <rect x="40" y="20" width="6" height="20" rx="3" fill="#FFEB3B" transform="rotate(-10 43 30)"/>
                    <rect x="48" y="18" width="6" height="22" rx="3" fill="#FFEB3B" transform="rotate(-5 51 29)"/>
                    <rect x="56" y="20" width="6" height="20" rx="3" fill="#FFEB3B" transform="rotate(5 59 30)"/>
                    <rect x="62" y="22" width="6" height="18" rx="3" fill="#FFEB3B" transform="rotate(10 65 31)"/>
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="45" fill="#455A64"/>
                    <g transform="rotate(45 50 50)">
                        <rect x="20" y="46" width="60" height="8" rx="4" fill="#37474F"/>
                        <rect x="20" y="46" width="60" height="8" rx="4" fill="#37474F" transform="rotate(90 50 50)"/>
                    </g>
                    <circle cx="35" cy="35" r="18" fill="#263238"/>
                    <circle cx="35" cy="35" r="14" fill="#FFF"/>
                    <circle cx="35" cy="35" r="7" fill="#FF7043"/>
                    
                    <circle cx="65" cy="65" r="18" fill="#263238"/>
                    <circle cx="65" cy="65" r="14" fill="#FFF"/>
                    <circle cx="65" cy="65" r="7" fill="#66BB6A"/>
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps}>
                    <path d="M15,85 a40,40 0 0,1 70,0 H15z" fill="#FFF"/>
                    <path d="M20,85 a35,35 0 0,1 60,0 H20z" fill="#F5F5F5"/>
                    <path d="M30 65 C 40 55, 60 55, 70 65" stroke="#FFEB3B" strokeWidth="5" fill="none" strokeLinecap="round"/>
                    <path d="M35 70 C 45 60, 55 60, 65 70" stroke="#FBC02D" strokeWidth="5" fill="none" strokeLinecap="round"/>
                    <path d="M40 75 C 48 67, 52 67, 60 75" stroke="#FFEB3B" strokeWidth="5" fill="none" strokeLinecap="round"/>
                    <circle cx="50" cy="50" r="8" fill="#D32F2F"/>
                    <path d="M45 40 L 55 40 L 52 20 Z" fill="#4CAF50"/>
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps}>
                    <rect x="15" y="25" width="70" height="50" rx="8" fill="#AF8768"/>
                    <circle cx="35" cy="45" r="10" fill="#FDD835"/>
                    <circle cx="65" cy="60" r="12" fill="#C62828"/>
                    <rect x="50" y="40" width="12" height="25" fill="#D7CCC8" rx="3" transform="rotate(15 56 52.5)"/>
                    <rect x="30" y="58" width="25" height="10" fill="#4CAF50" rx="3"/>
                </svg>
            );
        case 'Desayunos':
            return (
                <svg {...commonProps}>
                    <path d="M20 75 H 80 V 45 C 80 35 75 30 65 30 H 35 C 25 30 20 35 20 45 Z" fill="#FFF"/>
                    <path d="M25 70 H 75 V 40 H 25 Z" fill="#6D4C41"/>
                    <path d="M78 45 a8,8 0 0,1 8,8 a8,8 0 0,1 -8,8" fill="#FFF" stroke="#BDBDBD" strokeWidth="2"/>
                    <path d="M40 20 Q 50 10 60 20 T 40 20" stroke="#F5F5F5" strokeWidth="4" fill="none"/>
                    <path d="M45 25 Q 50 18 55 25 T 45 25" stroke="#F5F5F5" strokeWidth="3" fill="none"/>
                </svg>
            );
        case 'Vegano':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="45" fill="#4CAF50"/>
                    <path d="M50 15 C 80 25, 85 50, 50 50 C 15 50, 20 25, 50 15 Z" fill="#AED581"/>
                    <path d="M50 50 C 85 50, 80 75, 50 85 C 20 75, 15 50, 50 50 Z" fill="#8BC34A"/>
                    <path d="M50 35 L50 80" stroke="#FFF" strokeWidth="5" strokeLinecap="round"/>
                </svg>
            );
        case 'Sin Tacc':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="45" fill="#81D4FA"/>
                    <path d="M40 20 C 45 40, 45 60, 40 80" stroke="#FBC02D" strokeWidth="8" fill="none" strokeLinecap="round"/>
                    <path d="M38 25 C 43 45, 43 65, 38 75" stroke="#FFE082" strokeWidth="4" fill="none" strokeLinecap="round"/>
                    <path d="M40 20 a10 10 0 0 1 5 5" stroke="#FBC02D" strokeWidth="8" fill="none" strokeLinecap="round"/>
                    <path d="M40 80 a10 10 0 0 0 5 -5" stroke="#FBC02D" strokeWidth="8" fill="none" strokeLinecap="round"/>
                    <line x1="25" y1="75" x2="75" y2="25" stroke="#D32F2F" strokeWidth="10" strokeLinecap="round"/>
                </svg>
            );
        default:
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="45" fill="#BDBDBD" />
                    <g transform="translate(25, 25) scale(0.5)">
                       <Utensils className="w-full h-full text-white" strokeWidth="1.5" />
                    </g>
                </svg>
            );
    }
}
