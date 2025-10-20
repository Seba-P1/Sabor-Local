
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Search, ShoppingCart, User as UserIcon, Store, ClipboardList, Bike, HelpCircle, Moon, Sun, X, MapPin } from "lucide-react";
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
import { useState, useEffect } from "react";
import { Skeleton } from "./ui/skeleton";
import { cn } from "@/lib/utils";

interface HeaderProps {
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
}

export function Header({ searchQuery, setSearchQuery }: HeaderProps) {
  const { user, userProfile, isLoading, logout } = useUser();
  const { cartCount, clearCart } = useCart();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    clearCart();
    await logout();
    router.push('/login');
  };
  
  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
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
  };

  useEffect(() => {
    if (userProfile) {
      console.log('=== DEBUG HEADER ===');
      console.log('userProfile completo:', userProfile);
      console.log('userProfile.roles:', userProfile.roles);
      console.log('¿Es vendedor?:', Array.isArray(userProfile?.roles) && userProfile.roles.includes('seller'));
      console.log('¿Es repartidor?:', Array.isArray(userProfile?.roles) && userProfile.roles.includes('delivery_person'));
      console.log('Tipo de roles:', typeof userProfile.roles);
      console.log('===================');
    }
  }, [userProfile]);

  const renderLogo = () => {
    if (!mounted) {
      return <Skeleton className="h-9 w-32" />;
    }
    const logoClass = "object-contain max-w-[120px] sm:max-w-[150px]";
    if (theme === 'dark') {
      return <Image src="/logo-dark.svg" alt="SaborLocalRC" width={150} height={40} className={logoClass} priority style={{height: 'auto'}} />;
    }
    return <Image src="/logo.png" alt="SaborLocalRC" width={150} height={40} className={logoClass} priority style={{height: 'auto'}} />;
  }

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
    },
    {
        label: "Panel de Repartidor",
        icon: <Bike />,
        action: () => router.push('/dashboard/repartidor'),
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
    <header className="sticky top-0 z-50 w-full border-b bg-background shadow-sm">
      <div className="container mx-auto flex h-16 sm:h-20 items-center justify-between gap-2 sm:gap-4 px-2 sm:px-4">
        
        <div className={cn("flex-shrink-0", { 'hidden sm:flex': isMobileSearchOpen })}>
          <Link href="/" onClick={handleLogoClick} className="flex items-center">
            {renderLogo()}
          </Link>
        </div>

        {setSearchQuery !== undefined && (
          <div className="flex-1 w-full flex justify-end sm:justify-center">
             <div className="relative w-full max-w-xl hidden sm:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar locales o productos..."
                  className="w-full pl-10 h-10 rounded-full bg-card border-border focus:bg-card"
                  value={searchQuery || ''}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="sm:hidden flex-1">
                {isMobileSearchOpen ? (
                    <div className="relative w-full">
                         <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Buscar..."
                            className="w-full pl-10 h-10 rounded-full bg-card border-border focus:bg-card"
                            value={searchQuery || ''}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            autoFocus
                        />
                         <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full" onClick={() => setIsMobileSearchOpen(false)}>
                            <X className="h-5 w-5"/>
                         </Button>
                    </div>
                ) : (
                    <div className="flex justify-end">
                        <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setIsMobileSearchOpen(true)}>
                            <Search className="h-6 w-6"/>
                        </Button>
                    </div>
                )}
              </div>
          </div>
        )}

        <div className={cn("flex flex-shrink-0 items-center justify-end space-x-1 sm:space-x-2", { 'hidden sm:flex': isMobileSearchOpen })}>
          <CartSheet>
             <Button variant="ghost" size="icon" className="relative shrink-0 rounded-full">
                <ShoppingCart className="h-6 w-6" />
                {cartCount > 0 && (
                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 w-5 rounded-full flex items-center justify-center p-0 text-xs">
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
                <Button variant="ghost" className="relative h-9 w-9 rounded-full flex-shrink-0">
                    <Avatar className="h-9 w-9">
                        <AvatarImage src={user.photoURL || userProfile?.avatar || ''} alt={user.displayName || "Usuario"} />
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
                
                {menuOptions.map((option, index) => {
                  if (option.type === 'separator') {
                    if ( (option.label === 'seller' && userProfile?.roles.includes('seller')) || (option.label === 'delivery' && userProfile?.roles.includes('delivery_person')) ){
                       return <DropdownMenuSeparator key={`separator-${index}`} />;
                    }
                    if(!option.label) {
                       return <DropdownMenuSeparator key={`separator-${index}`} />;
                    }
                    return null;
                  }
                  
                  const showIfResult = typeof option.showIf === 'function' ? option.showIf() : true;
                  if (!showIfResult) return null;
                  
                  return (
                    <DropdownMenuItem key={option.label} onClick={option.action} className={cn("cursor-pointer", option.className)}>
                      {option.icon}
                      <span>{option.label}</span>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button onClick={() => router.push("/")}>
                Ingresar
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
