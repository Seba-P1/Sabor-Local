
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Search, ShoppingCart, User as UserIcon, Store, ClipboardList, Bike, HelpCircle, Moon, Sun, X, MapPin, Heart, Bell } from "lucide-react";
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
import { NotificationsModal } from "./notifications-modal";

interface HeaderProps {
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
  startTransparent?: boolean;
}

const searchKeywords = PREDEFINED_CATEGORIES.filter(c => 
  !["Bebidas", "Guarniciones", "Sin Tacc"].includes(c)
);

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

const AnimatedSearchPlaceholder = () => {
  const { theme } = useTheme();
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
        className="absolute inset-0 text-sm animate-slide-and-pause"
      >
        {shuffledKeywords[keywordIndex]}
      </span>
    </div>
  );
};

const ActionButtons = React.memo(function ActionButtons() {
  const { user, userProfile, isLoading, logout } = useUser();
  const { cartCount, clearCart } = useCart();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = useCallback(async () => {
    clearCart();
    await logout();
    router.push('/login');
  }, [clearCart, logout, router]);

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

  return (
      <div className="flex items-center gap-1 p-1">
        <NotificationsModal>
            <Button 
              type="button"
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
              aria-label="Ver notificaciones"
            >
              <Bell className="h-5 w-5" />
              <span className="sr-only">Ver notificaciones</span>
            </Button>
        </NotificationsModal>
        
        <FavoritesSheet>
          <Button 
            type="button"
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            aria-label="Ver favoritos"
          >
            <Heart className="h-5 w-5" />
            <span className="sr-only">Ver favoritos</span>
          </Button>
        </FavoritesSheet>

        <CartSheet>
          <Button 
            type="button"
            variant="ghost" 
            size="icon" 
            className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            aria-label="Ver carrito"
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
            <span className="sr-only">Ver carrito</span>
          </Button>
        </CartSheet>
        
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
              
              <FavoritesSheet>
                <button
                  type="button"
                  className="relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                >
                  <Heart className="w-4 h-4" />
                  <span>Mis Favoritos</span>
                </button>
              </FavoritesSheet>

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
  );
});

export const Header = React.memo(function Header({ searchQuery, setSearchQuery, startTransparent = false }: HeaderProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  
  useEffect(() => {
    setMounted(true);
    
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    // Set initial state
    handleScroll();
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  const isHeaderStatic = startTransparent && !scrolled;
  const showSolidBackground = !isHeaderStatic;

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

  const renderLogo = () => {
    if (!mounted) {
      return <Skeleton className="h-9 w-32" />;
    }
    
    const logoClass = "object-contain max-w-[120px] sm:max-w-[150px]";
    const logoSrc = isHeaderStatic || theme === 'dark' ? "/logo-dark.svg" : "/logo.png";


    return (
      <Image 
        src={logoSrc} 
        alt="SaborLocalRC" 
        width={150} 
        height={40} 
        className={logoClass} 
        priority 
        style={{height: 'auto'}} 
      />
    );
  };
  
  const ActionButtonWrapper = ({ children }: { children: React.ReactNode }) => (
    <div className={cn(
      "transition-all duration-300 rounded-full",
      isHeaderStatic ? "text-white" : "text-foreground"
    )}>
      {children}
    </div>
  );
  
  return (
    <header className={cn(
      "fixed top-0 z-50 w-full transition-all duration-300 rounded-b-xl border-b",
      // Comportamiento dinámico para móvil y tablet
      !scrolled ? "border-transparent shadow-none" : "border-border shadow-md",
      // Comportamiento estático para PC, siempre visible
      "lg:border-border lg:shadow-md",
      // Fondo
      showSolidBackground ? "bg-background" : "bg-transparent"
    )}>
      <div className="container mx-auto flex h-16 sm:h-20 items-center justify-between gap-1 px-2 sm:px-4">
        
        <div className={cn(
          "flex-shrink-0 transition-all duration-300 ease-in-out", 
          isMobileSearchOpen && 'hidden sm:block'
        )}>
          <Link href="/" onClick={handleLogoClick} className="flex items-center">
            {renderLogo()}
          </Link>
        </div>

        <div className="flex-1 w-full flex justify-center">
          <div className={cn(
            "relative w-full sm:max-w-xl transition-all duration-300", 
            isMobileSearchOpen ? 'block' : 'hidden sm:block'
          )}>
            <div
              className={cn(
                "absolute inset-0 rounded-full transition-colors",
                showSolidBackground ? "bg-background border border-input" : "bg-white/10 border border-white/20"
              )}
            />
            <Search className={cn(
                "absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none",
                showSolidBackground ? "text-muted-foreground" : "text-white/70"
            )} />
            
            <div className={cn(
                "absolute left-10 top-1/2 -translate-y-1/2 h-5 flex items-center overflow-hidden pointer-events-none",
                showSolidBackground ? "text-muted-foreground" : "text-white/70"
            )}>
              <span className='text-sm mr-1'>Buscar</span>
              <AnimatedSearchPlaceholder />
            </div>
            
            <Input
              type="search"
              placeholder=""
              className={cn(
                "relative w-full pl-10 h-10 rounded-full bg-transparent border-none focus:ring-0",
                showSolidBackground ? "text-foreground" : "text-white placeholder:text-white/70"
              )}
              value={searchQuery || ''}
              onChange={(e) => setSearchQuery ? setSearchQuery(e.target.value) : null}
              autoFocus={isMobileSearchOpen}
            />
            
            {isMobileSearchOpen && (
              <Button 
                type="button"
                variant="ghost" 
                size="icon" 
                className={cn(
                  "absolute right-1 top-1/2 -translate-y-1/2 rounded-full h-8 w-8",
                   showSolidBackground ? "text-foreground" : "text-white"
                )}
                onClick={() => setIsMobileSearchOpen(false)}
                aria-label="Cerrar búsqueda"
              >
                <X className="h-5 w-5"/>
              </Button>
            )}
          </div>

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
        
        <div className={cn("flex flex-shrink-0 items-center justify-end gap-1 sm:gap-1")}>
          <div className={cn(isMobileSearchOpen && "hidden sm:flex", "flex items-center")}>
            <ActionButtonWrapper>
              <ActionButtons />
            </ActionButtonWrapper>
          </div>
        </div>

      </div>
    </header>
  );
}, (prevProps, nextProps) => {
    return prevProps.searchQuery === nextProps.searchQuery && prevProps.startTransparent === nextProps.startTransparent;
});
