
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Search, ShoppingCart, User as UserIcon, Store, ClipboardList, Bike, HelpCircle, Moon, Sun, X, MapPin, Heart } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { CartSheet } from "./cart-sheet";
import Image from "next/image";
import { useTheme } from "next-themes";
import React, { useState, useEffect, useCallback } from "react";
import { Skeleton } from "./ui/skeleton";
import { cn } from "@/lib/utils";
import { FavoritesSheet } from "./favorites-sheet";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";

interface HeaderProps {
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
}

// Palabras clave para el placeholder animado
const searchKeywords = PREDEFINED_CATEGORIES.filter(c => 
  !["Bebidas", "Guarniciones", "Sin Tacc"].includes(c)
);

// Función para mezclar array aleatoriamente
const shuffleArray = (array: string[]) => {
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]
    ];
  }
  return array;
};

// Componente de placeholder animado en búsqueda
const AnimatedSearchPlaceholder = React.memo(function AnimatedSearchPlaceholder() {
  const [shuffledKeywords, setShuffledKeywords] = useState<string[]>([]);
  const [keywordIndex, setKeywordIndex] = useState(0);

  useEffect(() => {
    setShuffledKeywords(shuffleArray([...searchKeywords]));
  }, []);

  useEffect(() => {
    if (shuffledKeywords.length === 0) return;
    const interval = setInterval(() => {
      setKeywordIndex((prevIndex) => (prevIndex + 1) % shuffledKeywords.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [shuffledKeywords]);

  if (shuffledKeywords.length === 0) {
    return null;
  }

  return (
    <div className="relative h-5 w-28 overflow-hidden">
      <span
        key={shuffledKeywords[keywordIndex]}
        className="absolute inset-0 text-sm text-gray-500 dark:text-muted-foreground animate-slide-and-pause"
      >
        {shuffledKeywords[keywordIndex]}
      </span>
    </div>
  );
});

export function Header({ searchQuery, setSearchQuery }: HeaderProps) {
  const { user, userProfile, isLoading, logout } = useUser();
  const { cartCount, clearCart } = useCart();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  
  // Detectar scroll y montaje del componente
  useEffect(() => {
    setMounted(true);
    
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Cerrar sesión y limpiar carrito
  const handleLogout = useCallback(async () => {
    clearCart();
    await logout();
    router.push('/login');
  }, [clearCart, logout, router]);
  
  // Manejar click en el logo
  const handleLogoClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    if (router.pathname === '/') {
      e.preventDefault();
      if (setSearchQuery) {
        setSearchQuery('');
      }
    } else {
      if (setSearchQuery) {
        setSearchQuery('');
      }
    }
  }, [router.pathname, setSearchQuery]);

  // Renderizar logo según el tema
  const renderLogo = () => {
    if (!mounted) {
      return <Skeleton className="h-9 w-32" />;
    }
    
    const logoClass = "object-contain max-w-[120px] sm:max-w-[150px]";
    
    if (theme === 'dark') {
      return (
        <Image 
          src="/logo-dark.svg" 
          alt="SaborLocalRC" 
          width={150} 
          height={40} 
          className={logoClass} 
          priority 
          style={{height: 'auto'}} 
        />
      );
    }
    
    return (
      <Image 
        src="/logo.png" 
        alt="SaborLocalRC" 
        width={150} 
        height={40} 
        className={logoClass} 
        priority 
        style={{height: 'auto'}} 
      />
    );
  };

  // Opciones del menú de usuario
  const menuOptions = [
    {
      label: "Mis Compras",
      icon: <ClipboardList />,
      action: () => router.push('/mis-compras'),
    },
    {
      label: "Mi Perfil",
      icon: <UserIcon />,
      action: () => router.push('/mi-perfil'),
    },
    {
      label: "Mis Direcciones",
      icon: <MapPin />,
      action: () => router.push('/mis-direcciones'),
    },
    {
      type: 'separator',
    },
    {
      label: "Panel de Vendedor",
      icon: <Store />,
      action: () => router.push('/dashboard/vendedor'),
      showIf: () => Array.isArray(userProfile?.roles) && userProfile.roles.includes('seller')
    },
    {
      label: "Panel de Repartidor",
      icon: <Bike />,
      action: () => router.push('/dashboard/repartidor'),
      showIf: () => Array.isArray(userProfile?.roles) && userProfile.roles.includes('delivery_person')
    },
    {
      type: 'separator',
    },
    {
      label: "Centro de Ayuda",
      icon: <HelpCircle />,
      action: () => router.push('/legal'),
    },
    {
      label: mounted && theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro',
      icon: mounted && theme === 'dark' ? <Sun /> : <Moon />,
      action: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
      showIf: () => mounted,
    },
    {
      type: 'separator',
    },
    {
      label: "Cerrar sesión",
      icon: <LogOut />,
      action: handleLogout,
      className: "text-red-500"
    }
  ];

  // Wrapper para botones de acción con efecto de scroll
  const ActionButtonWrapper = ({ children }: { children: React.ReactNode }) => (
    <div className={cn(
      "transition-all duration-300 rounded-full",
      scrolled ? "bg-background/80 backdrop-blur-sm" : "bg-transparent"
    )}>
      {children}
    </div>
  );

  // Botones de acción (favoritos, carrito, perfil)
  const ActionButtons = () => {
    console.log('🔵 [HEADER] ActionButtons renderizado');
    
    return (
        <ActionButtonWrapper>
            <div className="flex items-center gap-1 p-1">
                <FavoritesSheet>
                    <Button 
                        type="button"
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 sm:h-9 sm:w-9 rounded-full"
                        onClick={(e) => {
                            console.log('🔵 [HEADER] Botón Favoritos clickeado', { 
                                target: e.target,
                                currentTarget: e.currentTarget 
                            });
                        }}
                    >
                        <Heart className="h-5 w-5" />
                    </Button>
                </FavoritesSheet>

                <CartSheet>
                    <Button 
                        type="button"
                        variant="ghost" 
                        size="icon" 
                        className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full"
                        onClick={(e) => {
                            console.log('🔵 [HEADER] Botón Carrito clickeado', {
                                target: e.target,
                                currentTarget: e.currentTarget
                            });
                        }}
                    >
                        <ShoppingCart className="h-5 w-5" />
                        {cartCount > 0 && (
                          <Badge 
                            variant="destructive" 
                            className="absolute -top-1 -right-1 h-4 w-4 rounded-full flex items-center justify-center p-0 text-[10px]"
                          >
                            {cartCount}
                          </Badge>
                        )}
                    </Button>
                </CartSheet>
        
        {/* Menú de usuario */}
        {isLoading ? (
          <Skeleton className="h-9 w-9 rounded-full" />
        ) : user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                type="button"
                variant="ghost" 
                size="icon" 
                className="relative h-9 w-9 rounded-full flex-shrink-0"
                aria-label="Menú de usuario"
              >
                <Avatar className="h-9 w-9">
                  <AvatarImage 
                    src={user.photoURL || userProfile?.avatar || ''} 
                    alt={user.displayName || "Usuario"} 
                  />
                  <AvatarFallback>
                    {userProfile?.name?.[0].toUpperCase() ?? <UserIcon/>}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            
            <DropdownMenuContent className="w-56" align="end" forceMount>
              {/* Información del usuario */}
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {userProfile?.name || user.displayName || "Usuario"}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              
              <DropdownMenuSeparator />
              
              {/* Opción de favoritos */}
              <FavoritesSheet>
                <button
                  type="button"
                  className="relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                >
                  <Heart className="w-4 h-4" />
                  <span>Mis Favoritos</span>
                </button>
              </FavoritesSheet>

              {/* Opciones del menú */}
              {menuOptions.map((option, index) => {
                if (option.type === 'separator') {
                  const prevOption = menuOptions[index - 1];
                  const nextOption = menuOptions[index + 1];
                  const showPrev = !prevOption || (prevOption.showIf ? prevOption.showIf() : true);
                  const showNext = !nextOption || (nextOption.showIf ? nextOption.showIf() : true);
                  
                  if (showPrev && showNext && prevOption?.type !== 'separator') {
                    return <DropdownMenuSeparator key={`separator-${index}`} />;
                  }
                  return null;
                }
                
                const showIfResult = typeof option.showIf === 'function' ? option.showIf() : true;
                if (!showIfResult) return null;
                
                return (
                  <DropdownMenuItem 
                    key={option.label} 
                    onClick={option.action} 
                    className={cn("cursor-pointer", option.className)}
                  >
                    {option.icon}
                    <span>{option.label}</span>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button 
            type="button"
            onClick={() => router.push("/")} 
            size="sm"
          >
            Ingresar
          </Button>
        )}
      </div>
    </ActionButtonWrapper>
  );

  return (
    <header className="fixed top-0 z-50 w-full bg-transparent">
      <div className="container mx-auto flex h-16 sm:h-20 items-center justify-between gap-1 px-2 sm:px-4">
        
        {/* Logo */}
        <div className={cn(
          "flex-shrink-0 transition-all duration-300 ease-in-out", 
          isMobileSearchOpen && 'hidden sm:block',
          scrolled ? 'opacity-0 -translate-y-full' : 'opacity-100 translate-y-0'
        )}>
          <Link href="/" onClick={handleLogoClick} className="flex items-center">
            {renderLogo()}
          </Link>
        </div>

        {/* Barra de búsqueda */}
        <div className="flex-1 w-full flex justify-center">
          <div className={cn(
            "relative w-full sm:max-w-xl transition-all duration-300", 
            isMobileSearchOpen ? 'block' : 'hidden sm:block',
            scrolled ? "bg-background/80 backdrop-blur-sm rounded-full" : ""
          )}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500 dark:text-muted-foreground" />
            
            <div className="absolute left-10 top-1/2 -translate-y-1/2 h-5 flex items-center overflow-hidden pointer-events-none">
              <span className='text-sm text-gray-500 dark:text-muted-foreground mr-1'>Buscar</span>
              <AnimatedSearchPlaceholder />
            </div>
            
            <Input
              type="search"
              placeholder=""
              className="w-full pl-10 h-10 rounded-full bg-transparent border-none focus:bg-transparent focus:ring-0"
              value={searchQuery || ''}
              onChange={(e) => setSearchQuery ? setSearchQuery(e.target.value) : null}
              autoFocus={isMobileSearchOpen}
            />
            
            {isMobileSearchOpen && (
              <Button 
                type="button"
                variant="ghost" 
                size="icon" 
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full h-8 w-8" 
                onClick={() => setIsMobileSearchOpen(false)}
                aria-label="Cerrar búsqueda"
              >
                <X className="h-5 w-5"/>
              </Button>
            )}
          </div>

          {/* Botón de búsqueda en móvil */}
          {!isMobileSearchOpen && setSearchQuery !== undefined && (
            <div className="sm:hidden">
              <ActionButtonWrapper>
                <Button 
                  type="button"
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 rounded-full" 
                  onClick={() => setIsMobileSearchOpen(true)}
                  aria-label="Abrir búsqueda"
                >
                  <Search className="h-5 w-5"/>
                </Button>
              </ActionButtonWrapper>
            </div>
          )}
        </div>

        
        {/* Botones de acción */}
        <div className={cn("flex flex-shrink-0 items-center justify-end gap-1 sm:gap-1")}>
          <div className={cn(isMobileSearchOpen && "hidden sm:flex", "flex items-center")}>
            <ActionButtons />
          </div>
        </div>

      </div>
    </header>
  );
}
