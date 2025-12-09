"use client";

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Home, Bell, User as UserIcon, ArrowLeft, Star } from "lucide-react";
import type { UserProfile } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { NotificationsModal } from "@/components/notifications-modal";
import { useCallback, useEffect, useState } from "react";

interface SellerHeaderProps {
  userProfile: UserProfile;
}

export function SellerHeader({ userProfile }: SellerHeaderProps) {
  const router = useRouter();
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  const displaySeller = userProfile.seller_profile || {
    storeName: userProfile.name || "Nuevo Vendedor",
    avatar: userProfile.avatar || '',
    reputation: { average: 0, count: 0 },
  };

  const handleScroll = useCallback(() => {
    const currentScrollY = window.scrollY;
    if (currentScrollY > lastScrollY && currentScrollY > 80) { // Scrolling down
      setIsHeaderVisible(false);
    } else { // Scrolling up
      setIsHeaderVisible(true);
    }
    setLastScrollY(currentScrollY);
  }, [lastScrollY]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  return (
    <>
      {/* Header flotante para móvil */}
      <div className={cn(
        "md:hidden fixed top-0 left-0 right-0 z-50 transition-transform duration-300",
        isHeaderVisible ? "translate-y-0" : "-translate-y-full"
      )}>
        <div className="container mx-auto flex items-center justify-between h-16 px-2">
            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 text-foreground" onClick={() => router.back()}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-full px-4 py-2">
              <span className="font-semibold text-sm text-foreground">Panel Vendedor</span>
            </div>

            <div className="flex items-center gap-1">
              <Link href="/" passHref>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 text-foreground"><Home className="w-5 h-5" /></Button>
              </Link>
              <NotificationsModal>
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 text-foreground"><Bell className="w-5 h-5" /></Button>
              </NotificationsModal>
            </div>
        </div>
      </div>
      
      {/* Espaciador para el header fijo en móvil */}
      <div className="h-16 md:hidden" />
      
      {/* Hero Section */}
      <div className="bg-transparent text-foreground md:pt-24 pb-4 md:pb-4 relative">
        <div className="container mx-auto px-4 relative z-10">
          <h1 className="text-3xl font-bold hidden md:block mb-6 text-foreground">Panel de Vendedor</h1>
          <div className="flex items-center gap-4 md:gap-6">
            <Avatar className="h-20 w-20 md:h-24 md:w-24 border-4 border-background shadow-xl">
              <AvatarImage src={displaySeller.avatar || undefined} className="object-cover" />
              <AvatarFallback className="bg-muted text-muted-foreground text-2xl"><UserIcon /></AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold truncate">{displaySeller.storeName}</h2>
              <div className="flex items-center gap-2 mt-1 text-muted-foreground text-sm">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <span className="font-medium text-foreground">{displaySeller.reputation?.average.toFixed(1) || "Nuevo"}</span>
                <span>•</span>
                <span className="truncate">{userProfile.email}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
