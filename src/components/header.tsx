
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Search, ShoppingCart, User as UserIcon, Store, ClipboardList, Bike, HelpCircle, Moon, Sun, X, MapPin, Heart, Bell, MoreVertical } from "lucide-react";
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
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Skeleton } from "./ui/skeleton";
import { cn } from "@/lib/utils";
import { FavoritesSheet } from "./favorites-sheet";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";
import { NotificationsModal } from "./notifications-modal";
import { motion, useAnimation, AnimatePresence } from "framer-motion";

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

// Componente de puntos animados premium para el menú
const AnimatedMenuDots = ({ isOpen }: { isOpen: boolean }) => {
  const controls1 = useAnimation();
  const controls2 = useAnimation();
  const controls3 = useAnimation();
  const containerControls = useAnimation();
  const [animationCycle, setAnimationCycle] = useState(0);

  // Animación de caída y rebote con squash and stretch
  const dropAnimation = async (control: any, delay: number) => {
    await control.start({
      y: [0, 14, 11, 14],
      scaleY: [1, 0.7, 1.1, 1],
      scaleX: [1, 1.2, 0.9, 1],
      transition: {
        duration: 0.6,
        delay,
        times: [0, 0.5, 0.7, 1],
        ease: [0.34, 1.56, 0.64, 1]
      }
    });
  };

  // Animación de subida
  const riseAnimation = async (control: any, delay: number) => {
    await control.start({
      y: 0,
      scaleY: 1,
      scaleX: 1,
      transition: {
        duration: 0.4,
        delay,
        ease: [0.22, 1, 0.36, 1]
      }
    });
  };

  // Ciclo de animación continuo
  useEffect(() => {
    if (isOpen) return;

    const runCycle = async () => {
      // Reset
      await Promise.all([
        controls1.start({ y: 0, scaleY: 1, scaleX: 1 }),
        controls2.start({ y: 0, scaleY: 1, scaleX: 1 }),
        controls3.start({ y: 0, scaleY: 1, scaleX: 1 })
      ]);

      // Caída con rebote
      await Promise.all([
        dropAnimation(controls1, 0),
        dropAnimation(controls2, 0.15),
        dropAnimation(controls3, 0.3)
      ]);

      // Pausa
      await new Promise(resolve => setTimeout(resolve, 400));

      // Subida
      await Promise.all([
        riseAnimation(controls1, 0),
        riseAnimation(controls2, 0.1),
        riseAnimation(controls3, 0.2)
      ]);

      await new Promise(resolve => setTimeout(resolve, 200));
      
      setAnimationCycle(prev => prev + 1);
    };

    runCycle();
  }, [animationCycle, isOpen, controls1, controls2, controls3]);

  // Animación de clic: rotación y transformación a esfera naranja
  const handleClick = async () => {
    if (isOpen) return;

    await containerControls.start({
      rotate: 360,
      transition: { duration: 0.6, ease: "easeInOut" }
    });
  };

  if (isOpen) {
    return (
      <motion.div 
        className="relative w-5 h-5"
        initial={{ scale: 0, rotate: 0 }}
        animate={{ 
          scale: 1,
          rotate: 360,
          transition: { duration: 0.5, ease: "easeOut" }
        }}
      >
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="absolute inset-[2px] rounded-full"
            style={{
              background: 'radial-gradient(circle, hsl(var(--primary)) 0%, hsl(var(--primary) / 0.8) 70%, hsl(var(--primary) / 0.5) 100%)',
            }}
            animate={{
              scale: [1, 1.05, 1],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          {/* Brillo interno */}
          <motion.div
            className="absolute inset-[25%] rounded-full bg-white/30 blur-sm"
            animate={{
              scale: [1, 1.1, 1],
              opacity: [0.3, 0.4, 0.3]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="relative w-5 h-5"
      animate={containerControls}
      onClick={handleClick}
    >
      {/* Punto 1 - Superior */}
      <motion.div
        className="absolute left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-current"
        style={{ top: '3px' }}
        animate={controls1}
      />
      
      {/* Punto 2 - Medio */}
      <motion.div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-current"
        animate={controls2}
      />
      
      {/* Punto 3 - Inferior */}
      <motion.div
        className="absolute left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-current"
        style={{ bottom: '3px' }}
        animate={controls3}
      />
    </motion.div>
  );
};

// Partículas del carrito
const CartParticles = () => {
  return (
    <div className="absolute inset-0 pointer-events-none">
      {[0, 1, 2, 3].map((i) => (
        <motion.div
          key={i}
          className="absolute w-1.5 h-1.5 rounded-full"
          style={{
            background: i % 3 === 0 ? '#3B82F6' : i % 3 === 1 ? '#60A5FA' : '#2563EB',
            left: '50%',
            top: '-5px',
          }}
          initial={{ y: -10, x: -3, opacity: 0, scale: 0 }}
          animate={{
            y: [0, 10, 8],
            x: [(i - 1.5) * 3, (i - 1.5) * 2, (i - 1.5) * 2],
            opacity: [0, 1, 0],
            scale: [0, 1, 0.8],
          }}
          transition={{
            duration: 0.8,
            delay: i * 0.1,
            ease: [0.34, 1.56, 0.64, 1]
          }}
        />
      ))}
    </div>
  );
};

const ActionButtons = React.memo(function ActionButtons() {
  const { user, userProfile, isLoading, logout } = useUser();
  const { cartCount, clearCart } = useCart();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  
  // Estados para controlar las animaciones y apertura de modales
  const [bellAnimating, setBellAnimating] = useState(false);
  const [heartAnimating, setHeartAnimating] = useState(false);
  const [cartAnimating, setCartAnimating] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Referencias para abrir los modales después de la animación
  const notificationTriggerRef = useRef<HTMLButtonElement>(null);
  const favoritesTriggerRef = useRef<HTMLButtonElement>(null);
  const cartTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = useCallback(async () => {
    clearCart();
    await logout();
    router.push('/login');
  }, [clearCart, logout, router]);

  const handleBellClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setBellAnimating(true);
    
    // Abrir modal después de la animación
    setTimeout(() => {
      setBellAnimating(false);
      notificationTriggerRef.current?.click();
    }, 800);
  };

  const handleHeartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHeartAnimating(true);
    
    // Abrir modal después de la animación
    setTimeout(() => {
      setHeartAnimating(false);
      favoritesTriggerRef.current?.click();
    }, 1200);
  };

  const handleCartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCartAnimating(true);
    
    // Abrir modal después de la animación completa
    setTimeout(() => {
      setCartAnimating(false);
      cartTriggerRef.current?.click();
    }, 1000);
  };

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
        {/* Botón de notificaciones con trigger oculto */}
        <div className="relative">
          <motion.div
            animate={bellAnimating ? {
              rotate: [0, 15, -15, 10, -10, 5, -5, 0],
            } : {}}
            transition={{
              duration: 0.8,
              ease: "easeInOut"
            }}
          >
            <Button 
              type="button"
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-transparent"
              aria-label="Ver notificaciones"
              onClick={handleBellClick}
            >
              <Bell className="h-5 w-5" />
              <span className="sr-only">Ver notificaciones</span>
            </Button>
          </motion.div>
          
          {/* Trigger oculto para el modal */}
          <NotificationsModal>
            <button 
              ref={notificationTriggerRef}
              className="hidden"
              aria-hidden="true"
            />
          </NotificationsModal>
        </div>
        
        {/* Botón de favoritos */}
        <div className="relative">
          <Button 
            type="button"
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-transparent"
            aria-label="Ver favoritos"
            onClick={handleHeartClick}
          >
            <motion.div
              animate={heartAnimating ? {
                scale: [1, 1.4, 1.2, 1.4, 1],
              } : {}}
              transition={{
                duration: 1.2,
                times: [0, 0.2, 0.4, 0.6, 1],
                ease: "easeInOut"
              }}
            >
              <Heart className={cn(
                "h-5 w-5 transition-colors",
                heartAnimating && "fill-red-500 text-red-500"
              )} />
            </motion.div>
            <span className="sr-only">Ver favoritos</span>
          </Button>
          
          {/* Trigger oculto para el modal */}
          <FavoritesSheet>
            <button 
              ref={favoritesTriggerRef}
              className="hidden"
              aria-hidden="true"
            />
          </FavoritesSheet>
        </div>

        {/* Botón de carrito */}
        <div className="relative">
          <Button 
            type="button"
            variant="ghost" 
            size="icon" 
            className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-transparent overflow-visible"
            aria-label="Ver carrito"
            onClick={handleCartClick}
          >
            <motion.div
              animate={cartAnimating ? {
                x: [0, -3, 3, -2, 2, 0],
                rotate: [0, 0, 0, 10, 10, 0],
                y: [0, 0, 0, -2, -2, 0],
              } : {}}
              transition={{
                duration: 1,
                times: [0, 0.2, 0.4, 0.6, 0.8, 1],
                ease: "easeInOut"
              }}
            >
              <ShoppingCart className="h-5 w-5" />
            </motion.div>
            
            {/* Partículas del carrito */}
            <AnimatePresence>
              {cartAnimating && <CartParticles />}
            </AnimatePresence>
            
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
          
          {/* Trigger oculto para el modal */}
          <CartSheet>
            <button 
              ref={cartTriggerRef}
              className="hidden"
              aria-hidden="true"
            />
          </CartSheet>
        </div>
        
        {isLoading ? (
          <Skeleton className="h-9 w-9 rounded-full" />
        ) : user ? (
          <DropdownMenu onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <Button 
                type="button"
                variant="ghost" 
                size="icon" 
                className="relative h-9 w-9 rounded-full flex-shrink-0"
                aria-label="Menú de usuario"
              >
                <AnimatedMenuDots isOpen={menuOpen} />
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
  const [searchIconAnimating, setSearchIconAnimating] = useState(false);
  
  useEffect(() => {
    setMounted(true);
    
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    
    if (startTransparent) {
        handleScroll(); // Set initial state
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    } else {
        setScrolled(true);
    }
  }, [startTransparent]);
  
  const showSolidBackground = !startTransparent || scrolled;

  const handleSearchClick = () => {
    setSearchIconAnimating(true);
    setTimeout(() => {
      setIsMobileSearchOpen(true);
      setSearchIconAnimating(false);
    }, 500);
  };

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
    const logoSrc = !showSolidBackground || theme === 'dark' ? "/logo-dark.svg" : "/logo.png";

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
      !showSolidBackground ? "text-white" : "text-foreground"
    )}>
      {children}
    </div>
  );
  
  return (
    <header className={cn(
      "fixed top-0 z-50 w-full transition-all duration-300 lg:border-b",
      showSolidBackground ? "bg-background border-border shadow-md rounded-b-xl" : "bg-transparent border-b-transparent shadow-none"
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

        <div className={cn("flex-1 w-full flex justify-center sm:justify-end", !isMobileSearchOpen && "sm:justify-center")}>
           <div className={cn(
            "relative w-full sm:max-w-xl transition-all duration-300", 
            isMobileSearchOpen ? 'block' : 'hidden sm:block'
          )}>
             <div
              className={cn(
                "absolute inset-0 rounded-full transition-colors border",
                showSolidBackground ? "bg-background border-input" : "bg-white/10 border-white/20"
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
                <motion.div
                  animate={{
                    opacity: [1, 0, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                >
                  <X className="h-5 w-5"/>
                </motion.div>
              </Button>
            )}
          </div>
          
           <div className="flex items-center gap-1">
             {!isMobileSearchOpen && setSearchQuery !== undefined && (
              <div className="sm:hidden">
                <ActionButtonWrapper>
                  <Button 
                    type="button"
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 rounded-full" 
                    onClick={handleSearchClick}
                    aria-label="Abrir búsqueda"
                  >
                    <motion.div
                      animate={searchIconAnimating ? {
                        rotate: 360,
                        scale: [1, 1.2, 1]
                      } : {}}
                      transition={{
                        duration: 0.5,
                        ease: "easeInOut"
                      }}
                    >
                      <Search className="h-5 w-5"/>
                    </motion.div>
                  </Button>
                </ActionButtonWrapper>
              </div>
            )}
             <div className={cn(isMobileSearchOpen && "hidden sm:flex", "flex items-center")}>
              <ActionButtonWrapper>
                <ActionButtons />
              </ActionButtonWrapper>
            </div>
          </div>
        </div>

      </div>
    </header>
  );
}, (prevProps, nextProps) => {
    return prevProps.searchQuery === nextProps.searchQuery && prevProps.startTransparent === nextProps.startTransparent;
});

