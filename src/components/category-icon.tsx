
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
                    <g transform="translate(15, 20) scale(0.7)">
                      <path fill="#FFF" d="M84.7,6.8L15.3,55.8c-2.9,2.1-4.3,5.8-3.4,9.2l10.3,38.2c0.9,3.4,4.2,5.7,7.6,5.7c1,0,2-0.2,3-0.6L81.9,82 c3.4-1.3,5.7-4.4,5.7-8.1V14.5C87.6,10.5,86.6,8,84.7,6.8z M40.6,40.1c-5.5,0-10-4.5-10-10s4.5-10,10-10s10,4.5,10,10S46.1,40.1,40.6,40.1z M66.3,61.9c-5.5,0-10-4.5-10-10s4.5-10,10-10s10,4.5,10,10S71.8,61.9,66.3,61.9z"/>
                    </g>
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF9800"/>
                    <g fill="#FFF" transform="translate(25, 25) scale(0.5)">
                        <path d="M75,35.833H25c-5.521,0-10,4.479-10,10V50h70v-4.167C85,40.312,80.521,35.833,75,35.833z"/>
                        <rect y="55" width="100" height="12.5"/>
                        <path d="M15,72.5h70v4.167c0,5.521-4.479,10-10,10H25c-5.521,0-10-4.479-10-10V72.5z"/>
                        <path fill="#9CCC65" d="M15 50h70v5H15z"/>
                        <path fill="#FDD835" d="M15 55h70v5H15z" transform="translate(0, -2.5)"/>
                    </g>
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#E91E63"/>
                     <g fill="#FFF" transform="translate(25, 15) scale(0.7)">
                        <path d="M50.001,0C35.72,0,24.509,11.21,24.509,25.491c0,8.471,4.172,15.943,10.638,20.461L50,70l14.853-24.048 c6.466-4.518,10.638-11.99,10.638-20.461C75.491,11.21,64.281,0,50.001,0z"/>
                    </g>
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50"/>
                    <g fill="#FFF" transform="translate(15, 25) scale(0.7)">
                        <path d="M85,25H15L50,60L85,25z" />
                        <path d="M11.5,30h77L50,62.5L11.5,30z" transform="translate(0, 5)" fill="#FFC107" />
                        <path d="M11.5,30h77L50,62.5L11.5,30z" transform="translate(0, 10)" fill="#F44336" />
                        <path d="M15,35H5L50,70l45-35H15z" transform="translate(0, 15)"/>
                    </g>
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#673AB7"/>
                    <g transform="translate(25, 20) scale(0.6)">
                        <path fill="#FFF" d="M60,80H40c-2.76,0-5-2.24-5-5V45h30v30C65,77.76,62.76,80,60,80z"/>
                        <path fill="#FFF" d="M70,40H30c-2.76,0-5-2.24-5-5s2.24-5,5-5h40c2.76,0,5,2.24,5,5S72.76,40,70,40z"/>
                        <path fill="#FFF" d="M50,25c-8.28,0-15-6.72-15-15h30C65,18.28,58.28,25,50,25z"/>
                        <circle fill="#F44336" cx="50" cy="7" r="7"/>
                    </g>
                </svg>
            );
        case 'Panadería':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#795548"/>
                    <g fill="#FFF" transform="translate(15, 25) scale(0.7)">
                        <path d="M 85,65 C 85,50 70,40 50,40 C 30,40 15,50 15,65 L 85,65 Z" />
                        <path d="M 40,45 L 60,60" stroke="#795548" stroke-width="4" stroke-linecap="round" />
                        <path d="M 50,42 L 70,57" stroke="#795548" stroke-width="4" stroke-linecap="round" />
                        <path d="M 30,50 L 50,65" stroke="#795548" stroke-width="4" stroke-linecap="round" />
                    </g>
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#2196F3"/>
                    <g fill="#FFF" transform="translate(20, 20) scale(0.6)">
                        <path d="M85.71,42.86l-20-20a5,5,0,0,0-7.07,0l-42.14,42.14a5,5,0,0,0,0,7.07l20,20a5,5,0,0,0,7.07,0l42.14-42.14A5,5,0,0,0,85.71,42.86ZM25,30a5,5,0,1,1,5-5A5,5,0,0,1,25,30Z"/>
                        <path d="M5,15H40a5,5,0,0,0,0-10H5a5,5,0,0,0,0,10Z"/>
                    </g>
                </svg>
            );
        case 'Combos':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF5722"/>
                    <g fill="#FFF" transform="translate(20, 25) scale(0.55)">
                        <path d="M20,70V30h20v40c0,5.52-4.48,10-10,10S20,75.52,20,70z"/>
                        <rect x="15" y="20" width="30" height="5" rx="2.5"/>
                        <rect x="55" y="55" width="40" height="8" rx="2" />
                        <rect x="55" y="45" width="40" height="8" rx="2" fill="#9CCC65"/>
                        <path d="M95,40v-5H55v5c0,5.52,4.48,10,10,10h20C90.52,50,95,45.52,95,40z"/>
                        <path d="M85,35h-20c-5.52,0-10-4.48-10-10v-5h40v5C95,30.52,90.52,35,85,35z"/>
                    </g>
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#00BCD4"/>
                    <g fill="#FFF" transform="translate(30, 15) scale(0.65)">
                        <path d="M10,80h40L60,10H0L10,80z"/>
                        <rect x="-10" y="0" width="70" height="10" rx="5"/>
                        <path d="M25,15 v-10 h5 v10" stroke="#00BCD4" stroke-width="4" stroke-linecap="round"/>
                    </g>
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FFC107"/>
                    <g fill="#FFF" transform="translate(15,25) scale(0.7)">
                      <path d="M 85,50 A 35,35 0 0,0 15,50 L 85,50 Z"/>
                      <path d="M 18,50 C 23,40 28,40 33,50" stroke="#FFC107" stroke-width="5" fill="none" stroke-linecap="round"/>
                      <path d="M 33,50 C 38,40 43,40 48,50" stroke="#FFC107" stroke-width="5" fill="none" stroke-linecap="round"/>
                      <path d="M 48,50 C 53,40 58,40 63,50" stroke="#FFC107" stroke-width="5" fill="none" stroke-linecap="round"/>
                      <path d="M 63,50 C 68,40 73,40 78,50" stroke="#FFC107" stroke-width="5" fill="none" stroke-linecap="round"/>
                    </g>
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#B71C1C"/>
                     <g transform="translate(20,20) scale(0.6)">
                        <path fill="#FFFFFF" d="M72.2,28.4C68.4,18.9,59.3,10,50,10c-5.8,0-12.2,2.8-17,7.1l-4-3.9c-1.6-1.6-4.1-1.6-5.7,0l-4,4 C17.8,20.1,17,23.5,18,26.4l7.1,20.3c-1.5,1.2-2.8,2.5-4,4c-3.9,4.6-5.1,10.6-3.4,16.2l0.2,0.6c1.1,3.4,4.1,5.9,7.6,6.2l0.8,0 c5.6,0,10.9-3.2,13.6-8.2c1.9-3.5,2.4-7.5,1.3-11.3L50.4,36c0.5-0.1,0.9-0.2,1.4-0.4c9.1-3,16.3-11.4,18.6-20.7L72.2,28.4z M32.5,70 c-2.8,0-5-2.2-5-5s2.2-5,5-5s5,2.2,5,5S35.3,70,32.5,70z"/>
                     </g>
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#D32F2F"/>
                    <g transform="translate(25,15) scale(0.7)">
                      <path fill="#FFF" d="M15 85h50L75 35H5L15 85z"/>
                      <rect x="25" y="5" width="8" height="35" rx="4" fill="#FFEB3B" transform="rotate(-10 29 22.5)" />
                      <rect x="35" y="5" width="8" height="40" rx="4" fill="#FFEB3B" />
                      <rect x="47" y="5" width="8" height="30" rx="4" fill="#FFEB3B" transform="rotate(5 51 20)" />
                      <rect x="55" y="5" width="8" height="38" rx="4" fill="#FFEB3B" transform="rotate(10 59 24)" />
                    </g>
                </svg>
            );
        case 'Sushi':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#333"/>
                    <g transform="translate(18,25) scale(0.65)">
                        <circle cx="30" cy="30" r="20" fill="#FFF"/>
                        <circle cx="30" cy="30" r="8" fill="#F44336"/>
                        <circle cx="70" cy="60" r="20" fill="#FFF"/>
                        <circle cx="70" cy="60" r="8" fill="#4CAF50"/>
                    </g>
                </svg>
            );
        case 'Pastas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#8BC34A"/>
                     <g transform="translate(15,20) scale(0.7)">
                        <path fill="#FFF" d="M50,80 C22.4,80 0,65 0,45 C0,25 22.4,10 50,10 C77.6,10 100,25 100,45 C100,65 77.6,80 50,80z" />
                        <path stroke-width="5" stroke-linecap="round" stroke="#FFEB3B" fill="none" d="M25 45 C 35 25, 65 25, 75 45" />
                        <path stroke-width="5" stroke-linecap="round" stroke="#FFEB3B" fill="none" d="M28 55 C 38 35, 62 35, 72 55" />
                        <path stroke-width="5" stroke-linecap="round" stroke="#FFEB3B" fill="none" d="M35 65 C 45 45, 55 45, 65 65" />
                        <circle cx="50" cy="25" r="7" fill="#F44336"/>
                    </g>
                </svg>
            );
        case 'Picadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#A1887F"/>
                    <g fill="#FFF" transform="translate(15, 20) scale(0.7)">
                        <rect x="0" y="20" width="100" height="60" rx="5"/>
                        <g fill="#A1887F">
                            <circle cx="25" cy="40" r="10"/>
                            <circle cx="70" cy="65" r="12" />
                            <rect x="45" y="28" width="40" height="15" rx="5"/>
                            <rect x="15" y="60" width="35" height="15" rx="5"/>
                        </g>
                    </g>
                </svg>
            );
        case 'Desayunos':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#3F51B5"/>
                    <g transform="translate(20,20) scale(0.6)">
                        <path fill="#FFF" d="M80,25H20c-8.2,0-15,6.8-15,15v20c0,8.2,6.8,15,15,15h40c8.2,0,15-6.8,15-15v-5h5c5.5,0,10-4.5,10-10V40 C95,31.7,88.3,25,80,25z"/>
                        <path fill="#3F51B5" fill-opacity="0.5" d="M30 15 c 0 -5 5 -5 5 -5 s 5 0 5 5" />
                        <path fill="#3F51B5" fill-opacity="0.5" d="M45 15 c 0 -5 5 -5 5 -5 s 5 0 5 5" />
                    </g>
                </svg>
            );
        case 'Vegano':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50"/>
                    <g transform="translate(20,20) scale(0.6)" fill="#FFF">
                        <path d="M73.5,20.8C70.3,10.4,60.6,3,50,3C39.4,3,29.7,10.4,26.5,20.8l-15.1,5.5c-4.9,1.8-7.7,6.8-6.6,11.9l11,30.1 c1.2,3.2,4.1,5.3,7.5,5.3h53.4c3.4,0,6.3-2.1,7.5-5.3l11-30.1c1.2-5.1-1.6-10.1-6.6-11.9L73.5,20.8z M72.8,61.5H27.2L20.4,42 h59.2L72.8,61.5z"/>
                        <circle cx="50" cy="85" r="12" />
                    </g>
                </svg>
            );
        case 'Sin Tacc':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#03A9F4"/>
                    <g transform="translate(20,20) scale(0.6)" fill="#FFF">
                        <path d="M50,9A41,41,0,1,0,91,50,41,41,0,0,0,50,9Zm0,74A33,33,0,1,1,83,50,33,33,0,0,1,50,83Z"/>
                        <path d="M55.8,21.5c-6-1.1-11.2,1.2-15.3,4.4l4.5,6.3A12.8,12.8,0,0,1,54.4,29a14.3,14.3,0,0,1,4.9,1,13,13,0,0,1,4.2,2.8,11.3,11.3,0,0,1,2.8,4.2,10.4,10.4,0,0,1,1,4.8,10.7,10.7,0,0,1-1.7,5.9,11.5,11.5,0,0,1-4.7,4.6,14.2,14.2,0,0,1-6.8,2.3,12.4,12.4,0,0,1-7.2-2.3,15.7,15.7,0,0,1-5.3-6.2l-5.6,4.5a21.7,21.7,0,0,0,7.9,8.5,19.3,19.3,0,0,0,10.8,3.5,19.8,19.8,0,0,0,15.1-6.1,17.4,17.4,0,0,0,6-14.4A17.9,17.9,0,0,0,55.8,21.5Z"/>
                        <path d="M21.5,80.5,80.5,21.5l-6-5L15.5,74.5Z"/>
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

    