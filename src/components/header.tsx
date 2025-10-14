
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

interface MenuOption {
  label?: string;
  icon?: JSX.Element;
  action?: () => void;
  href?: string;
  showIf: boolean;
  type?: 'separator';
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

  const menuOptions: MenuOption[] = [
    {
      label: "Mis Compras",
      icon: <ClipboardList className="mr-2 h-4 w-4" />,
      action: () => router.push('/mis-compras'),
      showIf: true
    },
     {
      label: "Mi Perfil",
      icon: <UserIcon className="mr-2 h-4 w-4" />,
      action: () => router.push('/mi-perfil'),
      showIf: true
    },
    {
      label: "Mis Direcciones",
      icon: <MapPin className="mr-2 h-4 w-4" />,
      action: () => router.push('/mis-direcciones'),
      showIf: true
    },
    {
      type: 'separator',
      showIf: !!(userProfile?.roles?.seller || userProfile?.roles?.delivery_person)
    },
    {
      label: "Panel de Vendedor",
      icon: <Store className="mr-2 h-4 w-4" />,
      action: () => router.push('/dashboard/vendedor'),
      showIf: !!userProfile?.roles?.seller
    },
    {
      label: "Panel de Repartidor",
      icon: <Bike className="mr-2 h-4 w-4" />,
      action: () => router.push('/dashboard/repartidor'),
      showIf: !!userProfile?.roles?.delivery_person
    },
    {
      type: 'separator',
      showIf: true
    },
    {
      label: "Centro de Ayuda",
      icon: <HelpCircle className="mr-2 h-4 w-4" />,
      action: () => router.push('/legal'),
      showIf: true
    }
  ];

  useEffect(() => {
    if (userProfile) {
      console.log('=== DEBUG HEADER ===');
      console.log('userProfile completo:', userProfile);
      console.log('userProfile.roles:', userProfile.roles);
      console.log('¿Es vendedor?:', userProfile?.roles?.seller);
      console.log('¿Es repartidor?:', userProfile?.roles?.delivery_person);
      console.log('Tipo de roles:', typeof userProfile.roles);
      console.log('===================');
    }
  }, [userProfile]);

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
                         <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2" onClick={() => setIsMobileSearchOpen(false)}>
                            <X className="h-5 w-5"/>
                         </Button>
                    </div>
                ) : (
                    <div className="flex justify-end">
                        <Button variant="ghost" size="icon" onClick={() => setIsMobileSearchOpen(true)}>
                            <Search className="h-6 w-6"/>
                        </Button>
                    </div>
                )}
              </div>
          </div>
        )}

        <div className={cn("flex flex-shrink-0 items-center justify-end space-x-1 sm:space-x-2", { 'hidden sm:flex': isMobileSearchOpen })}>
          <CartSheet>
             <Button variant="ghost" size="icon" className="relative shrink-0">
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
                  if (!option.showIf) return null;
                  if (option.type === 'separator') return <DropdownMenuSeparator key={`separator-${index}`} />;
                  return (
                    <DropdownMenuItem key={option.label} onClick={option.action}>
                      {option.icon}
                      <span>{option.label}</span>
                    </DropdownMenuItem>
                  )
                })}
                 <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                      {theme === 'dark' ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                      <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}</span>
                  </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Cerrar sesión
                </DropdownMenuItem>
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
