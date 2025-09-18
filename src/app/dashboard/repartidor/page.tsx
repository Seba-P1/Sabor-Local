
'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, getDocs, doc, updateDoc, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthState } from '@/hooks/useAuthState';
import { Header } from '@/components/header';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useShippingAlerts } from '@/hooks/use-shipping-alerts';
import { Bell, Bike, Check, Package, XCircle, Loader2, User as UserIcon, Star, Frown, ChevronDown } from 'lucide-react';
import { es } from 'date-fns/locale';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { ZONAS_RIO_COLORADO } from '@/lib/constants';
import { AuthLoader } from '@/components/auth-loader';
import type { ShippingAlert } from '@/types';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from '@/lib/utils';


function AlertCard({ alert, onAccept }: { alert: ShippingAlert, onAccept: (alertId: string) => void }) {
    const [isAccepting, setIsAccepting] = useState(false);
    
    const handleAccept = async () => {
        setIsAccepting(true);
        await onAccept(alert.id);
        // No es necesario setIsAccepting(false) porque el componente desaparecerá de la lista
    }

    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
        };

    const timeAgo = formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true, locale: es });

    return (
        <Card className="p-4">
            <CardHeader className="p-0 mb-4">
                <CardTitle className="text-md flex justify-between items-center">
                    <span>{alert.deliveryAddress}</span>
                    <Badge variant="secondary">{alert.zone}</Badge>
                </CardTitle>
                <CardDescription className="text-xs">{timeAgo}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                 <div className="flex justify-between items-center text-sm">
                    <span>Total del Pedido:</span>
                    <span className="font-bold text-lg">{formatPrice(alert.total)}</span>
                 </div>
            </CardContent>
            <CardFooter className="p-0 pt-4">
                <Button onClick={handleAccept} className="w-full bg-green-600 hover:bg-green-700" disabled={isAccepting}>
                    {isAccepting ? <Loader2 className="animate-spin" /> : <Check className="mr-2"/>}
                    Aceptar Envío
                </Button>
            </CardFooter>
        </Card>
    );
}

function AcceptedAlertCard({ alert, onUpdate }: { alert: ShippingAlert, onUpdate: (alertId: string, status: 'completed' | 'cancelled') => void }) {
    const [isUpdating, setIsUpdating] = useState(false);

    const handleUpdate = async (status: 'completed' | 'cancelled') => {
        setIsUpdating(true);
        await onUpdate(alert.id, status);
    }
    
    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
        };

    return (
        <Card className="p-4 bg-blue-50 border-blue-200">
             <CardHeader className="p-0 mb-4">
                <CardTitle className="text-md">{alert.deliveryAddress}</CardTitle>
                <CardDescription className="text-xs">Aceptado</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                 <div className="flex justify-between items-center text-sm">
                    <span>Total del Pedido:</span>
                    <span className="font-bold text-lg">{formatPrice(alert.total)}</span>
                 </div>
            </CardContent>
            <CardFooter className="p-0 pt-4 grid grid-cols-2 gap-2">
                <Button onClick={() => handleUpdate('completed')} size="sm" className="bg-green-600 hover:bg-green-700" disabled={isUpdating}>
                    <Check/> Entregado
                </Button>
                <Button onClick={() => handleUpdate('cancelled')} size="sm" variant="destructive" disabled={isUpdating}>
                    <XCircle/> Cancelar
                </Button>
            </CardFooter>
        </Card>
    )
}


export default function DeliveryDashboardPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuthState();
  const { userProfile, updateUserProfile } = useUser();
  const router = useRouter();
  const [pendingAlerts, setPendingAlerts] = useState<ShippingAlert[]>([]);
  const [acceptedAlerts, setAcceptedAlerts] = useState<ShippingAlert[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedZones, setSelectedZones] = useState<string[]>([]);
  const { acceptShippingAlert, updateShippingAlertStatus } = useShippingAlerts();
  const { toast } = useToast();

   useEffect(() => {
    if (userProfile?.workZones) {
      setSelectedZones(userProfile.workZones);
    }
  }, [userProfile]);

  useEffect(() => {
    if (authLoading) {
      console.log('⏳ Waiting for auth...');
      return;
    }

    if (!isAuthenticated || !user) {
      console.log('❌ User not authenticated, redirecting to login');
      router.push('/login?redirect=/dashboard/repartidor');
      return;
    }

    console.log('✅ User authenticated, setting up listeners...');
    setLoadingAlerts(true);
    setError(null);

    // Listener for pending alerts
    const qPending = query(collection(db, "alerts"), where("status", "==", "pending"), orderBy("createdAt", "desc"));
    const unsubscribePending = onSnapshot(qPending, (snapshot) => {
        const alerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
        setPendingAlerts(alerts);
        setLoadingAlerts(false);
    }, (err) => {
        console.error("💥 Error fetching pending alerts:", err);
        setError("No se pudieron cargar las alertas de envío disponibles.");
        setLoadingAlerts(false);
    });

    // Listener for alerts accepted by the current delivery person
    const qAccepted = query(collection(db, "alerts"), where("deliveryPersonId", "==", user.uid), orderBy("createdAt", "desc"));
    const unsubscribeAccepted = onSnapshot(qAccepted, (snapshot) => {
        const alerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
        setAcceptedAlerts(alerts.filter(a => a.status === 'accepted'));
    }, (err) => {
        console.error("💥 Error fetching accepted alerts:", err);
        setError("No se pudieron cargar tus envíos aceptados.");
    });

    return () => {
      console.log('🧹 Cleaning up listeners...');
      unsubscribePending();
      unsubscribeAccepted();
    };
  }, [isAuthenticated, authLoading, user, router]);

  const handleAvailabilityToggle = (isAvailable: boolean) => {
    if (userProfile) {
       updateUserProfile({ isAvailable });
    }
  };

  const handleZoneToggle = (zone: string) => {
    const newZones = selectedZones.includes(zone)
      ? selectedZones.filter(z => z !== zone)
      : [...selectedZones, zone];
    setSelectedZones(newZones);
  };

  const handleSaveSettings = () => {
    if (userProfile) {
        updateUserProfile({ workZones: selectedZones });
        toast({ title: "Ajustes guardados", description: "Tus zonas de trabajo han sido actualizadas." });
    }
  };

  const handleAcceptAlert = async (alertId: string) => {
    if (!user) return;
    try {
      await acceptShippingAlert(alertId, user.uid);
      toast({ title: "¡Envío aceptado!", description: "El envío ahora aparece en la pestaña 'Mis Envíos'." });
    } catch(err: any) {
      toast({ variant: 'destructive', title: "Error", description: err.message || "No se pudo aceptar el envío."});
    }
  };

  const handleUpdateAlert = async (alertId: string, status: 'completed' | 'cancelled') => {
    await updateShippingAlertStatus(alertId, status);
    toast({ title: `Envío ${status === 'completed' ? 'completado' : 'cancelado'}`, description: "El estado del envío ha sido actualizado." });
  };
  
  if (authLoading || (!userProfile && isAuthenticated)) {
    return <AuthLoader />;
  }

  const filteredPendingAlerts = pendingAlerts.filter(alert =>
    userProfile?.isAvailable && (userProfile?.workZones?.length === 0 || userProfile?.workZones?.includes(alert.zone || 'Centro'))
  );

  return (
    <>
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <h1 className="text-2xl sm:text-3xl font-bold font-headline mb-6 sm:mb-8">Panel de Repartidor</h1>
        
         {error && (
             <div className="p-4 bg-destructive/10 text-destructive border border-destructive/50 rounded-lg mb-4">
                <p className="font-bold">Error de Carga</p>
                <p className="text-sm">{error}</p>
             </div>
        )}

        <Tabs defaultValue="available" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="available">Nuevos Envíos</TabsTrigger>
                <TabsTrigger value="current">Mis Envíos</TabsTrigger>
                <TabsTrigger value="settings">Mi Perfil</TabsTrigger>
            </TabsList>
            <TabsContent value="available" className="mt-4">
                 <Card>
                    <CardHeader>
                        <CardTitle>Envíos Disponibles</CardTitle>
                        <CardDescription>Estos son los pedidos que los vendedores necesitan que se entreguen. ¡Acepta uno!</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {loadingAlerts ? (
                            <div className="flex items-center justify-center p-10"><Loader2 className="animate-spin h-8 w-8 text-primary"/></div>
                        ) : filteredPendingAlerts.length > 0 ? (
                            filteredPendingAlerts.map(alert => <AlertCard key={alert.id} alert={alert} onAccept={handleAcceptAlert} />)
                        ) : (
                             <div className="text-center py-10 text-muted-foreground">
                                <Bell className="mx-auto h-12 w-12" />
                                <h3 className="mt-4 text-lg font-semibold">No hay envíos disponibles</h3>
                                <p className="mt-2 text-sm">
                                     {userProfile?.isAvailable
                                        ? 'Cuando un vendedor solicite una entrega en tus zonas, aparecerá aquí.'
                                        : 'Activa tu disponibilidad en la pestaña "Mi Perfil" para ver nuevos envíos.'
                                    }
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="current" className="mt-4">
                 <Card>
                    <CardHeader>
                        <CardTitle>Mis Envíos Aceptados</CardTitle>
                        <CardDescription>Estos son los envíos que te comprometiste a entregar.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       {acceptedAlerts.length > 0 ? (
                           acceptedAlerts.map(alert => <AcceptedAlertCard key={alert.id} alert={alert} onUpdate={handleUpdateAlert} />)
                       ) : (
                            <div className="text-center py-10 text-muted-foreground">
                               <Frown className="mx-auto h-12 w-12" />
                               <h3 className="mt-4 text-lg font-semibold">No tienes envíos en curso</h3>
                               <p className="mt-2 text-sm">Acepta un envío de la pestaña "Nuevos Envíos" para verlo aquí.</p>
                           </div>
                       )}
                   </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="settings" className="mt-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Mi Perfil de Repartidor</CardTitle>
                        <CardDescription>Configura tu disponibilidad y las zonas donde quieres trabajar.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex items-center justify-between rounded-lg border p-4">
                            <div>
                                <Label htmlFor="availability-switch" className="text-base">Disponibilidad</Label>
                                <p className="text-sm text-muted-foreground">Actívalo para recibir notificaciones de nuevos envíos.</p>
                            </div>
                            <Switch
                                id="availability-switch"
                                checked={userProfile?.isAvailable ?? false}
                                onCheckedChange={handleAvailabilityToggle}
                                disabled={!userProfile}
                            />
                        </div>
                        <div className="space-y-3">
                            <Label className="text-base">Mis Zonas de Trabajo</Label>
                            <p className="text-muted-foreground text-sm">
                                Selecciona las zonas donde quieres recibir alertas de envíos. Si no seleccionas ninguna, recibirás de todas las zonas.
                            </p>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="w-full justify-between">
                                        <span>
                                            {selectedZones.length === 0
                                                ? "Todas las zonas"
                                                : selectedZones.length === 1
                                                ? selectedZones[0]
                                                : `${selectedZones.length} zonas seleccionadas`}
                                        </span>
                                        <ChevronDown className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-full sm:w-[--radix-dropdown-menu-trigger-width]">
                                    <DropdownMenuLabel>Seleccionar Zonas</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {ZONAS_RIO_COLORADO.map(zone => (
                                        <DropdownMenuCheckboxItem
                                            key={zone}
                                            checked={selectedZones.includes(zone)}
                                            onCheckedChange={() => handleZoneToggle(zone)}
                                            onSelect={(e) => e.preventDefault()} // Prevent closing on select
                                        >
                                            {zone}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button onClick={handleSaveSettings} disabled={!userProfile} className="w-full sm:w-auto">Guardar Cambios</Button>
                    </CardFooter>
                </Card>
            </TabsContent>
        </Tabs>
      </main>
    </>
  );
}
