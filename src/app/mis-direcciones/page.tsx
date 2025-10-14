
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

const addressSchema = z.object({
  label: z.string().min(1, "La etiqueta es requerida (ej: Casa, Trabajo)."),
  address: z.string().min(5, "La dirección es requerida."),
});

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="w-20 h-20 rounded-full bg-neutral-800 flex items-center justify-center mb-4">
        <MapPin className="w-10 h-10 text-gray-500" />
      </div>
      <h3 className="text-lg font-semibold text-gray-300 mb-2">
        No tienes direcciones guardadas
      </h3>
      <p className="text-sm text-gray-500 text-center max-w-xs leading-relaxed">
        Agrega una dirección para agilizar tus compras.
      </p>
    </div>
  );
}

function AddressList({ addresses }: { addresses: SavedAddress[] }) {
  const { removeSavedAddress, setDefaultAddress } = useUser();
  return (
    <div className="grid gap-3 sm:gap-4">
      {addresses.map(addr => (
        <div
          key={addr.id}
          className="bg-neutral-800 hover:bg-neutral-750 rounded-xl p-4 transition-colors flex items-start justify-between"
        >
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <MapPin className="w-5 h-5 text-orange-600 mt-1 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <h3 className="text-sm sm:text-base text-white font-medium mb-1">
                {addr.label}
              </h3>
              <p className="text-xs sm:text-sm text-gray-400 break-words">
                {addr.address}
              </p>
              {addr.isDefault && (
                <span className="inline-block mt-2 px-2 py-1 bg-orange-600/20 text-orange-600 text-xs rounded-full">
                  Predeterminada
                </span>
              )}
            </div>
          </div>
           <div className="flex items-center gap-1 self-start sm:self-center">
            {!addr.isDefault && (
              <Button variant="outline" size="sm" onClick={() => setDefaultAddress(addr.id)}>
                <Star className="w-3 h-3 mr-1.5"/>
                Principal
              </Button>
            )}
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="flex-shrink-0">
                      <Trash2 className="w-4 h-4 text-red-500" />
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
    await addSavedAddress({ ...data, isDefault: addresses.length === 0 });
    reset();
    setIsAdding(false);
  };
  
  if (!isLoaded || !userProfile) {
    return <AuthLoader />;
  }

  return (
    <div className="px-4 py-6 md:px-6 md:py-8 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6 pt-12 md:pt-0">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">
          Mis Direcciones
        </h1>
        <Button
          onClick={() => setIsAdding(true)}
          className="bg-orange-600 hover:bg-orange-700 text-white"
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
            <form onSubmit={handleSubmit(handleAddAddress)} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="label">Etiqueta</Label>
                    <Input id="label" {...register("label")} placeholder="Ej: Casa, Oficina"/>
                    {errors.label && <p className="text-red-500 text-sm mt-1">{errors.label.message as string}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="address">Dirección</Label>
                    <Input id="address" {...register("address")} placeholder="Calle Falsa 123, Río Colorado"/>
                    {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address.message as string}</p>}
                </div>
                <DialogFooter>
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
      
      <div className="bg-neutral-900 rounded-2xl p-4 sm:p-6">
        {addresses.length > 0 ? (
           <AddressList addresses={addresses} />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}
