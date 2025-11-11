
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Search, ShoppingCart, User as UserIcon, Store, ClipboardList, Bike, HelpCircle, Moon, Sun, X, MapPin, Heart, Bell, MoreVertical } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const shuffleArray = (array: string[]): string[] => {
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

const AnimatedSearchPlaceholder = React.memo(() => {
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
    }, [shuffledKeywords.length]);

    if (shuffledKeywords.length === 0) {
        return null;
    }

    return (
        <div className="relative h-5 w-28 overflow-hidden">
            <AnimatePresence>
                <motion.span
                    key={shuffledKeywords[keywordIndex]}
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    exit={{ y: "-100%", opacity: 0 }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    className="absolute inset-0 text-sm"
                >
                    {shuffledKeywords[keywordIndex]}
                </motion.span>
            </AnimatePresence>
        </div>
    );
});
AnimatedSearchPlaceholder.displayName = 'AnimatedSearchPlaceholder';


// Componente de puntos animados premium para el menú
const AnimatedMenuDots = ({ isOpen }: { isOpen: boolean }) => {
  const controls = [useAnimation(), useAnimation(), useAnimation()];
  const containerControls = useAnimation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dropAnimation = useCallback(async (control: any, delay: number, yPos: number) => {
    if(!mounted) return;
    await control.start({
      y: [-10, yPos + 2, yPos - 1, yPos],
      scaleY: [1, 0.8, 1.1, 1],
      scaleX: [1, 1.1, 0.9, 1],
      opacity: [0, 1, 1, 1],
      transition: {
        duration: 0.6,
        delay,
        times: [0, 0.6, 0.8, 1],
        ease: "easeInOut"
      }
    });
  }, [mounted]);
  
  const riseAnimation = useCallback(async (control: any, delay: number) => {
    if(!mounted) return;
    await control.start({
      y: -10,
      opacity: 0,
      transition: {
        duration: 0.3,
        delay,
        ease: "easeIn"
      }
    });
  }, [mounted]);
  
  useEffect(() => {
    if (!mounted) return;

    let isCancelled = false;
    
    const runCycle = async () => {
      if (isCancelled || isOpen) return;
      await Promise.all([
        dropAnimation(controls[0], 0.0, 3),
        dropAnimation(controls[1], 0.1, 9),
        dropAnimation(controls[2], 0.2, 15)
      ]);
      await new Promise(resolve => setTimeout(resolve, 2000));
      if (isCancelled || isOpen) return;
      await Promise.all([
        riseAnimation(controls[0], 0.2),
        riseAnimation(controls[1], 0.1),
        riseAnimation(controls[2], 0.0)
      ]);
      if (isCancelled || isOpen) return;
      runCycle();
    };

    if (mounted) {
      runCycle();
    }
    
    return () => {
      isCancelled = true;
    }

  }, [mounted, isOpen, controls, dropAnimation, riseAnimation]);
  
  useEffect(() => {
    if (isOpen) {
      containerControls.start({ rotate: 180, transition: { duration: 0.4 } });
      controls.forEach((control, i) => {
        control.start({
          y: 9,
          backgroundColor: "#FF2301",
          transition: { duration: 0.2, delay: i * 0.05 }
        });
      });
      setTimeout(() => {
        controls[0].start({ rotate: 0, y: 3, x: 0, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 15 } });
        controls[1].start({ rotate: 0, y: 9, x: 0, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 15 } });
        controls[2].start({ rotate: 0, y: 15, x: 0, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 15 } });
      }, 250);
    } else {
      containerControls.start({ rotate: 0, transition: { duration: 0.4 } });
      controls.forEach((control) => {
        control.start({
          backgroundColor: "hsl(var(--foreground))",
          transition: { duration: 0.4 }
        });
      });
    }
  }, [isOpen, controls, containerControls]);

  return (
    <motion.div
      className="relative w-5 h-5"
      animate={containerControls}
    >
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="absolute left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
          style={{
             backgroundColor: "hsl(var(--foreground))",
             y: 9
          }}
          animate={controls[i]}
        />
      ))}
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
            background: '#FF2301',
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
  
  const [bellAnimating, setBellAnimating] = useState(false);
  const [heartAnimating, setHeartAnimating] = useState(false);
  const [cartAnimating, setCartAnimating] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  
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
    
    setTimeout(() => {
      setBellAnimating(false);
      notificationTriggerRef.current?.click();
    }, 800);
  };

  const handleHeartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHeartAnimating(true);
    
    setTimeout(() => {
      setHeartAnimating(false);
      favoritesTriggerRef.current?.click();
    }, 1200);
  };

  const handleCartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCartAnimating(true);
    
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
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-transparent hover:text-[#FF2301]"
              aria-label="Ver notificaciones"
              onClick={handleBellClick}
            >
              <Bell className="h-5 w-5" />
              <span className="sr-only">Ver notificaciones</span>
            </Button>
          </motion.div>
          
          <NotificationsModal>
            <button 
              ref={notificationTriggerRef}
              className="hidden"
              aria-hidden="true"
            />
          </NotificationsModal>
        </div>
        
        <div className="relative">
          <Button 
            type="button"
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-full hover:bg-transparent hover:text-[#FF2301]"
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
                heartAnimating && "fill-[#FF2301] text-[#FF2301]"
              )} />
            </motion.div>
            <span className="sr-only">Ver favoritos</span>
          </Button>
          
          <FavoritesSheet>
            <button 
              ref={favoritesTriggerRef}
              className="hidden"
              aria-hidden="true"
            />
          </FavoritesSheet>
        </div>

        <div className="relative">
          <Button 
            type="button"
            variant="ghost" 
            size="icon" 
            className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full overflow-visible hover:bg-transparent hover:text-[#FF2301]"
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
            
            <AnimatePresence>
              {cartAnimating && <CartParticles />}
            </AnimatePresence>
            
            {cartCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-4 w-4 rounded-full flex items-center justify-center p-0 text-[10px] bg-[#FF2301]"
              >
                {cartCount}
              </Badge>
            )}
            <span className="sr-only">Ver carrito</span>
          </Button>
          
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
                className="relative h-9 w-9 rounded-full flex-shrink-0 overflow-hidden hover:bg-transparent hover:text-[#FF2301]"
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
ActionButtons.displayName = 'ActionButtons';

export const Header = React.memo(function Header({ searchQuery, setSearchQuery, startTransparent = false }: HeaderProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(!startTransparent);
  const [searchIconAnimating, setSearchIconAnimating] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  
  useEffect(() => {
    if (!startTransparent) {
        setScrolled(true);
        return;
    }

    const handleScroll = () => {
        setScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [startTransparent]);
  

  const handleSearchClick = () => {
    setSearchIconAnimating(true);
    setTimeout(() => {
      setIsMobileSearchOpen(true);
      setSearchIconAnimating(false);
    }, 500);
  };

  const handleCloseSearch = () => {
    setIsMobileSearchOpen(false);
    if (setSearchQuery) {
      setSearchQuery('');
    }
  };

  const handleLogoClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    if (window.location.pathname === '/') {
      e.preventDefault();
      if (setSearchQuery) {
        setSearchQuery('');
      }
    } else {
      router.push('/');
    }
  }, [router, setSearchQuery]);

  const renderLogo = () => {
    const isDark = theme === 'dark';
    const logoLightSrc = "/logo.png";
    const logoDarkSrc = "/logo-dark.svg";

    if (!mounted) {
      // On the server and initial client render, render a single logo to prevent mismatch.
      // We can default to the dark theme logo as it's more common.
      return (
        <Image 
          src={logoDarkSrc}
          alt="SaborLocalRC" 
          width={150} 
          height={40} 
          className="object-contain max-w-[120px] sm:max-w-[150px]"
          priority 
          style={{height: 'auto'}} 
        />
      );
    }

    return (
      <>
        <Image 
          src={logoDarkSrc}
          alt="SaborLocalRC" 
          width={150} 
          height={40} 
          className={cn("object-contain max-w-[120px] sm:max-w-[150px]", isDark ? "block" : "hidden")}
          priority 
          style={{height: 'auto'}} 
        />
        <Image 
          src={logoLightSrc}
          alt="SaborLocalRC" 
          width={150} 
          height={40} 
          className={cn("object-contain max-w-[120px] sm:max-w-[150px]", isDark ? "hidden" : "block")}
          priority 
          style={{height: 'auto'}} 
        />
      </>
    );
  };
  
  return (
    <header className={cn(
      "fixed top-0 z-50 w-full transition-all duration-300 rounded-b-2xl",
      scrolled 
        ? "bg-background shadow-md border-b border-border" 
        : "bg-transparent shadow-none border-b border-transparent"
    )}>
      <div className="container mx-auto flex h-16 sm:h-20 items-center justify-between gap-1 px-2 sm:px-4">
        
        <div className={cn(
          "flex-shrink-0 transition-all duration-300 ease-in-out",
          isMobileSearchOpen && 'hidden'
        )}>
          <Link href="/" onClick={handleLogoClick} className="flex items-center">
            {renderLogo()}
          </Link>
        </div>

        <div className={cn("flex-1 w-full flex", isMobileSearchOpen ? "justify-center" : "justify-center sm:justify-end")}>
           <div className={cn(
            "relative w-full transition-all duration-300", 
            isMobileSearchOpen ? 'max-w-full' : 'max-w-full sm:max-w-xl hidden sm:block'
          )}>
             <div
              className={cn(
                "absolute inset-0 rounded-full transition-colors",
                scrolled || isMobileSearchOpen ? "bg-background border border-input" : "bg-black/20 border border-white/20 backdrop-blur-sm"
              )}
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none text-muted-foreground" />
            
            {!(searchQuery && searchQuery.length > 0) && !isMobileSearchOpen && (
              <div className="absolute left-10 top-1/2 -translate-y-1/2 h-5 flex items-center overflow-hidden pointer-events-none text-muted-foreground">
                <span className='text-sm mr-1'>Buscar</span>
                <AnimatedSearchPlaceholder />
              </div>
            )}
            
            <Input
              type="search"
              placeholder={isMobileSearchOpen ? "Buscar..." : ""}
              className={cn(
                "relative w-full pl-10 pr-10 h-10 rounded-full bg-transparent border-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden text-foreground"
              )}
              value={searchQuery || ''}
              onChange={(e) => setSearchQuery ? setSearchQuery(e.target.value) : null}
              autoFocus={isMobileSearchOpen}
            />
            
            {(isMobileSearchOpen || (searchQuery && searchQuery.length > 0)) && (
              <Button 
                type="button"
                variant="ghost" 
                size="icon" 
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full h-8 w-8 hover:bg-accent text-foreground"
                onClick={handleCloseSearch}
                aria-label="Cerrar búsqueda"
              >
                <X className="h-5 w-5"/>
              </Button>
            )}
          </div>
          
           {!isMobileSearchOpen && (
             <div className="flex items-center gap-1">
               {setSearchQuery !== undefined && (
                <div className="sm:hidden">
                  <Button 
                    type="button"
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 rounded-full hover:bg-transparent" 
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
                      className="text-muted-foreground"
                    >
                      <Search className="h-5 w-5"/>
                    </motion.div>
                  </Button>
                </div>
              )}
               <div className="flex items-center text-foreground">
                <ActionButtons />
              </div>
            </div>
           )}
        </div>

      </div>
    </header>
  );
}, (prevProps, nextProps) => {
    return prevProps.searchQuery === nextProps.searchQuery && prevProps.startTransparent === nextProps.startTransparent;
});
Header.displayName = 'Header';

    