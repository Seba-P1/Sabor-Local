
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
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#E65100" d="M67.3,83.1c-4.4,2.9-9.8,4.7-15.6,4.8c-1,0-2-0.1-3-0.2c-0.1,0-0.2,0-0.3,0c-0.1,0-0.2,0-0.2,0 c-11.4-0.9-21.1-7.3-25.9-16.8L22,70.5c4.6,8.1,13.1,13.5,22.6,13.5c1.6,0,3.1-0.2,4.6-0.5L67.3,83.1z"/>
                    <path fill="#FFECB3" d="M22.5,70.7l23.1-26.6c-0.1-0.2-0.2-0.3-0.2-0.5c-0.9-4-1-8.1,0-12.1c0.1-0.2,0.1-0.4,0.2-0.6L22,23.3 C14.2,32.2,9.8,44,11.5,56.7C12.1,62.2,16.4,67.6,22.5,70.7z"/>
                    <path fill="#F44336" d="M78.6,23.5L52.9,29c-0.1,0.2-0.2,0.4-0.2,0.6c-1,4-0.9,8.1,0,12.1c0.1,0.2,0.2,0.3,0.2,0.5l26.2,5.5 c4.9-10.2,3.3-22.1-4.1-30.1C76.4,26.2,77.5,24.8,78.6,23.5z"/>
                    <path fill="#FFE082" d="M50.6,11.3L45,34.4c0.1,0.2,0.2,0.3,0.2,0.5c0.9,4,1,8.1,0,12.1c-0.1,0.2-0.1,0.4-0.2,0.6l7.8,20.8 c10.3-2.6,17.8-10.3,20-20.9C81.8,33.1,69.2,16.2,50.6,11.3z"/>
                    <circle fill="#C62828" cx="37.5" cy="40.5" r="5"/>
                    <circle fill="#C62828" cx="62" cy="42.2" r="6"/>
                    <circle fill="#C62828" cx="49.8" cy="63.5" r="4"/>
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#D4A121" d="M75,34c-6.2,0-11.8-1.8-16.5-5H41.5C36.8,33.2,31.2,34,25,34s-11.8-1.8-16.5-5h0 c-0.6,3.2-1,6.5-1,10c0,13.8,11.2,25,25,25s25-11.2,25-25C57.5,39.5,57.1,36.2,56.5,34H75z"/>
                    <path fill="#F57C00" d="M25,34c6.2,0,11.8-1.8,16.5-5h17.1c4.7,3.2,10.3,5,16.5,5c-2.3-5.6-6.4-10.2-11.5-13H36.5C31.4,23.8,27.3,28.4,25,34z"/>
                    <path fill="#C62828" d="M25,64c-8.3,0-15-6.7-15-15c0-1.2,0.2-2.4,0.4-3.5C14.2,51.6,20.2,57,28,59v5H25z"/>
                    <rect x="20" y="52" width="60" height="7" fill="#8D6E63"/>
                    <path fill="#689F38" d="M22,48h56c-0.7-2.6-1.6-5.1-2.9-7.4c-1.3-2.3-3-4.4-4.9-6.1L22,48z"/>
                    <path fill="#FFEE58" d="M22,48h56v-7H22V48z"/>
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps}>
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#D2691E" d="M65.7,85.2L50,57.5L34.3,85.2c4.7,2.8,10.1,4.4,15.7,4.4S61,88,65.7,85.2z"/>
                    <path fill="#F8BBD0" d="M50,10.4c-11.8,0-21.7,7.2-25.8,17.4c-1,2.5-1.6,5.2-1.6,8c0,14.8,12,26.8,26.8,26.8 s26.8-12,26.8-26.8c0-2.8-0.5-5.5-1.5-8C71.7,17.5,61.8,10.4,50,10.4z"/>
                    <path fill="#F06292" d="M50,10.4c-9.5,0-17.7,4.8-22.1,12c-1.8,3-2.9,6.4-2.9,10.1c0,12.2,9.9,22.1,22.1,22.1 c12.2,0,22.1-9.9,22.1-22.1c0-3.7-1.1-7.1-2.9-10.1C67.7,15.1,59.5,10.4,50,10.4z"/>
                    <path fill="#F48FB1" d="M50,10.4c-5.7,0-10.7,2-14.3,5.1c-1.2,1-2.3,2.2-3.2,3.4c-2.3,3.1-3.6,6.8-3.6,10.8 c0,9.9,8.1,18,18,18s18-8.1,18-18c0-4-1.3-7.7-3.6-10.8c-0.9-1.2-2-2.4-3.2-3.4C60.7,12.4,55.7,10.4,50,10.4z"/>
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps}>
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#FFD54F" d="M80 60 H 20 L 25 40 H 75 Z" />
                    <path fill="#FBC02D" d="M75 40 H 25 L 20 30 H 80 Z" />
                    <path fill="#689F38" d="M72 53 H 28 V 47 H 72 V 53 Z"/>
                    <path fill="#E53935" d="M70 47 H 30 V 41 H 70 V 47 Z"/>
                    <path fill="#FB8C00" d="M68 41 H 32 V 35 H 68 V 41 Z"/>
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#8D6E63" d="M25 75 H 75 V 50 C 75 45 70 40 65 40 H 35 C 30 40 25 45 25 50 V 75 Z"/>
                    <path fill="#AFB42B" d="M25 60 H 75 V 55 H 25 Z"/>
                    <path fill="#F48FB1" d="M25 55 H 75 V 50 C 75 45 70 40 65 40 H 35 C 30 40 25 45 25 50 V 55 Z" />
                    <path fill="#E91E63" d="M30 40 A 20 20 0 0 1 70 40 A 20 20 0 0 1 30 40"/>
                    <path fill="#F06292" d="M35 40 A 15 15 0 0 1 65 40 A 15 15 0 0 1 35 40"/>
                    <path fill="#D81B60" d="M50 25 A 5 5 0 0 1 55 30 L 50 30 Z"/>
                </svg>
            );
        case 'Panadería':
            return (
                <svg {...commonProps}>
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#D2691E" d="M78,65c-4.9-1.2-8.5-5.6-8.5-10.8c0-6.1-4.9-11-11-11H41.5c-6.1,0-11,4.9-11,11 c0,5.2-3.6,9.6-8.5,10.8c-2.4,0.6-4.9,0.9-7.5,0.9c0,12.4,10.1,22.5,22.5,22.5h26C80.4,88.4,88,80.8,88,71.3 C84.8,69.2,81.4,66.9,78,65z"/>
                    <path fill="#FFB74D" d="M72.9,35.1c-2.9-4.3-7.5-7.1-12.7-7.1H39.8c-5.2,0-9.8,2.8-12.7,7.1C21.7,40,19.9,46.8,22,53.2 c1.1,3.4,3.2,6.3,6,8.4V59c0-6.1,4.9-11,11-11h18c6.1,0,11,4.9,11,11v2.6c2.8-2.1,4.9-5,6-8.4C79.1,46.8,78.3,40,72.9,35.1z"/>
                    <path fill="#FFE0B2" d="M36,48c-3.3,0-6-2.7-6-6s2.7-6,6-6h28c3.3,0,6,2.7,6,6s-2.7,6-6,6H36z"/>
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <path fill="#4CAF50" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#FFEB3B" d="M50 10 L 60 35 H 85 L 65 50 L 75 75 L 50 60 L 25 75 L 35 50 L 15 35 H 40 Z"/>
                    <path fill="#FFF" d="M50,54c-7.7,0-14-6.3-14-14s6.3-14,14-14s14,6.3,14,14S57.7,54,50,54z M50,30 c-5.5,0-10,4.5-10,10s4.5,10,10,10s10-4.5,10-10S55.5,30,50,30z"/>
                    <circle cx="45" cy="35" r="3" fill="#FFF"/>
                    <circle cx="55" cy="45" r="3" fill="#FFF"/>
                    <line x1="43" y1="47" x2="57" y2="33" stroke="#FFF" strokeWidth="4"/>
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps}>
                    <path fill="#2196F3" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#FFCA28" d="M35 75 H 20 l 5 -15 H 40 z"/>
                    <path fill="#FFF" d="M22 60 L 25 40 h 3 l -3 20z M28 60 L 31 40 h 3 l -3 20z M34 60 L 37 40 h 3 l -3 20z" />
                    <path fill="#B71C1C" d="M68 60 v 15 H 48 V 60 H 68 M 73 55 H 43 v 25 h 30 V 55 Z"/>
                    <path fill="#fff" d="M48 60 h 20 v -5 h -20 z"/>
                    <path fill="#FFEB3B" d="M48 55 h 20 v -5 h -20 z"/>
                    <path fill="#6D4C41" d="M48 50 h 20 v -5 h -20 z"/>
                    <path fill="#D7CCC8" d="M48 45 h 20 v -5 h -20 z"/>
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <path fill="#F44336" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#E57373" d="M30 85 H 70 L 65 30 H 35 Z"/>
                    <rect x="30" y="20" width="40" height="10" fill="#fff" rx="2" />
                    <path fill="#FFF176" d="M35 80 H 65 V 50 H 35 Z" />
                    <path fill="#FFF59D" d="M35 65 H 65 V 50 H 35 Z" />
                    <path d="M55 20 L 60 10" stroke="#fff" strokeWidth="4" strokeLinecap="round"/>
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#FFB74D" d="M20 65 C 40 35, 60 35, 80 65 L 20 65 Z"/>
                    <path fill="#FB8C00" d="M20 65 C 30 50, 40 45, 50 45 C 60 45, 70 50, 80 65 L 20 65 Z"/>
                    <path d="M22 65 C 28 60, 28 60, 34 65" stroke="#A1887F" strokeWidth="3" fill="none" strokeLinecap="round"/>
                    <path d="M34 65 C 40 60, 40 60, 46 65" stroke="#A1887F" strokeWidth="3" fill="none" strokeLinecap="round"/>
                    <path d="M46 65 C 52 60, 52 60, 58 65" stroke="#A1887F" strokeWidth="3" fill="none" strokeLinecap="round"/>
                    <path d="M58 65 C 64 60, 64 60, 70 65" stroke="#A1887F" strokeWidth="3" fill="none" strokeLinecap="round"/>
                    <path d="M70 65 C 76 60, 76 60, 78 65" stroke="#A1887F" strokeWidth="3" fill="none" strokeLinecap="round"/>
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <path fill="#B71C1C" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#FFCDD2" d="M50 25 C 25 30, 25 70, 50 75 C 75 70, 75 30, 50 25 Z"/>
                    <path fill="#EF9A9A" d="M50 30 C 30 35, 30 65, 50 70 C 70 65, 70 35, 50 30 Z"/>
                    <path fill="#E57373" d="M50 35 C 35 40, 35 60, 50 65 C 65 60, 65 40, 50 35 Z"/>
                    <path fill="#FFF" d="M50 42 C 40 45, 40 55, 50 58 C 60 55, 60 45, 50 42 Z"/>
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#D32F2F" d="M30 80 L 40 40 H 60 L 70 80 Z"/>
                    <path fill="#E53935" d="M32 80 L 42 42 H 58 L 68 80 Z"/>
                    <path fill="#FFEB3B" stroke="#FBC02D" strokeWidth="2" d="M42 45 L 45 25 h 4 l -3 20 z"/>
                    <path fill="#FFEB3B" stroke="#FBC02D" strokeWidth="2" d="M48 45 L 50 30 h 4 l -2 15 z"/>
                    <path fill="#FFEB3B" stroke="#FBC02D" strokeWidth="2" d="M54 45 L 55 25 h 4 l -1 20 z"/>
                    <path fill="#FFEB3B" stroke="#FBC02D" strokeWidth="2" d="M60 45 L 58 30 h 4 l 2 15 z"/>
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps}>
                    <path fill="#3F51B5" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <circle cx="35" cy="45" r="20" fill="#263238"/>
                    <circle cx="35" cy="45" r="16" fill="#FFF"/>
                    <circle cx="35" cy="45" r="8" fill="#FF7043"/>
                    <path fill="#4CAF50" d="M35 37 A 8 8 0 0 0 27 45 A 8 8 0 0 0 35 53 Z"/>
                    <circle cx="65" cy="65" r="20" fill="#263238"/>
                    <circle cx="65"cy="65" r="16" fill="#FFF"/>
                    <circle cx="65" cy="65" r="8" fill="#66BB6A"/>
                    <path fill="#FFA726" d="M65 57 A 8 8 0 0 0 57 65 A 8 8 0 0 0 65 73 Z"/>
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps}>
                    <path fill="#FFC107" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#FFF" d="M20,80 a30,30 0 0,1 60,0 H20z"/>
                    <path fill="#F44336" d="M25,80 a25,25 0 0,1 50,0 H25z"/>
                    <path fill="#FFEB3B" stroke="#FBC02D" strokeWidth="3" d="M30 60 C 40 50, 60 50, 70 60"/>
                    <path fill="#FFEB3B" stroke="#FBC02D" strokeWidth="3" d="M35 65 C 45 55, 55 55, 65 65"/>
                    <path fill="#FFEB3B" stroke="#FBC02D" strokeWidth="3" d="M40 70 C 48 62, 52 62, 60 70"/>
                    <path fill="#FFEB3B" stroke="#FBC02D" strokeWidth="3" d="M45 75 C 50 70, 50 70, 55 75"/>
                    <path fill="#4CAF50" d="M48 45 h4 v -10 h -4z m -8 -5 h 20 v 4 h -20z"/>
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps}>
                    <path fill="#607D8B" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#AF8768" d="M15 75 H 85 L 80 35 H 20 Z"/>
                    <path fill="#C7A689" d="M20 35 H 80 L 75 25 H 25 Z"/>
                    <circle cx="35" cy="50" r="8" fill="#FDD835"/>
                    <circle cx="65" cy="60" r="10" fill="#C62828"/>
                    <rect x="50" y="45" width="12" height="20" fill="#D7CCC8" rx="3"/>
                    <path d="M70 40 L 75 30" stroke="#000" strokeOpacity="0.2" strokeWidth="2"/>
                </svg>
            );
        case 'Desayunos':
            return (
                 <svg {...commonProps}>
                    <path fill="#FF9800" d="M50,95C25.2,95,5,74.8,5,50S25.2,5,50,5s45,20.2,45,45S74.8,95,50,95z"/>
                    <path fill="#fff" d="M25 75 H 75 V 50 C 75 40, 70 35, 60 35 H 40 C 30 35, 25 40, 25 50 Z"/>
                    <path fill="#6D4C41" d="M30 65 H 70 V 50 H 30 Z"/>
                    <path fill="#8D6E63" d="M30 60 H 70 V 50 H 30 Z"/>
                    <path d="M75 50 a5,5 0 0,1 5,5 a5,5 0 0,1 -5,5" fill="#fff" stroke="#D32F2F" strokeWidth="2"/>
                </svg>
            );
        default:
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="45" fill="#9E9E9E" />
                    <g transform="translate(25, 25) scale(0.5)">
                       <Utensils className="w-full h-full text-white" strokeWidth="1.5" />
                    </g>
                </svg>
            );
    }
}
