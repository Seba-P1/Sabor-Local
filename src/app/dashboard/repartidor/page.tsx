
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm, type SubmitHandler, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import { useAuth } from '@/hooks/use-auth';
import { useShippingAlerts } from '@/hooks/use-shipping-alerts';
import { useDeliveryPersons } from '@/hooks/use-delivery-persons';
import type { DeliveryPerson, ShippingAlert } from '@/types';
import { useRouter } from 'next/navigation';

import { Header } from '@/components/header';
import { AuthLoader } from '@/components/auth-loader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Phone, MapPin, Package, Bell, Bike, User, CheckCircle, Clock, Star, Loader2, UserCheck, ShieldAlert, PlusCircle } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useOrders } from '@/hooks/use-orders';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { ZONAS_RIO_COLORADO } from '@/lib/constants';
import { Badge } from '@/components/ui/badge';

const deliveryPersonSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  phone: z.string().regex(/^[0-9-+\s()]*$/, "Número de teléfono inválido.").min(8, "El teléfono debe tener al menos 8 caracteres."),
  dni: z.string().regex(/^\d{7,8}$/, "El DNI debe tener 7 u 8 dígitos sin puntos.").min(7),
  avatar: z.string().url("URL de avatar inválida").optional(),
  workZones: z.array(z.string()).optional(),
});

type DeliveryPersonFormValues = z.infer<typeof deliveryPersonSchema>;

export default function DeliveryPersonDashboardPage() {
  const { user, loading: isAuthLoading } = useAuth();
  const router = useRouter();
  const { acceptShippingAlert, updateShippingAlertStatus, getAvailableAlerts, getAlertsByDeliveryPerson } = useShippingAlerts();
  const { getDeliveryPersonById, updateDeliveryPerson, setAvailability } = useDeliveryPersons();
  const { updateOrderStatus } = useOrders();
  const { toast } = useToast();
  const [currentPerson, setCurrentPerson] = useState<DeliveryPerson | null>(null);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [availableAlerts, setAvailableAlerts] = useState<ShippingAlert[]>([]);
  const [myAcceptedAlerts, setMyAcceptedAlerts] = useState<ShippingAlert[]>([]);
  const [isFetchingAlerts, setIsFetchingAlerts] = useState(false);
  const [searchZone, setSearchZone] = useState('');

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<DeliveryPersonFormValues>({
    resolver: zodResolver(deliveryPersonSchema)
  });
  
  const isProfileComplete = useMemo(() => {
    if (!currentPerson) return false;
    return !!(currentPerson.name && currentPerson.dni && currentPerson.phone);
  }, [currentPerson]);

  const fetchPersonData = useCallback(async (firebaseUser: NonNullable<typeof user>) => {
    if (!firebaseUser) return;
    setIsPageLoading(true);
    try {
      let personData = await getDeliveryPersonById(firebaseUser.uid);
      
      // If profile doesn't exist in Firestore, create a default local object
      // This allows new users to see the profile form instead of an error/loader.
      if (!personData) {
          personData = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || '',
              phone: firebaseUser.phoneNumber || '',
              email: firebaseUser.email!,
              avatar: firebaseUser.photoURL || '',
              isAvailable: false,
              rating: { average: 0, count: 0 },
              dni: '',
              workZones: [],
          };
      }
      setCurrentPerson(personData);
      // Reset the form with the found or newly created local profile data.
      reset({
        name: personData.name,
        phone: personData.phone,
        dni: personData.dni,
        avatar: personData.avatar,
        workZones: personData.workZones || [],
      });
    } catch (error) {
      console.error("Failed to fetch delivery person profile:", error);
      toast({ variant: 'destructive', title: "Error", description: "No se pudo cargar tu perfil de repartidor." });
    } finally {
      setIsPageLoading(false);
    }
  }, [getDeliveryPersonById, reset, toast]);

  useEffect(() => {
    if (isAuthLoading) return;
    
    if (!user) {
      router.push('/login');
      return;
    }
    fetchPersonData(user);
  }, [user, isAuthLoading, router, fetchPersonData]);


  const fetchAlerts = useCallback(async () => {
        if (!currentPerson) return;
        setIsFetchingAlerts(true);
        try {
            if (currentPerson.isAvailable && isProfileComplete) {
                const available = await getAvailableAlerts();
                setAvailableAlerts(available);
            } else {
                setAvailableAlerts([]);
            }
            const accepted = await getAlertsByDeliveryPerson(currentPerson.id);
            setMyAcceptedAlerts(accepted.filter(a => a.status === 'accepted'));
        } catch(error) {
            console.error("Error fetching alerts:", error);
            toast({ variant: 'destructive', title: "Error", description: "No se pudieron cargar las alertas de envío."})
        } finally {
            setIsFetchingAlerts(false);
        }
    }, [currentPerson, isProfileComplete, getAvailableAlerts, getAlertsByDeliveryPerson, toast]);

  useEffect(() => {
    if(currentPerson) {
        fetchAlerts();
        const intervalId = setInterval(fetchAlerts, 30000); 
        return () => clearInterval(intervalId);
    }
  }, [currentPerson, fetchAlerts]);


  if (isAuthLoading || isPageLoading) {
    return <AuthLoader />;
  }

  // This check is crucial. We now always have a `currentPerson` object in state
  // (either from Firestore or a local default), so this loader only shows during initial fetch.
  if (!currentPerson) {
     return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow flex items-center justify-center">
                <Alert variant="destructive" className="max-w-lg">
                    <ShieldAlert className="h-4 w-4" />
                    <AlertTitle>Error al Cargar el Perfil</AlertTitle>
                    <AlertDescription>
                        No pudimos cargar tu perfil de repartidor. Esto puede deberse a un problema de permisos. Por favor, intenta recargar la página o contacta a soporte.
                    </AlertDescription>
                </Alert>
            </main>
        </div>
    );
  }


  const onProfileSubmit: SubmitHandler<DeliveryPersonFormValues> = async (data) => {
    if (!user) return;
    
    // Construct the full profile object to save, merging form data with existing data.
    const updatedPersonData: DeliveryPerson = { 
      ...currentPerson, 
      id: user.uid, // Ensure id is always set
      email: user.email!, // Ensure email is always set
      name: data.name,
      phone: data.phone,
      dni: data.dni,
      workZones: data.workZones || [],
    };

    try {
        await updateDeliveryPerson(updatedPersonData);
        setCurrentPerson(updatedPersonData); // Update local state to reflect changes instantly.
        toast({ title: "Perfil actualizado", description: "Tu información se ha guardado correctamente." });
    } catch (error) {
        console.error("Error updating delivery person profile:", error);
        toast({ variant: "destructive", title: "Error al guardar", description: "No se pudo guardar el perfil. Verifica tus permisos."});
    }
  };
  
  const handleAvailabilityChange = async (isAvailable: boolean) => {
    if(!currentPerson) return;
        if(!isProfileComplete && isAvailable) {
            toast({
                variant: 'destructive',
                title: "Perfil Incompleto",
                description: "Debes completar tu nombre, DNI y teléfono para poder aceptar envíos.",
            });
            return;
        }
        await setAvailability(currentPerson.id, isAvailable);
        setCurrentPerson(prev => prev ? { ...prev, isAvailable } : null);
        toast({
            title: isAvailable ? "¡Estás disponible!" : "Ahora no estás disponible",
            description: isAvailable ? "Empezarás a ver nuevas alertas de envío." : "No recibirás nuevas alertas.",
        });
  }

  const handleMarkAsDelivered = async (alert: ShippingAlert) => {
    await updateOrderStatus(alert.orderId, 'entregado', alert.deliveryPersonId);
    await updateShippingAlertStatus(alert.id, 'completed');
    setMyAcceptedAlerts(prev => prev.filter(a => a.id !== alert.id));
    toast({
        title: "¡Entrega completada!",
        description: "Se ha notificado al comprador para que valore tu servicio."
    })
  }

  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "dd 'de' MMMM, HH:mm", { locale: es });
  };

  return (
    <div className="bg-muted/20">
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <Card className="mb-6 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
            <div className="flex items-center gap-4">
                <Avatar className="h-12 w-12 sm:h-16 sm:w-16">
                    <AvatarImage src={currentPerson.avatar} alt={currentPerson.name} className="object-cover" />
                    <AvatarFallback><User /></AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold font-headline">{currentPerson.name || "Repartidor"}</h1>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                    <span className="font-bold">{currentPerson.rating?.average.toFixed(1) ?? 'N/A'}</span>
                    <span>({currentPerson.rating?.count ?? 0} valoraciones)</span>
                  </div>
                </div>
            </div>
            <div className="flex items-center space-x-2 p-2 rounded-lg bg-muted">
                <Label htmlFor="availability-switch" className={cn("font-medium", currentPerson.isAvailable ? "text-green-600" : "text-red-600")}>
                    {currentPerson.isAvailable ? "Disponible" : "No Disponible"}
                </Label>
                <Switch
                    id="availability-switch"
                    checked={currentPerson.isAvailable}
                    onCheckedChange={handleAvailabilityChange}
                    disabled={!isProfileComplete || isSubmitting}
                />
            </div>
        </Card>
        
        {!isProfileComplete && (
            <Alert variant="destructive" className="mb-6">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>¡Perfil Incompleto!</AlertTitle>
                <AlertDescription>
                    Para poder recibir alertas de envíos, debes completar tu nombre, DNI y teléfono de contacto en la pestaña "Mi Perfil".
                </AlertDescription>
            </Alert>
        )}

        <Tabs defaultValue="alerts" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="alerts">Nuevos Envíos</TabsTrigger>
                <TabsTrigger value="active">Mis Envíos</TabsTrigger>
                <TabsTrigger value="profile">Mi Perfil</TabsTrigger>
            </TabsList>
            <TabsContent value="profile" className="mt-4">
                <Card className="shadow-md">
                    <CardHeader>
                        <CardTitle>Mi Perfil de Repartidor</CardTitle>
                        <CardDescription>Mantén tu información actualizada para poder recibir envíos.</CardDescription>
                    </CardHeader>
                    <form onSubmit={handleSubmit(onProfileSubmit)}>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="name">Nombre y Apellido</Label>
                                <Input id="name" {...register("name")} placeholder="Tu nombre completo" />
                                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="dni">DNI (sin puntos)</Label>
                                <Input id="dni" {...register("dni")} placeholder="Ej: 30123456" />
                                {errors.dni && <p className="text-sm text-destructive">{errors.dni.message}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Teléfono de contacto</Label>
                                <Input id="phone" {...register("phone")} placeholder="Tu número de teléfono" />
                                {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
                            </div>
                            <Separator />
                             <div className="space-y-2">
                                <Label>Zonas de trabajo (Opcional)</Label>
                                <Controller
                                    name="workZones"
                                    control={control}
                                    render={({ field }) => (
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button variant="outline" role="combobox" className="w-full justify-start font-normal h-auto min-h-10">
                                                    <div className="flex gap-1 flex-wrap">
                                                        {field.value && field.value.length > 0
                                                            ? field.value.map(zone => (
                                                                <Badge key={zone} variant="secondary">{zone}</Badge>
                                                              ))
                                                            : "Seleccionar zonas..."
                                                        }
                                                    </div>
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[300px] p-0">
                                                <Command>
                                                    <CommandInput 
                                                        placeholder="Buscar o crear zona..." 
                                                        value={searchZone}
                                                        onValueChange={setSearchZone}
                                                    />
                                                    <CommandList>
                                                      <CommandEmpty>No se encontró la zona.</CommandEmpty>
                                                      <CommandGroup className="max-h-60 overflow-y-auto">
                                                          {ZONAS_RIO_COLORADO.map(zone => {
                                                              const isSelected = field.value?.includes(zone);
                                                              return (
                                                              <CommandItem
                                                                  key={zone}
                                                                  onSelect={() => {
                                                                      const newValue = isSelected
                                                                          ? field.value?.filter(z => z !== zone)
                                                                          : [...(field.value || []), zone];
                                                                      field.onChange(newValue);
                                                                  }}
                                                              >
                                                                  <CheckCircle className={cn("mr-2 h-4 w-4", isSelected ? "opacity-100 text-primary" : "opacity-0")} />
                                                                  {zone}
                                                              </CommandItem>
                                                          )})}
                                                          {searchZone && !ZONAS_RIO_COLORADO.includes(searchZone) && !field.value?.includes(searchZone) && (
                                                            <CommandItem
                                                              onSelect={() => {
                                                                field.onChange([...(field.value || []), searchZone]);
                                                                setSearchZone('');
                                                              }}
                                                            >
                                                              <PlusCircle className="mr-2 h-4 w-4" />
                                                              Agregar: {searchZone}
                                                            </CommandItem>
                                                          )}
                                                      </CommandGroup>
                                                    </CommandList>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                    )}
                                />
                                {errors.workZones && <p className="text-sm text-destructive">{errors.workZones.message}</p>}
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                Guardar Cambios
                            </Button>
                        </CardFooter>
                    </form>
                </Card>
            </TabsContent>
            <TabsContent value="alerts" className="mt-4">
                <Card className="shadow-md">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          Alertas de Envío Disponibles
                          {isFetchingAlerts && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
                        </CardTitle>
                        <CardDescription>Estos son los envíos que puedes aceptar ahora mismo.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {!currentPerson.isAvailable && isProfileComplete && (
                            <Alert>
                                <Bell className="h-4 w-4" />
                                <AlertTitle>No estás disponible</AlertTitle>
                                <AlertDescription>
                                    Activa tu disponibilidad en la parte superior de la pantalla para ver y aceptar nuevos envíos.
                                </AlertDescription>
                            </Alert>
                        )}
                        {currentPerson.isAvailable && availableAlerts.length > 0 && isProfileComplete ? (
                            <div className="space-y-6">
                                {availableAlerts.map(alert => (
                                    <Card key={alert.id} className="p-4 shadow-sm hover:shadow-lg transition-shadow">
                                        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                                            <div>
                                                <p className="font-semibold text-lg">Envío desde: {alert.seller.name}</p>
                                                <p className="text-sm text-muted-foreground">{formatDate(alert.createdAt)}</p>
                                            </div>
                                            <div className="flex flex-col gap-2 items-start sm:items-end w-full sm:w-auto">
                                                <p className="font-bold text-xl">{formatPrice(alert.total)}</p>
                                            </div>
                                        </div>
                                        <Separator className="my-4" />
                                        <div className="space-y-3">
                                            <div>
                                              <h4 className="font-semibold flex items-center gap-2 mb-1"><MapPin/>Dirección de Retiro</h4>
                                              <p className="text-sm text-muted-foreground pl-6">{alert.seller.address}</p>
                                            </div>
                                            <div>
                                              <h4 className="font-semibold flex items-center gap-2 mb-1"><Bike/>Dirección de Entrega</h4>
                                              <p className="text-sm text-muted-foreground pl-6">{alert.deliveryAddress}</p>
                                            </div>
                                        </div>
                                        <Separator className="my-4" />
                                        <div className="flex justify-end">
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button className="w-full sm:w-auto">Aceptar Envío</Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>¿Confirmar envío?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            Al aceptar, te comprometes a realizar esta entrega. La alerta desaparecerá para otros repartidores.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => acceptShippingAlert(alert.id, currentPerson!.id)}>
                                                            Sí, aceptar
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        ) : (
                            currentPerson.isAvailable && isProfileComplete && !isFetchingAlerts && <Alert className="max-w-md mx-auto">
                                <Bell className="h-4 w-4" />
                                <AlertTitle>¡No hay envíos disponibles!</AlertTitle>
                                <AlertDescription>
                                    Te notificaremos cuando haya una nueva alerta de envío en tus zonas de trabajo.
                                </AlertDescription>
                            </Alert>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="active" className="mt-4">
                 <Card className="shadow-md">
                    <CardHeader>
                        <CardTitle>Mis Envíos Aceptados</CardTitle>
                        <CardDescription>Aquí están los envíos que tienes que completar.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       {myAcceptedAlerts.length > 0 ? (
                           <div className="space-y-6">
                               {myAcceptedAlerts.map(alert => (
                                   <Card key={alert.id} className="p-4 bg-green-50 border-green-200 shadow-sm">
                                       <div className="flex items-center justify-between">
                                           <p className="font-bold text-lg text-green-800">Envío Aceptado</p>
                                           <p className="text-sm text-green-700">{formatDate(alert.createdAt)}</p>
                                       </div>
                                       <Separator className="my-3"/>
                                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                          <div>
                                                <h4 className="font-semibold text-base mb-2">Contacto del Vendedor</h4>
                                                <div className="text-sm space-y-1 text-muted-foreground">
                                                    <div className="flex items-center gap-2"><UserCheck/> {alert.seller.name}</div>
                                                    <div className="flex items-center gap-2"><MapPin/> {alert.seller.address}</div>
                                                    <div className="flex items-center gap-2"><Phone/> {alert.seller.phone}</div>
                                                </div>
                                          </div>
                                          <div>
                                                <h4 className="font-semibold text-base mb-2">Detalles de Entrega</h4>
                                                <div className="text-sm space-y-1 text-muted-foreground">
                                                    <div className="flex items-center gap-2"><MapPin/> {alert.deliveryAddress}</div>
                                                    <div className="flex items-center gap-2 font-bold text-foreground"><Package/> {formatPrice(alert.total)}</div>
                                                </div>
                                          </div>
                                       </div>
                                       <Separator className="my-3"/>
                                       <div className="flex justify-end">
                                            <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleMarkAsDelivered(alert)}>
                                                <CheckCircle className="mr-2"/>Marcar como Entregado
                                            </Button>
                                       </div>
                                   </Card>
                               ))}
                           </div>
                       ) : (
                            <Alert className="max-w-md mx-auto">
                                <Bike className="h-4 w-4" />
                                <AlertTitle>No tienes envíos activos</AlertTitle>
                                <AlertDescription>
                                    Cuando aceptes un envío, aparecerá aquí con los detalles de contacto.
                                </AlertDescription>
                            </Alert>
                       )}
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
