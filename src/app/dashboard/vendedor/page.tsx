"use client";

import { useEffect, useState, Suspense, useCallback } from "react";
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { Loader2, LayoutDashboard, Home, ShoppingBag, Package, Clock, User as UserIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

// UI Components
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

// Feature Components
import { SellerHeader } from "@/components/seller/seller-header";
import { MercadoPagoConnect } from "@/components/seller/mercadopago-connect";
import type { UserProfile } from "@/types";
import { SellerProfileForm } from "@/components/seller/seller-profile-form";
import { motion, AnimatePresence } from 'framer-motion';


// Dynamic Imports for Tab Components
const DashboardOverview = dynamic(() => import('@/components/seller/dashboard-overview').then(mod => mod.DashboardOverview), {
  loading: () => <DashboardSkeleton />,
});
const ProductManager = dynamic(() => import('@/components/seller/product-manager').then(mod => mod.ProductManager), {
  loading: () => <DashboardSkeleton />,
});
const OrdersManager = dynamic(() => import('@/components/seller/orders-manager').then(mod => mod.OrdersManager), {
  loading: () => <DashboardSkeleton />,
});
const WorkingHoursManager = dynamic(() => import('@/components/working-hours-manager').then(mod => mod.WorkingHoursManager), {
  loading: () => <DashboardSkeleton />,
});

// ========================================
// SKELETON & LOADING STATES
// ========================================

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-24 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background" data-testid="loading-state">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground">Verificando sesión...</p>
      </div>
    </div>
  );
}

function SellerActivationState({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 2000);
  }, [onRefresh]);

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-background p-4 text-center" data-testid="activation-state">
      <div className="rounded-full bg-yellow-500/20 p-4"><LayoutDashboard className="h-10 w-10 text-yellow-500" /></div>
      <h2 className="text-xl font-bold text-foreground">Activando cuenta de vendedor...</h2>
      <p className="max-w-md text-muted-foreground">Tu usuario ha sido registrado, pero estamos sincronizando tus permisos. Si esto persiste, por favor recarga la página.</p>
      <div className="flex gap-3">
        <Button onClick={handleRefresh} variant="outline" disabled={isRefreshing}>{isRefreshing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Recargar Perfil</Button>
        <Button onClick={() => router.push("/")} variant="ghost" className="text-sm"><Home className="mr-2 h-4 w-4" />Volver al inicio</Button>
      </div>
    </div>
  );
}

const TABS = [
    { id: "overview", label: "Resumen", icon: LayoutDashboard },
    { id: "orders", label: "Pedidos", icon: ShoppingBag },
    { id: "products", label: "Productos", icon: Package },
    { id: "schedule", label: "Horarios", icon: Clock },
    { id: "profile", label: "Mi Perfil", icon: UserIcon }
];

const DesktopNav = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) => {
    return (
        <aside className="w-64 flex-shrink-0 p-4 space-y-2 border-r border-border">
             <h2 className="text-2xl font-bold px-3 pt-4 pb-2 text-foreground">Panel de Vendedor</h2>
            {TABS.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                        "w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-colors",
                        activeTab === tab.id
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                >
                    <tab.icon className="h-5 w-5" />
                    <span>{tab.label}</span>
                </button>
            ))}
        </aside>
    );
};

// ========================================
// MAIN COMPONENT
// ========================================

function DashboardContent() {
  const { user, userProfile, isLoading: isAuthLoading, refreshProfile, updateUserProfile } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || "overview");

  const handleSetTab = (tab: string) => {
    setActiveTab(tab);
    window.history.replaceState(null, '', `/dashboard/vendedor?tab=${tab}`);
  };


  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login?redirect=/dashboard/vendedor");
    }
  }, [isAuthLoading, user, router]);

  useEffect(() => {
    const mpStatus = searchParams?.get('mp_status');
    if (mpStatus) {
      if (mpStatus === 'connected') {
        toast({
          title: "¡Cuenta conectada!",
          description: "Tu cuenta de Mercado Pago se ha vinculado correctamente.",
        });
      } else if (mpStatus.startsWith('error')) {
        toast({
          variant: "destructive",
          title: "Error de conexión",
          description: "No se pudo conectar tu cuenta. Intenta de nuevo.",
        });
      }
      // Limpia la URL para evitar que el toast aparezca en cada recarga
      router.replace('/dashboard/vendedor');
    }
  }, [searchParams, router, toast]);

  if (isAuthLoading || !userProfile) {
    return <LoadingState />;
  }

  // Verifica si el usuario tiene el rol de 'seller'. Si no, muestra el estado de activación.
  if (!userProfile.roles?.includes("seller")) {
    return <SellerActivationState onRefresh={refreshProfile} />;
  }

  const handleScheduleSave = async (data: Partial<Pick<UserProfile, 'seller_profile'>>) => {
      await updateUserProfile(data);
      toast({ title: "Horarios guardados" });
  };

  return (
    <div className="min-h-screen bg-background">
       {userProfile && <SellerHeader userProfile={userProfile} />}

        {/* Layout para Escritorio */}
        <div className="hidden md:flex pt-20 h-screen">
            <DesktopNav activeTab={activeTab} setActiveTab={handleSetTab} />
            <main className="flex-1 overflow-y-auto p-6 space-y-6">
                 {activeTab !== 'profile' && userProfile && <MercadoPagoConnect seller={userProfile} />}
                <div>
                    {activeTab === "overview" && user?.id && <DashboardOverview sellerId={user.id} />}
                    {activeTab === "orders" && user?.id && <OrdersManager sellerId={user.id} />}
                    {activeTab === "products" && user?.id && <ProductManager sellerId={user.id} />}
                    {activeTab === "schedule" && userProfile.seller_profile && (
                        <WorkingHoursManager seller={userProfile.seller_profile} onSave={handleScheduleSave} />
                    )}
                    {activeTab === "profile" && <SellerProfileForm />}
                </div>
            </main>
        </div>

        {/* Layout para Móvil */}
        <div className="md:hidden">
            <main className="container mx-auto max-w-7xl p-4 space-y-6 pb-24 md:pb-10">
                {activeTab !== 'profile' && userProfile && <MercadoPagoConnect seller={userProfile} />}

                <div>
                    {activeTab === "overview" && user?.id && <DashboardOverview sellerId={user.id} />}
                    {activeTab === "orders" && user?.id && <OrdersManager sellerId={user.id} />}
                    {activeTab === "products" && user?.id && <ProductManager sellerId={user.id} />}
                    {activeTab === "schedule" && userProfile.seller_profile && (
                        <WorkingHoursManager seller={userProfile.seller_profile} onSave={handleScheduleSave} />
                    )}
                    {activeTab === "profile" && <SellerProfileForm />}
                </div>
            </main>
        </div>


        {/* Bottom Navigation Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-50 h-auto bg-background/80 backdrop-blur-xl border-t border-border/50 md:hidden">
            <div className="grid h-full grid-cols-5 max-w-lg mx-auto">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => handleSetTab(tab.id)}
                        className={cn(
                            "relative inline-flex flex-col items-center justify-center px-1 py-3 transition-colors group",
                            activeTab === tab.id ? "text-primary" : "text-muted-foreground"
                        )}
                    >
                        {activeTab === tab.id && (
                            <motion.div
                                layoutId="active-nav-indicator"
                                className="absolute top-0 h-0.5 w-8 bg-primary rounded-full"
                            />
                        )}
                        <AnimatePresence>
                            <motion.div
                                key={tab.id}
                                initial={false}
                                animate={{ scale: activeTab === tab.id ? 1.1 : 1 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                            >
                                <tab.icon className="w-5 h-5 mb-1" />
                            </motion.div>
                        </AnimatePresence>
                        <span className="text-[10px] font-medium">{tab.label}</span>
                    </button>
                ))}
            </div>
        </div>
    </div>
  );
}

export default function SellerDashboardPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <DashboardContent />
    </Suspense>
  );
}
