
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
                    <g transform="translate(18, 15) scale(0.65)">
                        <path fill="#FFC107" d="M99.3,24.2l-39.6,4.6c-0.6,0.1-1.2,0.1-1.8,0.1c-13.8,0-25-11.2-25-25c0-0.4,0-0.9,0.1-1.3L42.2,0L0,42.2 l2.5,47.1C4.4,95.6,9.4,100,15.1,100h0.2c4.4,0,8.4-2.8,10-6.9l8.6-21.7c1.4-3.5,4.3-6.1,7.9-6.9l36.5-8.5 c3.6-0.8,6.3-4,6.3-7.7V29.5C84.5,26.8,82.4,24.6,79.8,24.3L99.3,24.2z"/>
                        <circle fill="#D32F2F" cx="65" cy="15" r="7"/>
                        <circle fill="#4CAF50" cx="75" cy="40" r="5"/>
                        <circle fill="#333" cx="45" cy="45" r="4"/>
                        <path fill="#FFF" d="M57.8,3.3C57.5,1.4,55.9,0,54,0c-0.1,0-0.1,0-0.2,0c-13.8,0-25,11.2-25,25c0,0.6,0,1.1,0.1,1.7l-4.1,36.5 C24,66,26.2,68,28.8,68c2.3,0,4.3-1.6,4.8-3.8l3.7-16.5c0,0,0,0,0,0c0.1-0.3,0.2-0.6,0.2-0.9c0-5.5,4.5-10,10-10 c0.2,0,0.3,0,0.5,0l16.5-3.7C67.4,32.4,69,30.1,68.4,27.5L57.8,3.3z"/>
                    </g>
                </svg>
            );
        case 'Hamburguesas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FF9800"/>
                    <g fill="#FFF" transform="translate(25, 25) scale(0.5)">
                        <path d="M75.3,23.4C70.8,15.9,61.1,11,50,11S29.2,15.9,24.7,23.4C17.5,24.6,12,30.5,12,37.5v5h76v-5 C88,30.5,82.5,24.6,75.3,23.4z"/>
                        <rect y="47.5" width="100" height="12.5" fill="#795548"/>
                        <rect y="42.5" width="100" height="5" fill="#FFC107"/>
                        <rect y="37.5" width="100" height="5" fill="#8BC34A"/>
                        <path d="M12,60h76v7.5c0,7-5.5,12.9-12.7,14.1C70.8,84.1,61.1,89,50,89s-20.8-4.9-25.3-12.5 C17.5,79.4,12,74.5,12,67.5V60z"/>
                    </g>
                </svg>
            );
        case 'Helados':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#E91E63"/>
                    <g transform="translate(30, 12) scale(0.8)">
                        <path fill="#FFF" d="m16,52.4c-1.5-1-2.9-2.2-4.1-3.6L0,63.9V100h50V71.2L16,52.4z"/>
                        <path fill="#FFF" d="M44.7,0C34.9,0,26.8,5.7,21.8,14.2c-2.4,4.1-3.8,8.8-3.8,13.8c0,14.9,12.1,27,27,27s27-12.1,27-27 C72,13.3,59.6,0,44.7,0z"/>
                    </g>
                </svg>
            );
        case 'Sándwiches':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50"/>
                    <g transform="translate(18, 25) scale(0.7)">
                      <path fill="#FFF" d="M85.3,20H9.7C6,20,3,23,3,26.7v5.8h89V26.7C92,23,89,20,85.3,20z"/>
                      <path fill="#FFF" d="M3,67.5V37.2h89v30.2c0,3.7-3,6.7-6.7,6.7H9.7C6,74.2,3,71.2,3,67.5z"/>
                      <g>
                        <rect x="3" y="36.2" fill="#8BC34A" width="89" height="10"/>
                        <rect x="3" y="45.2" fill="#F44336" width="89" height="10"/>
                        <rect x="3" y="54.2" fill="#FFC107" width="89" height="10"/>
                      </g>
                    </g>
                </svg>
            );
        case 'Postres':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#673AB7"/>
                    <g transform="translate(15, 20) scale(0.65)">
                        <path fill="#FFF" d="M96.7,33.4c-3.5-3.1-8.3-3.7-12.4-1.5L50,13.1L15.7,31.9c-4.1-2.2-9-1.5-12.4,1.5C-2.3,38.9-0.8,47,4.8,50.8 L50,77.6l45.2-26.8C100.8,47,102.3,38.9,96.7,33.4z"/>
                        <path fill="rgba(255,255,255,0.7)" d="M50,77.6V13.1l34.3,18.8c-0.2,0.1-0.4,0.2-0.5,0.3L50,51.8v22.2L4.8,50.8 c3.2-2.3,3.9-6.8,1.6-10l0,0L50,77.6z"/>
                        <path fill="#F44336" d="M72.5,0C66.7,0,62,4.7,62,10.5S66.7,21,72.5,21S83,16.3,83,10.5S78.3,0,72.5,0z"/>
                    </g>
                </svg>
            );
        case 'Panadería':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#795548"/>
                    <g fill="#FFF" transform="translate(15, 25) scale(0.7)">
                        <path d="M81.5,60.8C92.2,55.4,100,45.4,100,33.9C100,15.2,82.3,0,61.7,0S23.3,15.2,23.3,33.9c0,11.5,7.8,21.5,18.5,26.9 C16.5,61.5,0,63.1,0,70.1c0,5.5,22.4,10,50,10s50-4.5,50-10C100,63.1,83.5,61.5,81.5,60.8z M61.7,57.1c-6.2,0-11.7-5.3-11.7-11.7 s5.2-11.7,11.7-11.7s11.7,5.3,11.7,11.7S67.9,57.1,61.7,57.1z"/>
                    </g>
                </svg>
            );
        case 'Promociones':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#2196F3"/>
                    <g fill="#FFF" transform="translate(20, 20) scale(0.6)">
                        <path d="M90,0H10C4.5,0,0,4.5,0,10v45l15-10h75c5.5,0,10-4.5,10-10V10C100,4.5,95.5,0,90,0z"/>
                        <circle cx="30" cy="22.5" r="7.5"/>
                        <circle cx="50" cy="22.5" r="7.5"/>
                        <circle cx="70" cy="22.5" r="7.5"/>
                        <path d="M35,60H10c-5.5,0-10,4.5-10,10v20c0,5.5,4.5,10,10,10h25c5.5,0,10-4.5,10-10V70C45,64.5,40.5,60,35,60z M22.5,87.5 c-4.1,0-7.5-3.4-7.5-7.5s3.4-7.5,7.5-7.5s7.5,3.4,7.5,7.5S26.6,87.5,22.5,87.5z"/>
                        <path d="M90,60H65c-5.5,0-10,4.5-10,10v20c0,5.5,4.5,10,10,10h25c5.5,0,10-4.5,10-10V70C100,64.5,95.5,60,90,60z M77.5,87.5 c-4.1,0-7.5-3.4-7.5-7.5s3.4-7.5,7.5-7.5s7.5,3.4,7.5,7.5S81.6,87.5,77.5,87.5z"/>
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
                        <rect x="55" y="45" width="40" height="8" rx="2" />
                        <path d="M95,40v-5H55v5c0,5.52,4.48,10,10,10h20C90.52,50,95,45.52,95,40z"/>
                        <path d="M85,35h-20c-5.52,0-10-4.48-10-10v-5h40v5C95,30.52,90.52,35,85,35z"/>
                    </g>
                </svg>
            );
        case 'Bebidas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#00BCD4"/>
                    <g transform="translate(25, 10) scale(0.75)">
                      <path fill="#FFF" d="M10,100h80c5.5,0,10-4.5,10-10V10c0-5.5-4.5-10-10-10H10C4.5,0,0,4.5,0,10v80C0,95.5,4.5,100,10,100z M50,12 c-5.5,0-10,4.5-10,10s4.5,10,10,10s10-4.5,10-10S55.5,12,50,12z M50,88c-16.6,0-30-13.4-30-30s13.4-30,30-30s30,13.4,30,30 S66.6,88,50,88z"/>
                      <path fill="#00BCD4" d="M50,38c-11,0-20,9-20,20s9,20,20,20s20-9,20-20S61,38,50,38z"/>
                    </g>
                </svg>
            );
        case 'Empanadas':
             return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#FFC107"/>
                    <g fill="#FFF" transform="translate(15,25) scale(0.7)">
                      <path d="M85,50C85,27.9,67.1,10,45,10S5,27.9,5,50H85z"/>
                      <path d="M11,50c1.1-5,4.3-5.6,7.5-3.1s4.3,6.2,7.5,3.1s4.3-5.6,7.5-3.1s4.3,6.2,7.5,3.1s4.3-5.6,7.5-3.1 s4.3,6.2,7.5,3.1s4.3-5.6,7.5-3.1s4.3,6.2,7.5,3.1" stroke="#FFC107" stroke-width="4" fill="none" stroke-linecap="round"/>
                    </g>
                </svg>
            );
        case 'Carnes':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#B71C1C"/>
                     <g transform="translate(15, 15) scale(0.7)">
                        <path fill="#FFF" d="M85.7,67.5c-5.8-1.3-11.9,1.6-14.2,6.9c-2.4,5.4-8.1,8.6-13.8,7.4c-8.5-1.8-13.5-10.3-11-18.4 c1.6-5.2,6.3-8.8,11.6-9.1V10C58.3,4.5,53.8,0,48.3,0S38.3,4.5,38.3,10v44.3c-5.8,1.3-9.8,6.6-8.7,12.5c1.4,7.8,8.5,13.3,16,12.1 c8-1.3,13.4-9,11.7-16.8c-0.8-3.7-3.5-6.7-6.9-7.8V35.4c2.8-1,5-3.4,5.8-6.5c1.1-4.2-1.1-8.5-5.2-10.4c-4.1-1.9-9-0.4-11.4,3.2 C37.1,18.5,33.8,16,30,16c-5,0-9,4-9,9s4,9,9,9c3.1,0,5.9-1.6,7.5-4.1c1,3.4,4,5.9,7.8,5.9c3,0,5.7-1.6,7.2-4 c3.2,1.3,6.8,0.4,9.1-2.2c2.5-2.8,3.1-6.7,1.7-10.1l3.5,2.1C72,43,76.5,44.9,81,43.2C90.3,40,93.9,29.8,88.2,21.9 C84.1,16.4,76.5,14,69.5,17c-2.7,1.2-4.8,3.4-5.9,6.1c3.5,3.2,5.2,7.8,3.9,12.3c-1.7,5.7-7.2,9.4-12.9,8.7 c-6-0.8-10.5-5.9-10.5-12c0-4.6,2.7-8.6,6.6-10.5c-1.3-4.5,0.7-9.5,5.1-12c4.4-2.5,9.9-0.9,12.8,3.3c3.4-3,7.9-4.2,12.2-2.9 c6,1.8,9.7,7.8,8.5,13.9c-0.7,3.6-3,6.7-6.1,8.3l-2-3.5c4.1-5,11.5-6,16.5-2c5.8,4.6,7.1,12.8,2.8,18.5 C92.7,64.2,89.2,66.5,85.7,67.5z"/>
                     </g>
                </svg>
            );
        case 'Papas Fritas':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#D32F2F"/>
                    <g transform="translate(25,15) scale(0.7)">
                      <path fill="#FFF" d="M15,85h50L75,35H5L15,85z"/>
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
                        <path fill="#FFF" d="M50,80C22.4,80,0,65,0,45C0,25,22.4,10,50,10c27.6,0,50,15,50,35C100,65,77.6,80,50,80z" />
                        <path stroke-width="5" stroke-linecap="round" stroke="#FFEB3B" fill="none" d="M25,45 C35,25,65,25,75,45" />
                        <path stroke-width="5" stroke-linecap="round" stroke="#FFEB3B" fill="none" d="M28,55 C38,35,62,35,72,55" />
                        <path stroke-width="5" stroke-linecap="round" stroke="#FFEB3B" fill="none" d="M35,65 C45,45,55,45,65,65" />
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
                    <g transform="translate(15, 18) scale(0.65)">
                        <path fill="#fff" d="M85.7,25H4.3C1.9,25,0,26.9,0,29.3v31.4C0,63.1,1.9,65,4.3,65H25v10c0,2.8,2.2,5,5,5h30c2.8,0,5-2.2,5-5V65h20.7 c2.4,0,4.3-1.9,4.3-4.3V29.3C90,26.9,88.1,25,85.7,25z"/>
                        <path fill="#fff" d="M100,35c-5.5,0-10,4.5-10,10v10c0,5.5,4.5,10,10,10h5V35H100z"/>
                        <path fill="#3F51B5" d="M42,10c0-5.5,4.5-10,10-10s10,4.5,10,10" />
                        <path fill="#3F51B5" d="M57,10c0-5.5,4.5-10,10-10s10,4.5,10,10" />
                        <path fill="#3F51B5" d="M27,10c0-5.5,4.5-10,10-10s10,4.5,10,10" />
                    </g>
                </svg>
            );
        case 'Vegano':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#4CAF50"/>
                    <g transform="translate(20,20) scale(0.6)" fill="#FFF">
                        <path d="M50,9.6C27.7,9.6,9.6,27.7,9.6,50S27.7,90.4,50,90.4S90.4,72.3,90.4,50S72.3,9.6,50,9.6z M70,61.8 c-2.3,2.3-5.4,3.6-8.5,3.6s-6.2-1.3-8.5-3.6L30,38.8c-0.9-0.9-1.3-2-1.3-3.3c0-2.6,2.1-4.7,4.7-4.7c1.3,0,2.5,0.5,3.3,1.3 l23,23c0.9,0.9,1.3,2,1.3,3.3c0,2.6-2.1,4.7-4.7,4.7c-1.3,0-2.5-0.5-3.3-1.3L46.2,50L35,38.8c-0.9-0.9-1.3-2-1.3-3.3 c0-2.6,2.1-4.7,4.7-4.7c1.3,0,2.5,0.5,3.3,1.3l11.2,11.2l11.2-11.2c0.9-0.9,2-1.3,3.3-1.3c2.6,0,4.7,2.1,4.7,4.7 c0,1.3-0.5,2.5-1.3,3.3L53.8,50l12.5,12.5c0.9,0.9,1.3,2,1.3,3.3c0,2.6-2.1,4.7-4.7,4.7c-1.3,0-2.5-0.5-3.3-1.3L46.2,55.8 l-3.3,3.3c-2.3,2.3-5.4,3.6-8.5,3.6s-6.2-1.3-8.5-3.6c-4.7-4.7-4.7-12.3,0-17l14.8-14.8L28.3,25.8c-4.7-4.7-4.7-12.3,0-17 c4.7-4.7,12.3-4.7,17,0L50,13.5l4.7-4.7c4.7-4.7,12.3-4.7,17,0c4.7,4.7,4.7,12.3,0,17L58.2,39.2l14.8,14.8 C77.3,58.8,77.3,66.4,70,71.8z"/>
                    </g>
                </svg>
            );
        case 'Sin Tacc':
            return (
                <svg {...commonProps}>
                    <circle cx="50" cy="50" r="50" fill="#03A9F4"/>
                    <g transform="translate(20,20) scale(0.6)" fill="#FFF">
                       <path d="M50,0C22.4,0,0,22.4,0,50s22.4,50,50,50s50-22.4,50-50S77.6,0,50,0z M50,90C27.9,90,10,72.1,10,50S27.9,10,50,10 s40,17.9,40,40S72.1,90,50,90z"/>
                       <path d="M82,23.5l-57,57c-2.3,2.3-6.1,2.3-8.5,0s-2.3-6.1,0-8.5l57-57c2.3-2.3,6.1-2.3,8.5,0S84.3,21.2,82,23.5z"/>
                       <path d="M46.1,51.8c-1.1,0-2.2-0.2-3.3-0.5c-3.1-1-5.3-3.8-5.3-7.2c0-2.5,1.2-4.8,3.1-6.3c-1.2-1.1-2-2.6-2-4.3 c0-3.3,2.7-6,6-6c1.8,0,3.5,0.8,4.6,2.2c1.9-0.8,4-1.2,6.1-1.2c5.5,0,10,4.5,10,10c0,4.1-2.5,7.6-6,9.2c2,1.5,3.3,3.9,3.3,6.5 c0,2.7-1.4,5.2-3.6,6.7c1.7,1.4,2.8,3.5,2.8,5.8c0,4.1-3.4,7.5-7.5,7.5c-2.3,0-4.4-1-5.9-2.7c-2.4,1.4-5.2,2.2-8,2.2 C48.9,56.1,47.4,54.2,46.1,51.8z"/>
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
