
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import type { ShippingAlert, DeliveryPerson } from '@/types';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc } from 'firebase/firestore';

import { Header } from '@/components/header';
import { AuthLoader } from '@/components/auth-loader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useShippingAlerts } from '@/hooks/use-shipping-alerts';
import { Bell, Bike, Check, Package, XCircle, Loader2, User as UserIcon, Star, Frown } from 'lucide-react';
import { es } from 'date-fns/locale';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { ZONAS_RIO_COLORADO } from '@/lib/constants';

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
    const { user, isLoaded: userLoaded } = useAuth();
    const { userProfile, updateUserProfile, isLoading: profileLoading } = useUser();
    const router = useRouter();
    const [pendingAlerts, setPendingAlerts] = useState<ShippingAlert[]>([]);
    const [acceptedAlerts, setAcceptedAlerts] = useState<ShippingAlert[]>([]);
    const [loadingAlerts, setLoadingAlerts] = useState(true);
    const [selectedZones, setSelectedZones] = useState<string[]>([]);
    const { acceptShippingAlert, updateShippingAlertStatus } = useShippingAlerts();
    const { toast } = useToast();
    
    useEffect(() => {
        if (!userLoaded) return;
        if (!user) {
            router.push('/login?redirect=/dashboard/repartidor');
        }
    }, [user, userLoaded, router]);

    useEffect(() => {
        if (userProfile?.workZones) {
            setSelectedZones(userProfile.workZones);
        }
    }, [userProfile]);


    useEffect(() => {
        if (!user) return;

        setLoadingAlerts(true);
        // Listener para alertas pendientes
        const qPending = query(collection(db, "alerts"), where("status", "==", "pending"));
        const unsubscribePending = onSnapshot(qPending, (snapshot) => {
            const alerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
            setPendingAlerts(alerts);
            setLoadingAlerts(false);
        }, (error) => {
            console.error("Error fetching pending alerts:", error);
            setLoadingAlerts(false);
        });

        // Listener para alertas aceptadas por el repartidor actual
        const qAccepted = query(collection(db, "alerts"), where("deliveryPersonId", "==", user.uid));
        const unsubscribeAccepted = onSnapshot(qAccepted, (snapshot) => {
            const alerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
            setAcceptedAlerts(alerts.filter(a => a.status === 'accepted'));
        });

        return () => {
            unsubscribePending();
            unsubscribeAccepted();
        };
    }, [user]);

    const handleAvailabilityToggle = (isAvailable: boolean) => {
        if (user) {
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
        if (user) {
            updateUserProfile({ workZones: selectedZones });
            toast({ title: "Ajustes guardados", description: "Tus zonas de trabajo han sido actualizadas." });
        }
    };

    const handleAcceptAlert = useCallback(async (alertId: string) => {
        if (!user) return;
        try {
            await acceptShippingAlert(alertId, user.uid);
            toast({ title: "¡Envío aceptado!", description: "El envío ahora aparece en la pestaña 'Mis Envíos'." });
        } catch(error: any) {
            toast({ variant: 'destructive', title: "Error", description: error.message || "No se pudo aceptar el envío."});
        }
    }, [user, acceptShippingAlert, toast]);
    
    const handleUpdateAlert = useCallback(async (alertId: string, status: 'completed' | 'cancelled') => {
        await updateShippingAlertStatus(alertId, status);
        toast({ title: `Envío ${status === 'completed' ? 'completado' : 'cancelado'}`, description: "El estado del envío ha sido actualizado." });
    }, [updateShippingAlertStatus, toast]);

    const isLoading = !userLoaded || profileLoading;
    if (isLoading) {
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

                <Tabs defaultValue="available" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="available">Nuevos Envíos</TabsTrigger>
                        <TabsTrigger value="current">Mis Envíos</TabsTrigger>
                        <TabsTrigger value="settings">Ajustes</TabsTrigger>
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
                                    <Alert>
                                        <Bell className="h-4 w-4" />
                                        <AlertTitle>No hay envíos disponibles</AlertTitle>
                                        <AlertDescription>
                                            {userProfile?.isAvailable
                                                ? 'Cuando un vendedor solicite una entrega en tus zonas, aparecerá aquí.'
                                                : 'Activa tu disponibilidad en la pestaña "Ajustes" para ver nuevos envíos.'
                                            }
                                        </AlertDescription>
                                    </Alert>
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
                                   <Alert>
                                       <Frown className="h-4 w-4" />
                                       <AlertTitle>No tienes envíos en curso</AlertTitle>
                                       <AlertDescription>
                                           Acepta un envío de la pestaña "Nuevos Envíos" para verlo aquí.
                                       </AlertDescription>
                                   </Alert>
                               )}
                           </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="settings" className="mt-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Ajustes de Repartidor</CardTitle>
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
                                    />
                                </div>
                                <div>
                                    <Label className="text-base">Mis Zonas de Trabajo</Label>
                                    <p className="text-muted-foreground mb-4 text-sm">
                                        Selecciona las zonas donde quieres recibir alertas de envíos. Si no seleccionas ninguna, recibirás de todas las zonas.
                                    </p>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                                        {ZONAS_RIO_COLORADO.map(zone => (
                                            <Button
                                                key={zone}
                                                variant={selectedZones.includes(zone) ? "default" : "outline"}
                                                onClick={() => handleZoneToggle(zone)}
                                            >
                                                {zone}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter>
                                <Button onClick={handleSaveSettings}>Guardar Ajustes</Button>
                            </CardFooter>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>
        </>
    );
}
