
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

const addressSchema = z.object({
  label: z.string().min(1, "La etiqueta es requerida (ej: Casa, Trabajo)."),
  address: z.string().min(5, "La dirección es requerida."),
});

export default function MisDireccionesPage() {
  const { userProfile, addSavedAddress, removeSavedAddress, setDefaultAddress, isLoaded } = useUser();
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
  
  const handleRemove = async (id: string) => {
    await removeSavedAddress(id);
  }

  const handleSetDefault = async (id: string) => {
    await setDefaultAddress(id);
  }

  if (!isLoaded || !userProfile) {
    return <AuthLoader />;
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-2xl">
      <div className="flex items-center justify-between mb-6 pt-12 md:pt-0">
        <h1 className="text-3xl font-bold text-white">
          Mis Direcciones
        </h1>
        <Button onClick={() => setIsAdding(true)}>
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
                    {errors.label && <p className="text-red-500 text-sm mt-1">{errors.label.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="address">Dirección</Label>
                    <Input id="address" {...register("address")} placeholder="Calle Falsa 123, Río Colorado"/>
                    {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address.message}</p>}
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
      
      {addresses.length > 0 ? (
        <div className="grid gap-4">
          {addresses.map(addr => (
            <div key={addr.id} className="bg-neutral-900 rounded-xl p-4 flex flex-col sm:flex-row items-start justify-between gap-4">
              <div className="flex items-start gap-4 flex-1">
                <MapPin className="w-6 h-6 text-orange-600 mt-1 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="text-white font-medium">{addr.label}</h3>
                  <p className="text-sm text-gray-400">{addr.address}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-center">
                 {!addr.isDefault && (
                   <Button variant="outline" size="sm" onClick={() => handleSetDefault(addr.id)}>
                     <Star className="w-3 h-3 mr-1.5"/>
                     Principal
                   </Button>
                 )}
                 {addr.isDefault && (
                    <Badge>Principal</Badge>
                 )}
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon">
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
                            <AlertDialogAction onClick={() => handleRemove(addr.id)}>
                                Sí, eliminar
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-neutral-900 rounded-2xl">
          <MapPin className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h3 className="font-semibold text-white">No tienes direcciones guardadas</h3>
          <p className="text-gray-400 text-sm mt-1">Agrega una para agilizar tus compras.</p>
        </div>
      )}
    </div>
  );
}
