
'use client';

import { useUser } from '@/hooks/use-user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, MapPin, Trash2, Loader2, Star } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { AuthLoader } from '@/components/auth-loader';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import type { SavedAddress } from '@/types';
import { Textarea } from '@/components/ui/textarea';

const addressSchema = z.object({
  label: z.string().min(1, "La etiqueta es requerida (ej: Casa, Trabajo)."),
  street: z.string().min(3, "El nombre de la calle es requerido."),
  streetNumber: z.string().min(1, "La altura es requerida."),
  floorApartment: z.string().optional(),
  observations: z.string().optional(),
});

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
        <MapPin className="w-10 h-10 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">
        No tienes direcciones guardadas
      </h3>
      <p className="text-sm text-muted-foreground text-center max-w-xs leading-relaxed">
        Agrega una dirección para agilizar tus compras.
      </p>
    </div>
  );
}

function AddressList({ addresses }: { addresses: SavedAddress[] }) {
  const { removeSavedAddress, setDefaultAddress } = useUser();

  const formatFullAddress = (addr: SavedAddress) => {
    let fullAddress = `${addr.street} ${addr.streetNumber}`;
    if (addr.floorApartment) {
      fullAddress += `, ${addr.floorApartment}`;
    }
    return fullAddress;
  }

  return (
    <div className="grid gap-3 sm:gap-4">
      {addresses.map(addr => (
        <div
          key={addr.id}
          className="bg-card border rounded-xl p-4 transition-colors"
        >
          <div className="flex items-start gap-4">
            <MapPin className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-base text-foreground font-medium">
                        {addr.label}
                    </h3>
                    <div className="flex items-center gap-1">
                        {!addr.isDefault && (
                        <Button variant="outline" size="sm" onClick={() => setDefaultAddress(addr.id)}>
                            <Star className="w-3 h-3 mr-1.5"/>
                            Principal
                        </Button>
                        )}
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="flex-shrink-0 text-muted-foreground hover:text-destructive">
                                <Trash2 className="w-4 h-4" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>¿Eliminar dirección?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta acción no se puede deshacer.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => removeSavedAddress(addr.id)}>
                                        Sí, eliminar
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-sm text-muted-foreground break-words">
                        {formatFullAddress(addr)}
                    </p>
                    {addr.observations && (
                        <p className="text-xs text-muted-foreground/80 break-words">
                        <span className="font-medium">Obs:</span> {addr.observations}
                        </p>
                    )}
                    {addr.isDefault && (
                        <Badge variant="outline" className="mt-2 text-primary border-primary">
                        Predeterminada
                        </Badge>
                    )}
                </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}


export default function MisDireccionesPage() {
  const { userProfile, addSavedAddress, isLoaded } = useUser();
  const [isAdding, setIsAdding] = useState(false);
  
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(addressSchema),
  });

  const addresses = userProfile?.buyerProfile?.savedAddresses || [];
  
  const handleAddAddress = async (data: z.infer<typeof addressSchema>) => {
    await addSavedAddress({
      ...data,
      isDefault: addresses.length === 0,
    });
    reset();
    setIsAdding(false);
  };
  
  if (!isLoaded || !userProfile) {
    return <AuthLoader />;
  }

  return (
    <div className="px-4 py-6 md:px-6 md:py-8 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6 pt-12 md:pt-0">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
          Mis Direcciones
        </h1>
        <Button
          onClick={() => setIsAdding(true)}
          size="sm"
        >
          <Plus className="w-4 h-4 mr-2" />
          Agregar
        </Button>
      </div>

      <Dialog open={isAdding} onOpenChange={setIsAdding}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Nueva Dirección</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(handleAddAddress)} className="flex flex-col overflow-hidden">
              <div className="overflow-y-auto px-6 py-4 space-y-4">
                  <div className="space-y-2">
                      <Label htmlFor="label">Etiqueta</Label>
                      <Input id="label" {...register("label")} placeholder="Ej: Casa, Oficina"/>
                      {errors.label && <p className="text-destructive text-sm mt-1">{errors.label.message as string}</p>}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-2 col-span-2">
                        <Label htmlFor="street">Calle</Label>
                        <Input id="street" {...register("street")} placeholder="Ej: Av. San Martín"/>
                        {errors.street && <p className="text-destructive text-sm mt-1">{errors.street.message as string}</p>}
                    </div>
                     <div className="space-y-2 col-span-1">
                        <Label htmlFor="streetNumber">Altura</Label>
                        <Input id="streetNumber" {...register("streetNumber")} placeholder="Ej: 1234"/>
                        {errors.streetNumber && <p className="text-destructive text-sm mt-1">{errors.streetNumber.message as string}</p>}
                    </div>
                  </div>
                  <div className="space-y-2">
                        <Label htmlFor="floorApartment">Piso / Depto (Opcional)</Label>
                        <Input id="floorApartment" {...register("floorApartment")} placeholder="Ej: Piso 3, Depto B"/>
                  </div>
                  <div className="space-y-2">
                        <Label htmlFor="observations">Observaciones (Opcional)</Label>
                        <Textarea id="observations" {...register("observations")} placeholder="Ej: Portón verde, tocar timbre dos veces."/>
                  </div>
              </div>
                <DialogFooter className="border-t p-6">
                    <DialogClose asChild>
                        <Button type="button" variant="ghost">Cancelar</Button>
                    </DialogClose>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="animate-spin mr-2"/>}
                        Guardar
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>
      
      <div className="bg-card border rounded-2xl p-4 sm:p-6">
        {addresses.length > 0 ? (
           <AddressList addresses={addresses} />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}
