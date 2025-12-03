"use client";

import { useEffect, useState, Suspense, lazy } from "react";
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { Loader2, LayoutDashboard, Home } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

// UI Components
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

// Feature Components (Code-Splitted with next/dynamic)
import { SellerHeader } from "@/components/seller/seller-header";
import { MercadoPagoConnect } from "@/components/seller/mercadopago-connect";
import type { UserProfile } from "@/types";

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
const SellerProfileForm = dynamic(() => import('@/components/seller/seller-profile-form').then(mod => mod.SellerProfileForm), {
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

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 2000);
  };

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

// ========================================
// MAIN COMPONENT
// ========================================

function DashboardContent() {
  const { user, userProfile, isLoading: isAuthLoading, refreshProfile, updateUserProfile } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");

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
      router.replace('/dashboard/vendedor');
    }
  }, [searchParams, router, toast]);

  if (isAuthLoading || !userProfile) {
    return <LoadingState />;
  }

  if (!userProfile.roles?.includes("seller")) {
    return <SellerActivationState onRefresh={refreshProfile} />;
  }

  const handleScheduleSave = async (data: Partial<Pick<UserProfile, 'seller_profile'>>) => {
      await updateUserProfile(data);
      toast({ title: "Horarios guardados" });
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-10">
      <SellerHeader userProfile={userProfile} />

      <main className="container mx-auto max-w-7xl p-4 space-y-6">
        <MercadoPagoConnect seller={userProfile} />

        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <div className="flex items-center justify-between overflow-x-auto pb-2 scrollbar-hide">
            <TabsList className="h-auto p-1 bg-muted/50 rounded-xl">
              <TabsTrigger value="overview" className="gap-2 py-2 px-4 rounded-lg data-[state=active]:bg-background" data-testid="tab-overview">
                <LayoutDashboard className="h-4 w-4" /> Resumen
              </TabsTrigger>
              <TabsTrigger value="orders" className="gap-2 py-2 px-4 rounded-lg data-[state=active]:bg-background" data-testid="tab-orders">
                Pedidos
              </TabsTrigger>
              <TabsTrigger value="products" className="gap-2 py-2 px-4 rounded-lg data-[state=active]:bg-background" data-testid="tab-products">
                Productos
              </TabsTrigger>
               <TabsTrigger value="schedule" className="gap-2 py-2 px-4 rounded-lg data-[state=active]:bg-background" data-testid="tab-schedule">
                Horarios
              </TabsTrigger>
              <TabsTrigger value="profile" className="gap-2 py-2 px-4 rounded-lg data-[state=active]:bg-background" data-testid="tab-profile">
                Mi Perfil
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview">
            <DashboardOverview sellerId={user.id} />
          </TabsContent>
          <TabsContent value="orders">
            <OrdersManager sellerId={user.id} />
          </TabsContent>
          <TabsContent value="products">
            <ProductManager sellerId={user.id} />
          </TabsContent>
           <TabsContent value="schedule">
            {userProfile.seller_profile && (
             <WorkingHoursManager seller={userProfile.seller_profile} onSave={handleScheduleSave} />
            )}
          </TabsContent>
          <TabsContent value="profile">
            <SellerProfileForm initialData={userProfile} />
          </TabsContent>
        </Tabs>
      </main>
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
