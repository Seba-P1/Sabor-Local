
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, LogOut, Search, ShoppingCart, User as UserIcon, Store, ClipboardList, Bike, HelpCircle } from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/hooks/use-auth";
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

export function Header() {
  const { user, loading, setSearchQuery, searchQuery } = useAuth();
  const { clearCart, cartCount } = useCart();
  const router = useRouter();

  const handleLogout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      clearCart();
      router.push('/login');
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };
  
  const handleNavigateToBuyerDashboard = () => {
    router.push('/dashboard/comprador');
  };

  const handleNavigateToSellerDashboard = () => {
    router.push('/dashboard/vendedor');
  };

  const handleNavigateToDeliveryDashboard = () => {
    router.push('/dashboard/repartidor');
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center">
        <Link href="/" className="flex items-center space-x-2 mr-6">
          <Flame className="h-8 w-8 text-red-500" />
          <span className="font-bold text-xl font-headline hidden sm:inline-block">
            SaborLocalRC
          </span>
        </Link>

        <div className="flex-1">
           <div className="relative w-full max-w-lg">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar locales o productos..."
                className="w-full pl-10 h-10 rounded-full bg-muted border-transparent focus:bg-white focus:border-border"
                value={searchQuery || ''}
                onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
              />
            </div>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-4 ml-4">
          <CartSheet>
             <Button variant="ghost" size="icon" className="relative shrink-0">
                <ShoppingCart className="h-6 w-6" />
                {cartCount > 0 && (
                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 w-5 rounded-full flex items-center justify-center p-0 text-xs bg-red-500">
                    {cartCount}
                    </Badge>
                )}
                <span className="sr-only">Ver carrito</span>
            </Button>
          </CartSheet>

          {loading ? (
             <Avatar className="h-9 w-9">
                <AvatarFallback>?</AvatarFallback>
             </Avatar>
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full shrink-0">
                    <Avatar className="h-9 w-9">
                        <AvatarImage src={user.photoURL ?? ""} alt={user.displayName ?? "Usuario"} />
                        <AvatarFallback>
                            {user.email?.[0].toUpperCase() ?? <UserIcon/>}
                        </AvatarFallback>
                    </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none truncate">
                      {user.displayName ?? 'Mi Cuenta'}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground truncate">
                      {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                 <DropdownMenuItem onClick={() => router.push('/')} className="cursor-pointer">
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    <span>Ir a Comprar</span>
                 </DropdownMenuItem>
                 <DropdownMenuItem onClick={handleNavigateToBuyerDashboard} className="cursor-pointer">
                  <ClipboardList className="mr-2 h-4 w-4" />
                  <span>Mis Pedidos</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleNavigateToSellerDashboard} className="cursor-pointer">
                  <Store className="mr-2 h-4 w-4" />
                  <span>Panel de Vendedor</span>
                </DropdownMenuItem>
                 <DropdownMenuItem onClick={handleNavigateToDeliveryDashboard} className="cursor-pointer">
                  <Bike className="mr-2 h-4 w-4" />
                  <span>Panel de Repartidor</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                 <DropdownMenuItem onClick={() => router.push('/legal')} className="cursor-pointer">
                    <HelpCircle className="mr-2 h-4 w-4" />
                    <span>Centro de Ayuda</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-500 focus:text-red-500">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Cerrar sesión</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
             auth && <Button onClick={() => router.push("/login")} size="sm" variant="ghost">
              Ingresar
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
