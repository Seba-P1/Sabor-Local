
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm, type SubmitHandler, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import { useUser } from '@/hooks/use-auth';
import { useShippingAlerts } from '@/hooks/use-shipping-alerts';
import type { DeliveryPerson, ShippingAlert, UserProfile } from '@/types';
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
import { Phone, MapPin, Package, Bell, Bike, User, CheckCircle, Clock, Star, Loader2, UserCheck, ShieldAlert, PlusCircle, Search } from 'lucide-react';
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
import { doc, getDoc, query, collection, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const deliveryPersonSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  phone: z.string().regex(/^[0-9-+\s()]*$/, "Número de teléfono inválido.").min(8),
  dni: z.string().regex(/^\d{7,8}$/, "El DNI debe tener 7 u 8 dígitos sin puntos."),
  avatar: z.string().url("URL de avatar inválida").optional().or(z.literal('')),
  workZones: z.array(z.string()).optional(),
  isAvailable: z.boolean().optional(),
  deliveryReputation: z
    .object({
      average: z.number(),
      count: z.number(),
    })
    .optional(),
});


type DeliveryPersonFormValues = z.infer<typeof deliveryPersonSchema>;

export default function DeliveryPersonDashboardPage() {
  const { user, userProfile: deliveryPersonProfile, isLoaded: deliveryPersonLoaded, updateUserProfile, addRoleToUser } = useUser();
  const { 
    acceptShippingAlert, 
    updateShippingAlertStatus, 
  } = useShippingAlerts();
  const { updateOrderStatus } = useOrders();
  const router = useRouter();
  const { toast } = useToast();
  
  const [availableAlerts, setAvailableAlerts] = useState<ShippingAlert[]>([]);
  const [myAcceptedAlerts, setMyAcceptedAlerts] = useState<ShippingAlert[]>([]);
  const [isFetchingAlerts, setIsFetchingAlerts] = useState(true);
  const [searchZone, setSearchZone] = useState('');

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting, isValid }
  } = useForm<DeliveryPersonFormValues>({
    resolver: zodResolver(deliveryPersonSchema),
    mode: 'onChange',
  });
  
  
  useEffect(() => {
    if (deliveryPersonProfile) {
      reset({
        name: deliveryPersonProfile.name || '',
        phone: deliveryPersonProfile.phone || '',
        dni: deliveryPersonProfile.dni || '',
        avatar: deliveryPersonProfile.avatar || '',
        workZones: deliveryPersonProfile.workZones || [],
      });
    } else if (user) {
        const defaultProfileData = {
            name: user.displayName || '',
            phone: user.phoneNumber || '',
            avatar: user.photoURL || '',
            dni: '',
            workZones: [],
        };
      reset(defaultProfileData);
    }
  }, [deliveryPersonProfile, user, reset]);

  const isProfileComplete = useMemo(() => {
    if (!deliveryPersonProfile) return false;
    return !!(deliveryPersonProfile.name && deliveryPersonProfile.dni && deliveryPersonProfile.phone);
  }, [deliveryPersonProfile]);
  
  // Listener for available alerts ('pending' status)
  useEffect(() => {
      if (!user || !deliveryPersonProfile?.isAvailable || !isProfileComplete) {
          setAvailableAlerts([]);
          setIsFetchingAlerts(false);
          return;
      }

      setIsFetchingAlerts(true);
      const q = query(collection(db, "shippingAlerts"), where("status", "==", "pending"));

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
          const alerts: ShippingAlert[] = [];
          querySnapshot.forEach((doc) => {
              alerts.push({ id: doc.id, ...doc.data() } as ShippingAlert);
          });
          setAvailableAlerts(alerts);
          setIsFetchingAlerts(false);
      }, (error) => {
          console.error("Error fetching available alerts in real-time: ", error);
          toast({
              variant: "destructive",
              title: "Error de Conexión",
              description: "No se pudieron cargar los envíos disponibles."
          });
          setAvailableAlerts([]);
          setIsFetchingAlerts(false);
      });

      return () => unsubscribe();
  }, [user, deliveryPersonProfile?.isAvailable, isProfileComplete, toast]);

  // Listener for user's accepted alerts
  useEffect(() => {
      if (!user) {
          setMyAcceptedAlerts([]);
          return;
      }
      
      const q = query(collection(db, "shippingAlerts"), where("deliveryPersonId", "==", user.uid));

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
          const alerts: ShippingAlert[] = [];
          querySnapshot.forEach((doc) => {
              const data = doc.data() as ShippingAlert;
              // Only show accepted, not completed ones
              if (data.status === 'accepted') {
                alerts.push({ id: doc.id, ...data });
              }
          });
          setMyAcceptedAlerts(alerts);
      }, (error) => {
          console.error("Error fetching accepted alerts in real-time: ", error);
          toast({
              variant: "destructive",
              title: "Error de Conexión",
              description: "No se pudieron cargar tus envíos aceptados."
          });
          setMyAcceptedAlerts([]);
      });

      return () => unsubscribe();
  }, [user, toast]);


  const createDeliveryPersonProfile = useCallback(async (data: Partial<UserProfile>) => {
    if (!user) return;
    await updateUserProfile({
        ...data,
    });
    await addRoleToUser('delivery_person');
  }, [updateUserProfile, addRoleToUser, user]);

  const setAvailability = useCallback(async (isAvailable: boolean) => {
     if (!user) return;
     await updateUserProfile({ isAvailable });
  }, [updateUserProfile, user]);


  if (!deliveryPersonLoaded) {
    return <AuthLoader />;
  }

  const onProfileSubmit: SubmitHandler<DeliveryPersonFormValues> = async (data) => {
    if (!user || !user.email) {
      toast({ variant: "destructive", title: "Error de autenticación", description: "Debes iniciar sesión para guardar tu perfil."});
      return;
    }
    
    try {
        const profileDataToSave: Partial<DeliveryPerson> = {
            ...data,
            avatar: user.photoURL || data.avatar || '',
        };
        
        if (deliveryPersonProfile && deliveryPersonProfile.roles.includes('delivery_person')) {
            await updateUserProfile(profileDataToSave);
            toast({ title: "Perfil actualizado", description: "Tu información se ha guardado correctamente." });
        } else {
            await createDeliveryPersonProfile(profileDataToSave);
            toast({ title: "¡Perfil de Repartidor Creado!", description: "Ahora puedes empezar a recibir alertas de envíos." });
        }
    } catch (error: any) {
        console.error("[RepartidorPage] Error saving delivery person profile:", error);
        toast({ variant: "destructive", title: "Error al guardar", description: error.message || "No se pudo guardar el perfil."});
    }
  };
  
  const handleAvailabilityChange = async (isAvailable: boolean) => {
    if(!deliveryPersonProfile) return;
        if(!isProfileComplete && isAvailable) {
            toast({
                variant: 'destructive',
                title: "Perfil Incompleto",
                description: "Debes completar tu nombre, DNI y teléfono para poder aceptar envíos.",
            });
            return;
        }
        await setAvailability(isAvailable);
        toast({
            title: isAvailable ? "¡Estás disponible!" : "Ahora no estás disponible",
            description: isAvailable ? "Empezarás a ver nuevas alertas de envío." : "No recibirás nuevas alertas.",
        });
  }

  const handleMarkAsDelivered = async (alert: ShippingAlert) => {
    if (!alert.deliveryPersonId) return;
    await updateOrderStatus(alert.orderId, 'entregado', alert.deliveryPersonId);
    await updateShippingAlertStatus(alert.id, 'completed');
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

  const displayName = deliveryPersonProfile?.name || user?.displayName || "Repartidor";
  const displayAvatar = deliveryPersonProfile?.avatar || user?.photoURL || '';

  return (
    <div className="bg-muted/20">
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <Card className="mb-6 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
            <div className="flex items-center gap-4">
                <Avatar className="h-12 w-12 sm:h-16 sm:w-16">
                    <AvatarImage src={displayAvatar} alt={displayName} className="object-cover" />
                    <AvatarFallback><User /></AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold font-headline">{displayName}</h1>
                  {deliveryPersonProfile && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                      <span className="font-bold">{deliveryPersonProfile.deliveryReputation?.average.toFixed(1) ?? 'N/A'}</span>
                      <span>({deliveryPersonProfile.deliveryReputation?.count ?? 0} valoraciones)</span>
                    </div>
                  )}
                </div>
            </div>
            {deliveryPersonProfile && (
              <div className="flex items-center space-x-2 p-2 rounded-lg bg-muted">
                  <Label htmlFor="availability-switch" className={cn("font-medium", deliveryPersonProfile.isAvailable ? "text-green-600" : "text-red-600")}>
                      {deliveryPersonProfile.isAvailable ? "Disponible" : "No Disponible"}
                  </Label>
                  <Switch
                      id="availability-switch"
                      checked={deliveryPersonProfile.isAvailable}
                      onCheckedChange={handleAvailabilityChange}
                      disabled={!isProfileComplete || isSubmitting}
                  />
              </div>
            )}
        </Card>
        
        {!isProfileComplete && !!user && (
            <Alert variant="destructive" className="mb-6">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>¡Completa tu Perfil!</AlertTitle>
                <AlertDescription>
                    Para poder recibir alertas de envíos, debes completar tu nombre, DNI y teléfono de contacto en la pestaña "Mi Perfil" y guardar los cambios.
                </AlertDescription>
            </Alert>
        )}

        <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="alerts">Nuevos Envíos</TabsTrigger>
                <TabsTrigger value="active">Mis Envíos</TabsTrigger>
                <TabsTrigger value="profile">Mi Perfil</TabsTrigger>
            </TabsList>
            <TabsContent value="profile" className="mt-4">
                <Card className="shadow-md">
                    <form onSubmit={handleSubmit(onProfileSubmit)}>
                        <CardHeader>
                            <CardTitle>Mi Perfil de Repartidor</CardTitle>
                            <CardDescription>
                                {deliveryPersonProfile && deliveryPersonProfile.roles.includes('delivery_person') 
                                    ? "Mantén tu información actualizada para poder recibir envíos."
                                    : "Crea tu perfil de repartidor para empezar a recibir alertas de envíos."
                                }
                            </CardDescription>
                        </CardHeader>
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
                            <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting || !isValid}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                {deliveryPersonProfile && deliveryPersonProfile.roles.includes('delivery_person') ? 'Guardar Cambios' : 'Crear Perfil'}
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
                        </CardTitle>
                        <CardDescription>Estos son los envíos que puedes aceptar ahora mismo. La lista se actualiza en tiempo real.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isFetchingAlerts ? (
                            <div className="flex justify-center items-center h-40">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        ) :!isProfileComplete ? (
                             <Alert>
                                <Bell className="h-4 w-4" />
                                <AlertTitle>¡Completa tu perfil para ver los envíos!</AlertTitle>
                                <AlertDescription>
                                    Para poder aceptar envíos y ver las alertas disponibles, primero debes completar y guardar tu perfil.
                                </AlertDescription>
                            </Alert>
                        ) : !deliveryPersonProfile?.isAvailable ? (
                            <Alert>
                                <Bell className="h-4 w-4" />
                                <AlertTitle>No estás disponible</AlertTitle>
                                <AlertDescription>
                                    Activa tu disponibilidad en la parte superior de la pantalla para ver y aceptar nuevos envíos.
                                </AlertDescription>
                            </Alert>
                        ) : availableAlerts.length > 0 ? (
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
                                                    <Button className="w-full sm:w-auto" disabled={!deliveryPersonProfile || !user}>Aceptar Envío</Button>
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
                                                        <AlertDialogAction onClick={() => user && acceptShippingAlert(alert.id, user.uid)}>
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
                             <Alert className="max-w-md mx-auto">
                                <Bell className="h-4 w-4" />
                                <AlertTitle>¡No hay envíos disponibles!</AlertTitle>
                                <AlertDescription>
                                    Cuando haya un nuevo envío, aparecerá aquí automáticamente.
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
                               {myAcceptedAlerts.map(alert => {
                                   const [deliveryPerson, setDeliveryPerson] = useState<UserProfile | null>(null);

                                   useEffect(() => {
                                        const getDeliveryPersonById = async (uid: string): Promise<UserProfile | null> => {
                                            if (!uid) return null;
                                            const ref = doc(db, 'users', uid);
                                            try {
                                                const snap = await getDoc(ref);
                                                if (!snap.exists() || !snap.data().roles.includes('delivery_person')) {
                                                    return null;
                                                }
                                                return { id: snap.id, ...snap.data() } as UserProfile;
                                            } catch (error) {
                                                console.error(`Error getting delivery person ${uid}:`, error);
                                                return null;
                                            }
                                        };
                                       const fetchPerson = async () => {
                                           if (alert.deliveryPersonId) {
                                               const person = await getDeliveryPersonById(alert.deliveryPersonId);
                                               setDeliveryPerson(person);
                                           }
                                       };
                                       fetchPerson();
                                   }, [alert.deliveryPersonId]);

                                   return (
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
                                )})}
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
