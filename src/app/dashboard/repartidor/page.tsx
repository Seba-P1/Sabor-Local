
'use client';

import { useState, useEffect, useRef } from 'react';
import { useForm, type SubmitHandler, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabNavigation } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useShippingAlerts } from '@/hooks/use-shipping-alerts';
import { Bell, Bike, Check, Package, XCircle, Loader2, User as UserIcon, Star, Frown, ChevronDown, Upload } from 'lucide-react';
import { es } from 'date-fns/locale';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { ZONAS_RIO_COLORADO } from '@/lib/constants';
import { AuthLoader } from '@/components/auth-loader';
import type { ShippingAlert, UserProfile } from '@/types';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from '@/lib/utils';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const profileSchema = z.object({
  name: z.string().min(3, "El nombre es requerido."),
  dni: z.string().regex(/^\d{7,8}$/, "DNI inválido. Debe tener 7 u 8 dígitos.").optional().or(z.literal('')),
  address: z.string().min(5, "La dirección es requerida.").optional().or(z.literal('')),
  phone: z.string().min(8, "El teléfono es requerido.").optional().or(z.literal('')),
  avatar: z
    .any()
    .optional()
    .refine((files) => !files || files?.length === 0 || files?.[0]?.size <= MAX_FILE_SIZE, `El tamaño máximo es de 5MB.`)
    .refine(
      (files) => !files || files?.length === 0 || ACCEPTED_IMAGE_TYPES.includes(files?.[0]?.type),
      "Solo se aceptan formatos .jpg, .jpeg, .png y .webp."
    ).or(z.string()),
});

type ProfileFormValues = z.infer<typeof profileSchema>;


function AlertCard({ alert, onAccept }: { alert: ShippingAlert, onAccept: (alertId: string) => void }) {
    const [isAccepting, setIsAccepting] = useState(false);
    
    const handleAccept = async () => {
        setIsAccepting(true);
        await onAccept(alert.id);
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
                <Button onClick={handleAccept} className="w-full" disabled={isAccepting}>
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
        <Card className="p-4 bg-accent/10 border-accent/20">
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
                <Button onClick={() => handleUpdate('completed')} size="sm" variant="default" disabled={isUpdating}>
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
  const { user, userProfile, updateUserProfile, addRoleToUser, isLoaded, isLoading: isAuthLoading } = useUser();
  const router = useRouter();
  const [pendingAlerts, setPendingAlerts] = useState<ShippingAlert[]>([]);
  const [acceptedAlerts, setAcceptedAlerts] = useState<ShippingAlert[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedZones, setSelectedZones] = useState<string[]>([]);
  const { acceptShippingAlert, updateShippingAlertStatus } = useShippingAlerts();
  const { toast } = useToast();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('available');

   const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting }
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema)
  });

  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      router.push('/login?redirect=/dashboard/repartidor');
      return;
    }
    // Si el usuario está, pero su perfil aún no se carga, esperamos.
    if (!userProfile) return;

    // Asegurarse de que el usuario tenga el rol de repartidor
    if (userProfile && !userProfile.roles.includes('delivery_person')) {
      addRoleToUser('delivery_person');
    }

  }, [isLoaded, user, userProfile, router, addRoleToUser]);

   useEffect(() => {
    if (userProfile) {
      setSelectedZones(userProfile.deliveryProfile?.workZones || []);
      setAvatarPreview(userProfile.deliveryProfile?.avatar || userProfile.avatar || null);
      reset({
        name: userProfile.name || '',
        dni: userProfile.deliveryProfile?.dni || '',
        address: userProfile.address || '',
        phone: userProfile.phone || '',
        avatar: userProfile.deliveryProfile?.avatar || userProfile.avatar || '',
      });
    }
  }, [userProfile, reset]);

  useEffect(() => {
    if (isAuthLoading || !user) return;

    setLoadingAlerts(true);
    setError(null);

    const qPending = query(collection(db, "alerts"), where("status", "==", "pending"), orderBy("createdAt", "desc"));
    const unsubscribePending = onSnapshot(qPending, (snapshot) => {
        const alerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
        setPendingAlerts(alerts);
        setLoadingAlerts(false);
    }, (err) => {
        console.error("Error fetching pending alerts:", err);
        setError("No se pudieron cargar las alertas de envío disponibles.");
        setLoadingAlerts(false);
    });

    const qAccepted = query(collection(db, "alerts"), where("deliveryPersonId", "==", user.uid), where('status', '==', 'accepted'), orderBy("createdAt", "desc"));
    const unsubscribeAccepted = onSnapshot(qAccepted, (snapshot) => {
        const alerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
        setAcceptedAlerts(alerts);
    }, (err) => {
        console.error("Error fetching accepted alerts:", err);
        setError("No se pudieron cargar tus envíos aceptados.");
    });

    return () => {
      unsubscribePending();
      unsubscribeAccepted();
    };
  }, [isAuthLoading, user]);

  const handleAvailabilityToggle = (isAvailable: boolean) => {
    if (userProfile) {
      updateUserProfile({ deliveryProfile: { isAvailable: isAvailable }});
      toast({
        title: isAvailable ? "Estás disponible" : "Ya no estás disponible",
        description: isAvailable
          ? "Ahora recibirás notificaciones de nuevos envíos."
          : "No recibirás alertas hasta que vuelvas a activarte.",
      });
    }
  };

  const handleZoneToggle = (zone: string) => {
    const newZones = selectedZones.includes(zone)
      ? selectedZones.filter(z => z !== zone)
      : [...selectedZones, zone];
    setSelectedZones(newZones);
  };

  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Error al leer el archivo.'));
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };
  
  const onProfileSubmit: SubmitHandler<ProfileFormValues> = async (data) => {
    let avatarUrl = userProfile?.deliveryProfile?.avatar || userProfile?.avatar || '';
    if (data.avatar && typeof data.avatar !== 'string' && data.avatar[0]) {
        const avatarFile = data.avatar[0] as File;
        avatarUrl = await readFileAsDataURL(avatarFile);
    }
    
    const profileDataToSave: Partial<UserProfile> = {
        name: data.name,
        phone: data.phone,
        address: data.address,
        deliveryProfile: {
          dni: data.dni,
          workZones: selectedZones,
          avatar: avatarUrl,
        }
    };
    await updateUserProfile(profileDataToSave);
    toast({ title: "Perfil actualizado", description: "Tu información se ha guardado correctamente." });
  };


  const handleAcceptAlert = async (alertId: string) => {
    if (!user) return;
    try {
      await acceptShippingAlert(alertId, user.uid);
      toast({ title: "¡Envío aceptado!", description: "El envío ahora aparece en la pestaña 'Mis Envíos'." });
    } catch(err: any) {
      console.error("Error al aceptar la alerta:", err);
      toast({ variant: 'destructive', title: "Error", description: err.message || "No se pudo aceptar el envío."});
    }
  };

  const handleUpdateAlert = async (alertId: string, status: 'completed' | 'cancelled') => {
    await updateShippingAlertStatus(alertId, status);
    toast({ title: `Envío ${status === 'completed' ? 'completado' : 'cancelado'}`, description: "El estado del envío ha sido actualizado." });
  };
  
  if (isAuthLoading || !userProfile) {
    return <AuthLoader />;
  }

  const filteredPendingAlerts = pendingAlerts.filter(alert =>
    userProfile?.deliveryProfile?.isAvailable && (userProfile?.deliveryProfile?.workZones?.length === 0 || userProfile?.deliveryProfile?.workZones?.includes(alert.zone || 'Centro'))
  );

  const deliveryTabs = [
    { id: 'available', label: 'Nuevos Envíos' },
    { id: 'current', label: 'Mis Envíos' },
    { id: 'settings', label: 'Mi Perfil' },
  ];

  return (
    <div className="container mx-auto px-4 py-4 md:px-6 md:py-8">
      <div className="relative h-16 flex items-center justify-center md:hidden">
        <h1 className="text-xl font-bold font-headline text-center w-full">
          Panel de Repartidor
        </h1>
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold font-headline mb-4 hidden md:block">Panel de Repartidor</h1>
      
       {error && (
             <div className="p-4 bg-destructive/10 text-destructive border border-destructive/50 rounded-lg mb-4">
                <p className="font-bold">Error de Carga</p>
                <p className="text-sm">{error}</p>
             </div>
        )}
        
        <Card className="mb-6 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 w-full">
                    <Avatar className="h-16 w-16 flex-shrink-0">
                        <AvatarImage src={userProfile?.deliveryProfile?.avatar || userProfile?.avatar || undefined} alt={userProfile?.name} />
                        <AvatarFallback><UserIcon /></AvatarFallback>
                    </Avatar>
                    <div className="flex-grow min-w-0">
                        <p className="text-lg font-bold truncate">{userProfile?.name}</p>
                        <p className="text-sm text-muted-foreground truncate">{userProfile?.email}</p>
                    </div>
                </div>
                <div className="flex items-center justify-between w-full sm:w-auto mt-4 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-none border-border gap-4">
                    <Label htmlFor="availability-switch" className="font-medium text-base">Disponibilidad</Label>
                    <Switch
                        id="availability-switch"
                        checked={userProfile?.deliveryProfile?.isAvailable ?? false}
                        onCheckedChange={handleAvailabilityToggle}
                        disabled={!userProfile}
                    />
                </div>
            </div>
        </Card>


        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabNavigation tabs={deliveryTabs} activeTab={activeTab} onTabChange={setActiveTab} />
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
                                     {userProfile?.deliveryProfile?.isAvailable
                                        ? 'Cuando un vendedor solicite una entrega en tus zonas, aparecerá aquí.'
                                        : 'Activa tu disponibilidad para ver nuevos envíos.'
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
                    <form onSubmit={handleSubmit(onProfileSubmit)}>
                    <CardHeader>
                        <CardTitle>Mi Perfil de Repartidor</CardTitle>
                        <CardDescription>Completa tu información y configura las zonas donde quieres trabajar.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-2">
                                <Label>Foto de Perfil</Label>
                                <div className="flex items-center gap-4">
                                     {avatarPreview && (
                                        <Avatar className="h-20 w-20">
                                            <AvatarImage src={avatarPreview} className="object-cover" />
                                            <AvatarFallback><UserIcon/></AvatarFallback>
                                        </Avatar>
                                    )}
                                    <Controller
                                        name="avatar"
                                        control={control}
                                        render={({ field }) => (
                                            <>
                                                <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => avatarInputRef.current?.click()}
                                                >
                                                    <Upload className="mr-2"/>
                                                    Cambiar foto
                                                </Button>
                                                <Input
                                                    type="file"
                                                    className="hidden"
                                                    ref={avatarInputRef}
                                                    onBlur={field.onBlur}
                                                    name={field.name}
                                                    onChange={(e) => {
                                                        const files = e.target.files;
                                                        if (files && files[0]) {
                                                            const file = files[0];
                                                            field.onChange([file]);
                                                            const reader = new FileReader();
                                                            reader.onload = (event) => {
                                                                if (event.target?.result) {
                                                                    setAvatarPreview(event.target.result as string);
                                                                }
                                                            };
                                                            reader.readAsDataURL(file);
                                                        } else {
                                                           field.onChange(null);
                                                           setAvatarPreview(userProfile?.deliveryProfile?.avatar || userProfile?.avatar || null);
                                                        }
                                                    }}
                                                    accept="image/png, image/jpeg, image/webp"
                                                />
                                            </>
                                        )}
                                    />
                                </div>
                                {errors.avatar && <p className="text-sm text-destructive">{errors.avatar.message as string}</p>}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div className="space-y-2">
                                <Label htmlFor="name">Nombre y Apellido</Label>
                                <Input id="name" {...register("name")} />
                                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="dni">DNI</Label>
                                <Input id="dni" {...register("dni")} placeholder="Ej: 30123456" />
                                {errors.dni && <p className="text-sm text-destructive">{errors.dni.message}</p>}
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="address">Dirección</Label>
                            <Input id="address" {...register("address")} />
                            {errors.address && <p className="text-sm text-destructive">{errors.address.message}</p>}
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="phone">Teléfono de Contacto</Label>
                            <Input id="phone" {...register("phone")} />
                            {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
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
                                            onSelect={(e) => e.preventDefault()}
                                        >
                                            {zone}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button type="submit" disabled={isSubmitting || !userProfile} className="w-full sm:w-auto">
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                            Guardar Cambios
                        </Button>
                    </CardFooter>
                    </form>
                </Card>
            </TabsContent>
        </Tabs>
      </div>
  );
}

    