
import * as React from "react";

interface CategoryIconProps extends React.SVGProps<SVGSVGElement> {
  category: string;
}

export function CategoryIcon({ category, ...props }: CategoryIconProps) {
  switch (category) {
    case "Pizzas":
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <defs>
            <radialGradient id="pizza-gradient" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#FFD700" />
              <stop offset="85%" stopColor="#FFA500" />
              <stop offset="100%" stopColor="#F48C06" />
            </radialGradient>
            <filter id="pizza-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
            </filter>
          </defs>
          <g filter="url(#pizza-shadow)">
            <circle cx="50" cy="50" r="40" fill="#D2691E" />
            <circle cx="50" cy="50" r="35" fill="url(#pizza-gradient)" />
            <circle cx="35" cy="35" r="5" fill="#C0392B" />
            <circle cx="65" cy="35" r="5" fill="#C0392B" />
            <circle cx="50" cy="55" r="5" fill="#C0392B" />
            <circle cx="30" cy="60" r="5" fill="#C0392B" />
            <circle cx="70" cy="60" r="5" fill="#C0392B" />
          </g>
        </svg>
      );
    case "Hamburguesas":
      return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                <linearGradient id="bun-top" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F0C27B"/>
                    <stop offset="100%" stopColor="#D6A95B"/>
                </linearGradient>
                <filter id="burger-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#burger-shadow)">
                <path d="M20 70 Q50 60 80 70" fill="#E8B56A" stroke="#C69A52" strokeWidth="2"/>
                <rect x="22" y="52" width="56" height="18" rx="5" fill="#8B4513"/>
                <rect x="24" y="50" width="52" height="10" rx="5" fill="#2ECC71"/>
                <path d="M20 50 Q50 30 80 50 L80 50 L20 50 Z" fill="url(#bun-top)"/>
            </g>
        </svg>
      );
    case "Helados":
        return (
            <svg viewBox="0 0 100 100" {...props}>
                <defs>
                    <linearGradient id="ice-cream-scoop" x1="0.5" y1="0" x2="0.5" y2="1">
                        <stop offset="0%" stopColor="#FFC0CB" />
                        <stop offset="100%" stopColor="#FF69B4" />
                    </linearGradient>
                     <filter id="ice-cream-shadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                    </filter>
                </defs>
                <g filter="url(#ice-cream-shadow)">
                    <path d="M30 90 L50 40 L70 90 Z" fill="#D2A679" stroke="#B88A5F" strokeWidth="2" />
                    <path d="M50 45 C 30 45, 25 20, 50 20 C 75 20, 70 45, 50 45 Z" fill="url(#ice-cream-scoop)" />
                </g>
            </svg>
        );
    case "Sándwiches":
      return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                <filter id="sandwich-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#sandwich-shadow)">
                <path d="M15 75 L 50 20 L 85 75 Z" fill="#F5DEB3"/>
                <path d="M18 72 L 50 28 L 82 72 Z" fill="#FFEBCD"/>
                <rect x="25" y="55" width="50" height="8" fill="#FF6347"/>
                <rect x="25" y="45" width="50" height="8" fill="#90EE90"/>
            </g>
        </svg>
      );
    case "Postres":
    case "Panadería":
       return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                <filter id="cake-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#cake-shadow)">
                <path d="M20 70 L 80 70 L 60 40 L 40 40 Z" fill="#D2691E"/>
                <rect x="15" y="70" width="70" height="10" fill="#8B4513"/>
                <path d="M20 70 L 80 70 L 65 55 L 35 55 Z" fill="#FFC0CB"/>
                <circle cx="50" cy="35" r="6" fill="#FF4500"/>
            </g>
        </svg>
      );
    case "Promociones":
      return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                <linearGradient id="promo-tag" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ff416c"/>
                    <stop offset="100%" stopColor="#ff4b2b"/>
                </linearGradient>
                <filter id="promo-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#promo-shadow)">
                <path d="M20 20 L 80 20 L 80 80 L 50 60 L 20 80 Z" fill="url(#promo-tag)"/>
                <circle cx="35" cy="35" r="5" fill="white"/>
                <text x="50" y="45" fontFamily="Arial, sans-serif" fontSize="30" fill="white" textAnchor="middle" fontWeight="bold">%</text>
            </g>
        </svg>
      );
    case "Combos":
      return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                <filter id="combo-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#combo-shadow)">
                <rect x="20" y="45" width="25" height="40" rx="5" fill="#F44336"/>
                <rect x="28" y="50" width="10" height="10" rx="2" fill="white"/>
                <path d="M55 85 L 55 55 C 55 45, 60 45, 65 45 C 70 45, 75 45, 75 55 L 75 85 Z" fill="#FFC107"/>
                <rect x="62" y="65" width="5" height="15" fill="#FFEB3B"/>
            </g>
        </svg>
      );
    case "Bebidas":
        return (
            <svg viewBox="0 0 100 100" {...props}>
                <defs>
                    <linearGradient id="drink-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#64b5f6" />
                        <stop offset="100%" stopColor="#1976d2" />
                    </linearGradient>
                     <filter id="drink-shadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                    </filter>
                </defs>
                <g filter="url(#drink-shadow)">
                    <path d="M30 20 H 70 L 65 80 H 35 Z" fill="url(#drink-gradient)" />
                    <rect x="45" y="15" width="10" height="20" fill="#FFF" transform="rotate(20 50 25)"/>
                </g>
            </svg>
        );
    case "Empanadas":
      return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                 <linearGradient id="empanada-gradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FAD961"/>
                    <stop offset="100%" stopColor="#F76B1C"/>
                </linearGradient>
                <filter id="empanada-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#empanada-shadow)">
                <path d="M20 50 C 20 20, 80 20, 80 50 Z" fill="url(#empanada-gradient)" />
                <path d="M20 50 C 30 45, 40 45, 50 50 S 70 55, 80 50" fill="none" stroke="#D35400" strokeWidth="3" />
            </g>
        </svg>
      );
    case "Carnes":
      return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                <filter id="meat-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#meat-shadow)">
                <path d="M50,20 C 20,20 20,50 35,65 C 40,70 60,70 65,65 C 80,50 80,20 50,20 Z" fill="#E74C3C"/>
                <path d="M50,20 C 60,20 70,30 65,45 C 60,60 40,60 35,45 C 30,30 40,20 50,20 Z" fill="#FADBD8"/>
            </g>
        </svg>
      );
    case "Papas Fritas":
      return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                 <filter id="fries-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#fries-shadow)">
                <path d="M25 85 L 35 40 H 65 L 75 85 Z" fill="#E74C3C"/>
                <rect x="40" y="20" width="8" height="25" fill="#FFD700" rx="3" transform="rotate(-10 44 32.5)"/>
                <rect x="50" y="18" width="8" height="28" fill="#FFD700" rx="3" transform="rotate(5 54 32)"/>
                <rect x="60" y="22" width="8" height="23" fill="#FFD700" rx="3" transform="rotate(15 64 33.5)"/>
            </g>
        </svg>
      );
    case "Sushi":
        return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                <filter id="sushi-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#sushi-shadow)">
                <circle cx="50" cy="50" r="25" fill="#2C3E50"/>
                <circle cx="50" cy="50" r="20" fill="white"/>
                <circle cx="50" cy="50" r="8" fill="#E74C3C"/>
            </g>
        </svg>
      );
    case "Pastas":
        return (
            <svg viewBox="0 0 100 100" {...props}>
                <defs>
                    <filter id="pasta-shadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                    </filter>
                </defs>
                <g filter="url(#pasta-shadow)">
                    <path d="M20 80 H 80 Q 90 50 80 40 L 20 40 Q 10 50 20 80 Z" fill="#F1C40F" />
                    <path d="M30 50 C 40 40, 60 40, 70 50" stroke="#F39C12" strokeWidth="5" strokeLinecap="round" fill="none"/>
                    <path d="M25 60 C 40 50, 60 50, 75 60" stroke="#F39C12" strokeWidth="5" strokeLinecap="round" fill="none"/>
                    <path d="M35 70 C 45 60, 55 60, 65 70" stroke="#F39C12" strokeWidth="5" strokeLinecap="round" fill="none"/>
                </g>
            </svg>
        );
    case "Picadas":
        return (
            <svg viewBox="0 0 100 100" {...props}>
                 <defs>
                    <filter id="picada-shadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                    </filter>
                </defs>
                <g filter="url(#picada-shadow)">
                    <rect x="20" y="30" width="60" height="40" rx="10" fill="#8B4513"/>
                    <circle cx="40" cy="50" r="8" fill="#F1C40F"/>
                    <rect x="55" y="45" width="15" height="15" rx="3" fill="#E74C3C"/>
                    <path d="M35 60 l 10 -15" stroke="#2ECC71" strokeWidth="4" />
                </g>
            </svg>
        );
    case "Desayunos":
      return (
        <svg viewBox="0 0 100 100" {...props}>
            <defs>
                <filter id="breakfast-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
                </filter>
            </defs>
            <g filter="url(#breakfast-shadow)">
                <path d="M25 75 H 75 V 45 C 75 35, 65 35, 65 45 V 50 H 35 V 45 C 35 35, 25 35, 25 45 Z" fill="#607D8B"/>
                <path d="M30 45 C 30 30, 70 30, 70 45" stroke="white" strokeWidth="4" fill="none" strokeDasharray="8 4"/>
                <rect x="70" y="55" width="10" height="15" fill="#795548"/>
            </g>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <defs>
            <linearGradient id="utensils-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#bdc3c7" />
              <stop offset="100%" stopColor="#2c3e50" />
            </linearGradient>
             <filter id="utensil-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="2" dy="4" stdDeviation="2" floodColor="#000000" floodOpacity="0.2"/>
            </filter>
          </defs>
          <g transform="rotate(-45 50 50)" filter="url(#utensil-shadow)">
            <rect x="30" y="20" width="15" height="60" rx="5" fill="url(#utensils-gradient)" />
            <path d="M55 20 H 70 C 75 20, 75 25, 70 30 L 60 40 L 55 35 Z" fill="url(#utensils-gradient)"/>
          </g>
        </svg>
      );
  }
}
