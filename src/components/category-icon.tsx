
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
                    <path fill="#FFF" d="M50 15L33.34 75h33.32L50 15zm-1.78 37.5a4.5 4.5 0 110-9 4.5 4.5 0 010 9zm9.56-14.9a4.5 4.5 0 110-9 4.5 4.5 0 010 9zm-19.12-1.6a4.5 4.5 0 110-9 4.5 4.5 0 010 9z"/>
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF9800"/>
                    <g fill="#FFF">
                        <path d="M25 40h50a5 5 0 00-5-5H30a5 5 0 00-5 5z"/>
                        <rect x="25" y="43" width="50" height="8" rx="4"/>
                        <rect x="25" y="54" width="50" height="5" rx="2.5" fillOpacity="0.8"/>
                        <path d="M25 62h50a5 5 0 015 5H20a5 5 0 015-5z"/>
                    </g>
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#E91E63"/>
                    <g fill="#FFF">
                        <path d="M42 80l8-35 8 35-16-1.5z"/>
                        <path d="M50 20c-11 0-15 12-15 25h30c0-13-4-25-15-25z"/>
                    </g>
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50"/>
                    <g fill="#FFF">
                        <path d="M20 40h60l-5 30H25L20 40z"/>
                        <path d="M22 45h56v5H22z" fillOpacity="0.8"/>
                        <path d="M23 55h54v5H23z" fillOpacity="0.8"/>
                    </g>
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#673AB7"/>
                    <g fill="#FFF">
                        <path d="M30 75h40v-5H30v5zM35 38h30v35H35V38z"/>
                        <path d="M30 38c0-8 10-13 20-13s20 5 20 13H30z"/>
                        <circle cx="50" cy="22" r="5"/>
                    </g>
                </svg>
            );
        case 'Panadería':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#795548"/>
                    <path fill="#FFF" d="M25 65c-5-15 5-25 25-25s30 10 25 25c-2.5 7.5-47.5 7.5-50 0z"/>
                    <path fill="#FFF" fillOpacity="0.7" d="M28 65c-4-12 4-20 22-20s26 8 22 20c-2 6-44 6-44 0z"/>
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#2196F3"/>
                    <path fill="#FFF" d="M67.94 36.32L54.6 32.06l-4.26-13.32a2.5 2.5 0 00-4.68 0l-4.26 13.32-13.32 4.26a2.5 2.5 0 000 4.68l13.32 4.26 4.26 13.32a2.5 2.5 0 004.68 0l4.26-13.32 13.32-4.26a2.5 2.5 0 000-4.68z"/>
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF5722"/>
                    <g fill="#FFF">
                        <rect x="22" y="30" width="30" height="4" rx="2"/>
                        <rect x="22" y="37" width="30" height="5" rx="2.5"/>
                        <rect x="22" y="45" width="30" height="3" rx="1.5" fillOpacity="0.8"/>
                        <rect x="22" y="51" width="30" height="4" rx="2"/>
                        <rect x="58" y="30" width="20" height="30" rx="4"/>
                        <rect x="65" y="25" width="6" height="10" rx="3"/>
                    </g>
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#00BCD4"/>
                    <g fill="#FFF">
                        <path d="M30 25h40v10H30z"/>
                        <path d="M35 40h30l-5 40H40L35 40z"/>
                        <path d="M60 25L70 15" stroke="#FFF" strokeWidth="5" strokeLinecap="round"/>
                    </g>
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FFC107"/>
                    <path fill="#FFF" d="M25 65 A 30 30 0 0 1 75 65"/>
                    <path fill="none" stroke="#FFF" strokeWidth="3" strokeLinecap="round" d="M28 65c5-5 5-5 10 0 m5-5c5-5 5-5 10 0 m5-5c5-5 5-5 10 0 m5-5c5-5 5-5 10 0" strokeOpacity="0.8"/>
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#B71C1C"/>
                     <path d="M 30,70 C 15,65 20,30 35,30 C 50,30 55,45 60,45 C 75,45 80,60 70,70 C 60,80 40,80 30,70 Z" fill="#FFF"/>
                     <circle cx="50" cy="55" r="8" fill="#B71C1C" fillOpacity="0.5"/>
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#D32F2F"/>
                    <path fill="#FFF" d="M30 80L40 40h20l10 40z"/>
                    <g stroke="#D32F2F" strokeWidth="4" strokeLinecap="round">
                        <path d="M45 25v15 M55 25v15 M50 28v12"/>
                    </g>
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#333"/>
                    <g fill="#FFF">
                        <circle cx="50" cy="50" r="25"/>
                        <circle cx="50" cy="50" r="12" fill="#333"/>
                        <rect x="20" y="48" width="60" height="4" rx="2" transform="rotate(45 50 50)"/>
                        <rect x="20" y="48" width="60" height="4" rx="2" transform="rotate(-45 50 50)"/>
                    </g>
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#8BC34A"/>
                    <path fill="#FFF" d="M20 70h60v10H20z"/>
                    <path fill="none" stroke="#FFF" strokeWidth="5" strokeLinecap="round" d="M30 40v30m10-30v30m10-30v30m10-30v30m10-30v30"/>
                    <circle cx="50" cy="55" r="5" fill="#8BC34A" fillOpacity="0.7"/>
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#A1887F"/>
                    <g fill="#FFF">
                        <rect x="20" y="30" width="60" height="40" rx="5"/>
                        <g fill="#A1887F" fillOpacity="0.7">
                            <circle cx="35" cy="45" r="7"/>
                            <circle cx="60" cy="60" r="5"/>
                            <rect x="45" y="38" width="20" height="10" rx="3"/>
                        </g>
                    </g>
                </svg>
            );
        case 'Desayunos':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#3F51B5"/>
                    <g fill="#FFF">
                        <path d="M25 40h40a10 10 0 0110 10v20a10 10 0 01-10 10H25V40z"/>
                        <path d="M75 55h10v10H75z" fillOpacity="0.8"/>
                    </g>
                </svg>
            );
        case 'Vegano':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50"/>
                    <path fill="#FFF" d="M50 20C20 35 30 70 50 80c20-10 30-45 0-60z"/>
                    <path fill="#4CAF50" fillOpacity="0.5" d="M50 25C30 40 35 65 50 75c15-10 20-35 0-50z"/>
                </svg>
            );
        case 'Sin Tacc':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#03A9F4"/>
                    <g fill="#FFF">
                        <path d="M40 20 c 15 20 5 50 -5 60 s -15 -20 -5 -40 s 15 -30 10 -20z"/>
                        <path d="M25 75L75 25" stroke="#FFF" strokeWidth="8" strokeLinecap="round"/>
                    </g>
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
