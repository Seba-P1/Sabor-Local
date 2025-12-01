
"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { Loader2, LayoutDashboard, Home } from "lucide-react";

// UI Components
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

// Feature Components (Code-Splitted)
import { SellerHeader } from "@/components/seller/seller-header";
import { DashboardOverview } from "@/components/seller/dashboard-overview";
import { ProductManager } from "@/components/seller/product-manager";
import { OrdersManager } from "@/components/seller/orders-manager";
import { SellerProfileForm } from "@/components/seller/seller-profile-form";
import { MercadoPagoConnect } from "@/components/seller/mercadopago-connect";
import { WorkingHoursManager } from "@/components/working-hours-manager";
import type { UserProfile } from "@/types";

// ========================================
// COMPONENTE PRINCIPAL
// ========================================

export default function SellerDashboardPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <DashboardContent />
    </Suspense>
  );
}

function DashboardContent() {
  // ========================================
  // HOOKS (DEBEN ESTAR ANTES DE CUALQUIER RETURN)
  // ========================================
  const { user, userProfile, isLoading: isAuthLoading, refreshProfile, updateUserProfile } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");

  // ========================================
  // EFECTOS (TAMBIÉN SON HOOKS)
  // ========================================
  
  // GUARD 1: Authentication Check
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login?redirect=/dashboard/vendedor");
    }
  }, [isAuthLoading, user, router]);

  // EFECTO: Manejo de Retorno de Mercado Pago
  useEffect(() => {
    const mpStatus = searchParams?.get('mp_status');
    
    if (mpStatus === 'connected') {
      toast({
        title: "¡Cuenta conectada!",
        description: "Tu cuenta de Mercado Pago se ha vinculado correctamente.",
      });
      router.replace('/dashboard/vendedor');
    } else if (mpStatus === 'error' || mpStatus === 'error_token' || mpStatus === 'error_params') {
      toast({
        variant: "destructive",
        title: "Error de conexión",
        description: "No se pudo conectar tu cuenta. Intenta de nuevo.",
      });
      router.replace('/dashboard/vendedor');
    }
  }, [searchParams, router, toast]);

  // ========================================
  // RETORNOS ANTICIPADOS (GUARD CLAUSES)
  // ========================================
  
  // GUARD 2: Loading State
  if (isAuthLoading || !userProfile) {
    return <LoadingState />;
  }

  // GUARD 3: Seller Role Check
  if (!userProfile.roles?.includes("seller")) {
    return <SellerActivationState onRefresh={refreshProfile} />;
  }

  // ========================================
  // LÓGICA DEL COMPONENTE
  // ========================================
  
  const handleScheduleSave = async (data: Partial<Pick<UserProfile, 'seller_profile'>>) => {
      await updateUserProfile(data);
      toast({ title: "Horarios guardados" });
  };
  
  // ========================================
  // RENDER PRINCIPAL
  // ========================================

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-10">
      {/* Header Sticky */}
      <SellerHeader userProfile={userProfile} />

      {/* Main Content */}
      <main className="container mx-auto max-w-7xl p-4 space-y-6">
        {/* Mercado Pago Connect Banner */}
        <MercadoPagoConnect seller={userProfile} />

        {/* Tabs Navigation */}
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

          <TabsContent value="overview" className="animate-in fade-in-50 duration-300">
            <DashboardOverview sellerId={user!.id} />
          </TabsContent>
          <TabsContent value="orders" className="animate-in fade-in-50 duration-300">
            <OrdersManager sellerId={user!.id} />
          </TabsContent>
          <TabsContent value="products" className="animate-in fade-in-50 duration-300">
            <ProductManager sellerId={user!.id} />
          </TabsContent>
           <TabsContent value="schedule">
            {userProfile.seller_profile && (
             <WorkingHoursManager seller={userProfile.seller_profile} onSave={handleScheduleSave} />
            )}
          </TabsContent>
          <TabsContent value="profile" className="animate-in fade-in-50 duration-300">
            <SellerProfileForm initialData={userProfile} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

// ========================================
// SUB-COMPONENTES DE ESTADOS
// ========================================

function LoadingState() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-neutral-950" data-testid="loading-state">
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
    <div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-neutral-950 p-4 text-center" data-testid="activation-state">
      <div className="rounded-full bg-yellow-500/20 p-4"><LayoutDashboard className="h-10 w-10 text-yellow-500" /></div>
      <h2 className="text-xl font-bold text-white">Activando cuenta de vendedor...</h2>
      <p className="max-w-md text-muted-foreground">Tu usuario ha sido registrado, pero estamos sincronizando tus permisos. Si esto persiste, por favor recarga la página.</p>
      <div className="flex gap-3">
        <Button onClick={handleRefresh} variant="outline" disabled={isRefreshing}>{isRefreshing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Recargar Perfil</Button>
        <Button onClick={() => router.push("/")} variant="ghost" className="text-sm"><Home className="mr-2 h-4 w-4" />Volver al inicio</Button>
      </div>
    </div>
  );
}
