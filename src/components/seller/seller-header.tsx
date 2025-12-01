
"use client";

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Home, Bell, User as UserIcon, ArrowLeft, Star } from "lucide-react";
import type { UserProfile } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { NotificationsModal } from "@/components/notifications-modal";
import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";

interface SellerHeaderProps {
  userProfile: UserProfile;
}

export function SellerHeader({ userProfile }: SellerHeaderProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { updateUserProfile } = useUser();
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);

  const displaySeller = userProfile.seller_profile || {
    storeName: userProfile.name || "Nuevo Vendedor",
    avatar: userProfile.avatar || '',
    reputation: { average: 0, count: 0 },
  };

  const isManuallyOpen = userProfile.seller_profile?.manualStatus === 'open';

  const handleAvailabilityToggle = useCallback(async (isAvailable: boolean) => {
    const newStatus = isAvailable ? 'open' : 'closed';
    await updateUserProfile({ seller_profile: { manualStatus: newStatus }});
    toast({ title: isAvailable ? "Tienda Abierta" : "Tienda Cerrada" });
  }, [updateUserProfile, toast]);
  
  const handleScroll = useCallback(() => {
    setIsHeaderVisible(window.scrollY <= 50);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  return (
    <>
      {/* Header Móvil */}
      <div className={cn(
        "md:hidden fixed top-0 left-0 right-0 z-50 transition-all duration-300 bg-background/80 backdrop-blur-md border-b",
        isHeaderVisible ? "translate-y-0" : "-translate-y-full"
      )}>
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <span className="font-semibold text-sm">Panel Vendedor</span>
          <div className="flex items-center gap-1">
            <Link href="/" passHref>
                <Button variant="ghost" size="icon"><Home className="w-5 h-5" /></Button>
            </Link>
            <NotificationsModal>
              <Button variant="ghost" size="icon"><Bell className="w-5 h-5" /></Button>
            </NotificationsModal>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="bg-primary md:bg-transparent text-white md:text-foreground pt-16 md:pt-24 pb-12 md:pb-4 rounded-b-[2rem] md:rounded-none shadow-lg md:shadow-none relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10 md:hidden pointer-events-none" />
        <div className="container mx-auto px-4 relative z-10">
          <h1 className="text-3xl font-bold hidden md:block mb-6">Panel de Vendedor</h1>
          <div className="flex items-center gap-4 md:gap-6">
            <Avatar className="h-20 w-20 md:h-24 md:w-24 border-4 border-white/20 shadow-xl">
              <AvatarImage src={displaySeller.avatar || undefined} className="object-cover" />
              <AvatarFallback className="bg-neutral-200 text-neutral-500 text-2xl"><UserIcon /></AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold truncate">{displaySeller.storeName}</h2>
              <div className="flex items-center gap-2 mt-1 opacity-90 text-sm">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <span className="font-medium">{displaySeller.reputation?.average.toFixed(1) || "Nuevo"}</span>
                <span>•</span>
                <span className="truncate">{userProfile.email}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
       {/* Store Status Toggle */}
      <div className="container mx-auto px-4 -mt-6 md:mt-6 mb-8 relative z-20">
        <Card className="flex items-center justify-between p-4 shadow-lg border-none bg-card/95 backdrop-blur-sm">
          <div className="flex items-center gap-3">
             <div className={cn("w-3 h-3 rounded-full animate-pulse", isManuallyOpen ? "bg-green-500" : "bg-red-500")} />
             <div className="flex flex-col">
                <span className="font-semibold text-sm sm:text-base">Estado de la Tienda</span>
                <span className="text-xs text-muted-foreground">{isManuallyOpen ? "Recibiendo pedidos" : "Cerrado temporalmente"}</span>
             </div>
          </div>
          <Switch
            checked={isManuallyOpen}
            onCheckedChange={handleAvailabilityToggle}
          />
        </Card>
      </div>
    </>
  );
}
