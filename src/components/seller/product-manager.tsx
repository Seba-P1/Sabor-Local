
"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { useForm, useFieldArray, Controller, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { productSchema, type ProductFormValues } from "@/lib/validators/seller";
import { useProducts } from "@/hooks/use-products";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";

import { uploadAndProcessImage } from "@/lib/actions/image-actions";
import { compressImage } from "@/lib/image-compression";
import { cn, formatPrice } from "@/lib/utils";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Plus, PlusCircle, Trash2, XCircle, Upload, MoreVertical, Pencil, UtensilsCrossed, Loader2, Bike, Package, X, Check } from "lucide-react";
import type { Product } from "@/types";

// ========================================
// MANAGER COMPONENT
// ========================================

interface ProductManagerProps {
  sellerId: string;
}

export function ProductManager({ sellerId }: ProductManagerProps) {
  const { products, isLoading, addProduct, updateProduct, removeProduct, getProductById } = useProducts();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditingShipping, setIsEditingShipping] = useState(false);
  const { userProfile, updateUserProfile } = useUser();
  const { toast } = useToast();

  const { register, handleSubmit, setValue } = useForm<{ shippingPrice?: number }>();
  
  const onShippingSubmit: SubmitHandler<{shippingPrice?: number}> = useCallback(async (data) => {
    if (userProfile?.seller_profile) {
      // Usamos el ...userProfile.seller_profile para no perder otros datos del perfil
      await updateUserProfile({ seller_profile: { ...userProfile.seller_profile, shippingPrice: data.shippingPrice || 0 }});
      setValue("shippingPrice", data.shippingPrice);
      setIsEditingShipping(false);
      toast({ title: "Costo de envío actualizado." });
    }
  }, [userProfile, updateUserProfile, setValue, toast]);


  const handleNew = () => {
    setEditingProduct(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setIsDialogOpen(true);
  };
  
  const handleDuplicate = (product: Product) => {
     setEditingProduct({
        ...product,
        id: '', // Clear ID to indicate duplication
        name: `${product.name} (Copia)`
     });
     setIsDialogOpen(true);
  }

  const handleClose = () => {
    setIsDialogOpen(false);
    setEditingProduct(null);
  };

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary"/></div>;
  }

  return (
    <div className="space-y-4">
      {/* TARJETA DE COSTO DE ENVÍO */}
      <Card className="p-0">
        <CardContent className="p-3 flex flex-row justify-between items-center gap-2">
           <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600">
                 <Bike className="w-5 h-5"/>
              </div>
              <div>
                 <p className="text-xs text-muted-foreground font-medium uppercase">Envío Base</p>
                 <p className="text-lg font-bold">{formatPrice(userProfile?.seller_profile?.shippingPrice || 0)}</p>
              </div>
           </div>
           {isEditingShipping ? (
              <form onSubmit={handleSubmit(onShippingSubmit)} className="flex gap-2">
                 <Input type="number" {...register("shippingPrice")} placeholder="$" className="w-24 h-9"/>
                 <Button type="submit" size="sm" className="h-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90">Ok</Button>
              </form>
           ) : (
              <Button 
                variant="default" 
                size="sm" 
                onClick={() => setIsEditingShipping(true)}
                className="h-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Editar
              </Button>
           )}
        </CardContent>
      </Card>
      
      {/* SECCIÓN DE PRODUCTOS */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl sm:text-2xl font-bold">Mis Productos ({products.length})</h2>
        <Button onClick={handleNew} className="rounded-full">
          <Plus className="mr-2 h-4 w-4" /> Nuevo
        </Button>
      </div>

      {products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map(product => (
            <ProductDisplayCard 
              key={product.id} 
              product={product} 
              onEdit={() => handleEdit(product)}
              onDuplicate={() => handleDuplicate(product)}
              onRemove={() => removeProduct(product.id)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 border-2 border-dashed rounded-xl mt-6">
          <UtensilsCrossed className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50"/>
          <h3 className="font-medium text-lg">Tu menú está vacío</h3>
          <p className="text-muted-foreground mb-4 text-sm max-w-xs mx-auto">Agrega tu primer plato para que los clientes puedan empezar a comprar.</p>
          <Button onClick={handleNew} className="mx-auto">Crear Producto</Button>
        </div>
      )}

      <ProductFormDialog 
        isOpen={isDialogOpen} 
        onClose={handleClose} 
        productToEdit={editingProduct}
        sellerId={sellerId}
        addProduct={addProduct}
        updateProduct={updateProduct}
      />
    </div>
  );
}

// ========================================
// DISPLAY CARD COMPONENT
// ========================================

interface ProductDisplayCardProps {
  product: Product;
  onEdit: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

function ProductDisplayCard({ product, onEdit, onDuplicate, onRemove }: ProductDisplayCardProps) {
    return (
       <Card className="overflow-hidden group hover:shadow-md transition-shadow">
          <div className="aspect-video relative bg-muted">
             {product.images[0] && <Image src={product.images[0]} alt={product.name} fill className="object-cover"/>}
             <Badge variant={product.isActive ? "default" : "secondary"} className="absolute top-2 right-2 shadow-sm">
                {product.isActive ? "Activo" : "Pausado"}
             </Badge>
          </div>
          <CardContent className="p-4">
             <div className="flex justify-between items-start mb-2">
                <h4 className="font-semibold truncate flex-1" title={product.name}>{product.name}</h4>
                <DropdownMenu>
                   <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-6 w-6 -mr-2"><MoreVertical className="w-4 h-4"/></Button></DropdownMenuTrigger>
                   <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={onEdit}><Pencil className="w-4 h-4 mr-2"/> Editar</DropdownMenuItem>
                      <DropdownMenuItem onClick={onDuplicate}><PlusCircle className="w-4 h-4 mr-2"/> Duplicar</DropdownMenuItem>
                      <DropdownMenuSeparator/>
                      <AlertDialog>
                         <AlertDialogTrigger asChild><DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600"><Trash2 className="w-4 h-4 mr-2"/> Eliminar</DropdownMenuItem></AlertDialogTrigger>
                         <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>¿Eliminar producto?</AlertDialogTitle><AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={onRemove} className="bg-red-600">Eliminar</AlertDialogAction></AlertDialogFooter>
                         </AlertDialogContent>
                      </AlertDialog>
                   </DropdownMenuContent>
                </DropdownMenu>
             </div>
             <p className="text-xl font-bold mb-1">{formatPrice(product.basePrice)}</p>
             <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Package className="w-3 h-3"/> Stock: {product.stock}
             </div>
          </CardContent>
       </Card>
    );
}

// ========================================
// PRODUCT FORM DIALOG
// ========================================

interface ProductFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit: Product | null;
  sellerId: string;
  addProduct: (productData: Omit<Product, 'id' | 'seller' | 'createdAt' | 'sellerId' | 'isActive'>) => Promise<Product | null>;
  updateProduct: (productId: string, productData: Partial<Product>) => Promise<void>;
}

function ProductFormDialog({ isOpen, onClose, productToEdit, sellerId, addProduct, updateProduct }: ProductFormDialogProps) {
    const { user } = useUser();
    const { toast } = useToast();
    const isEditing = !!(productToEdit && productToEdit.id);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const form = useForm<ProductFormValues>({
        resolver: zodResolver(productSchema),
        defaultValues: { isActive: true, images: [], variants: [], category: '' }
    });

    const { register, control, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = form;

    const { fields: imageFields, append: appendImage, remove: removeImage } = useFieldArray({
        control,
        name: "images"
    });
    
    const selectedCategories = watch('category') ? (watch('category') as string).split(',').filter(Boolean) : [];


    useEffect(() => {
        if (isOpen && productToEdit) {
            reset({
                name: productToEdit.name,
                description: productToEdit.description,
                basePrice: productToEdit.basePrice,
                stock: productToEdit.stock,
                category: productToEdit.category,
                isActive: productToEdit.isActive,
                images: productToEdit.images,
                variants: productToEdit.variants || []
            });
        } else if (isOpen && !productToEdit) {
            reset({
              name: '',
              description: '',
              basePrice: 0,
              stock: 0,
              category: '',
              isActive: true,
              images: [],
              variants: []
            });
        }
    }, [isOpen, productToEdit, reset]);

    const onSubmit = useCallback(async (data: ProductFormValues) => {
        if (!user) {
            toast({ variant: "destructive", title: "Error", description: "Usuario no autenticado." });
            return;
        }
        
        try {
            const imageUploadPromises = data.images.map(async (image) => {
                if (typeof image === 'string') return image;
                if (image instanceof File) {
                    const compressedFile = await compressImage(image);
                    const formData = new FormData();
                    formData.append('image', compressedFile);
                    formData.append('path', `products/${user.id}`);
                    const result = await uploadAndProcessImage(formData);
                    if (!result.success || !result.imageUrl) throw new Error('Error al subir imagen');
                    return result.imageUrl;
                }
                return null;
            });

            const finalImageUrls = (await Promise.all(imageUploadPromises)).filter((url): url is string => !!url);
            
            const productData = { ...data, images: finalImageUrls, category: selectedCategories.join(',') };
            
            if (isEditing) {
                await updateProduct(productToEdit!.id, productData);
                toast({ title: "Producto Actualizado" });
            } else {
                await addProduct(productData);
                toast({ title: "Producto Creado" });
            }
            onClose();

        } catch (error: any) {
            console.error("Error en formulario de producto:", error);
            toast({ variant: 'destructive', title: "Error", description: "No se pudo guardar el producto." });
        }
    }, [user, isEditing, productToEdit, onClose, addProduct, updateProduct, toast, selectedCategories]);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0">
                <DialogHeader className="p-6 pb-4 border-b">
                    <DialogTitle>{isEditing ? 'Editar Producto' : 'Nuevo Producto'}</DialogTitle>
                    <DialogDescription>Completa los detalles de tu plato.</DialogDescription>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto">
                    <form id="product-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
                        {/* Form fields */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label htmlFor="name">Nombre</Label><Input id="name" {...register("name")} />{errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}</div>
                            <div className="space-y-2">
                                <Label htmlFor="category">Categoría(s)</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" role="combobox" className="w-full justify-between h-10 font-normal">
                                            <div className="flex gap-1 flex-wrap">
                                                {selectedCategories.length > 0 ? selectedCategories.map(c => <Badge key={c} variant="secondary">{c}</Badge>) : "Seleccionar..."}
                                            </div>
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                        <Command>
                                            <CommandInput placeholder="Buscar categoría..."/>
                                            <CommandList>
                                                <CommandEmpty>No se encontró la categoría.</CommandEmpty>
                                                <CommandGroup>
                                                    {PREDEFINED_CATEGORIES.map(cat => (
                                                        <CommandItem
                                                            key={cat}
                                                            onSelect={() => {
                                                                const current = selectedCategories;
                                                                const next = current.includes(cat) ? current.filter(c => c !== cat) : [...current, cat];
                                                                setValue('category', next.join(','), { shouldValidate: true });
                                                            }}
                                                        >
                                                            <Check className={cn("mr-2 h-4 w-4", selectedCategories.includes(cat) ? "opacity-100" : "opacity-0")} />
                                                            {cat}
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                                {errors.category && <p className="text-destructive text-xs">{errors.category.message}</p>}
                            </div>
                        </div>
                        <div className="space-y-2"><Label htmlFor="description">Descripción</Label><Textarea id="description" {...register("description")} />{errors.description && <p className="text-destructive text-xs">{errors.description.message}</p>}</div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2"><Label htmlFor="basePrice">Precio</Label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span><Input id="basePrice" type="number" className="pl-6" {...register("basePrice")} /></div></div>
                            <div className="space-y-2"><Label htmlFor="stock">Stock Diario</Label><Input id="stock" type="number" {...register("stock")} /></div>
                        </div>
                        <div className="space-y-3">
                            <Label>Imágenes</Label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {imageFields.map((field, index) => {
                                const val = (field as any).value || field;
                                const preview = val instanceof File ? URL.createObjectURL(val) : (typeof val === 'string' ? val : '');
                                if (!preview) return null; // FIX: Don't render if preview is empty
                                return (
                                    <div key={field.id} className="aspect-square relative rounded-md overflow-hidden border">
                                        <Image src={preview} alt="preview" fill className="object-cover"/>
                                        <button type="button" onClick={() => removeImage(index)} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 hover:bg-red-500"><XCircle className="w-4 h-4"/></button>
                                    </div>
                                )
                                })}
                                <div className="aspect-square rounded-md border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 text-muted-foreground" onClick={() => fileInputRef.current?.click()}>
                                <Upload className="w-6 h-6 mb-1"/><span className="text-xs">Subir</span>
                                </div>
                            </div>
                            <Input type="file" multiple className="hidden" ref={fileInputRef} accept="image/*"
                                onChange={(e) => {
                                const files = Array.from(e.target.files || []);
                                files.forEach(f => appendImage(f));
                                }}
                            />
                            {errors.images && <p className="text-destructive text-xs">{errors.images.message as string}</p>}
                        </div>
                        <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/10">
                            <div className="space-y-0.5"><Label>Producto Activo</Label><p className="text-xs text-muted-foreground">Desactivar para ocultar de la tienda.</p></div>
                            <Controller name="isActive" control={control} render={({field}) => <Switch checked={field.value} onCheckedChange={field.onChange}/>} />
                        </div>
                    </form>
                </div>
                 <DialogFooter className="p-4 border-t bg-background">
                    <Button variant="outline" onClick={onClose}>Cancelar</Button>
                    <Button type="submit" form="product-form" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        {isEditing ? 'Guardar Cambios' : 'Crear Producto'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
