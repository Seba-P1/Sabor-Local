
"use client";

import { useState, useRef } from "react";
import { useForm, type SubmitHandler, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Header } from "@/components/header";
import { AuthLoader } from "@/components/auth-loader";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PlusCircle, UtensilsCrossed, Upload, User as UserIcon, Trash2 } from "lucide-react";
import type { Product, Seller } from "@/types";
import { useProducts } from "@/hooks/use-products";
import Link from "next/link";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const PREDEFINED_CATEGORIES = ["Bebidas", "Carnes", "Combos", "Empanadas", "Hamburguesas", "Helados", "Panadería", "Pizzas", "Postres", "Promociones", "Sándwiches", "Sushi"];

const productSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres."),
  price: z.coerce.number().positive("El precio debe ser un número positivo."),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo."),
  category: z.string().min(1, "Debes seleccionar una categoría."),
  image: z
    .any()
    .refine((files) => files?.length == 1, "La imagen es requerida.")
    .refine((files) => files?.[0]?.size <= MAX_FILE_SIZE, `El tamaño máximo es de 5MB.`)
    .refine(
      (files) => ACCEPTED_IMAGE_TYPES.includes(files?.[0]?.type),
      "Solo se aceptan formatos .jpg, .jpeg, .png y .webp."
    ),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function SellerDashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { products, addProduct, removeProduct } = useProducts();
  const [showForm, setShowForm] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
  });
  
  if (loading) {
    return <AuthLoader />;
  }

  if (!user) {
    router.push("/login?redirect=/dashboard/vendedor");
    return <AuthLoader />;
  }
  
  const currentSeller: Seller = {
    id: user.uid,
    name: user.displayName || user.email || 'Vendedor Anónimo',
    avatar: user.photoURL || `https://placehold.co/100x100.png`
  };
  
  const sellerProducts = products.filter(p => p.seller.id === user.uid);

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

  const onSubmit: SubmitHandler<ProductFormValues> = async (data) => {
    try {
      const imageFile = data.image[0] as File;
      const imageDataUrl = await readFileAsDataURL(imageFile);
      
      const newProductData = {
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category,
        image: imageDataUrl,
        stock: data.stock,
        dataAiHint: `${data.category} ${data.name}`.toLowerCase().substring(0, 20),
      };

      addProduct(newProductData, currentSeller);
      
      reset();
      setImagePreview(null);
      setShowForm(false);

    } catch (error) {
      console.error("Error al procesar el formulario:", error);
    }
  };
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const handleToggleForm = () => {
    setShowForm(prev => !prev);
    if (showForm) {
        reset();
        setImagePreview(null);
    }
  }

  const handleCloseForm = () => {
    reset();
    setImagePreview(null);
    setShowForm(false);
  }

  return (
    <div className="flex flex-col min-h-screen bg-muted/20">
      <Header />
      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="mb-8 p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                    <AvatarImage src={currentSeller.avatar} alt={currentSeller.name} />
                    <AvatarFallback><UserIcon /></AvatarFallback>
                </Avatar>
                <div>
                    <h1 className="text-2xl font-bold font-headline">{currentSeller.name}</h1>
                    <Link href={`/vendedor/${currentSeller.id}`} className="text-sm text-primary hover:underline">
                        Ver perfil público
                    </Link>
                </div>
            </div>
            <Button onClick={handleToggleForm}>
                <PlusCircle className="mr-2"/>
                {showForm ? 'Cancelar' : 'Agregar Producto'}
            </Button>
        </Card>

        {showForm && (
            <Card className="mb-8">
            <CardHeader>
                <CardTitle>Nuevo Producto</CardTitle>
                <CardDescription>Completa los datos para agregar un nuevo producto a tu tienda.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="name">Nombre del Producto</Label>
                        <Input id="name" {...register("name")} />
                        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="price">Precio (ARS)</Label>
                        <Input id="price" type="number" step="1" {...register("price")} />
                        {errors.price && <p className="text-sm text-destructive">{errors.price.message}</p>}
                    </div>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="description">Descripción</Label>
                    <Textarea id="description" {...register("description")} />
                    {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="category">Categoría</Label>
                        <Controller
                            name="category"
                            control={control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecciona una categoría" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {PREDEFINED_CATEGORIES.map(cat => (
                                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                        {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="stock">Stock disponible</Label>
                        <Input id="stock" type="number" step="1" {...register("stock")} />
                        {errors.stock && <p className="text-sm text-destructive">{errors.stock.message}</p>}
                    </div>
                     <div className="space-y-2">
                      <Label htmlFor="image">Imagen del Producto</Label>
                       <Controller
                        name="image"
                        control={control}
                        render={({ field }) => (
                            <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  className="w-full"
                                  onClick={() => fileInputRef.current?.click()}
                                >
                                    <Upload className="mr-2"/>
                                    Seleccionar archivo
                                </Button>
                                <Input
                                    type="file"
                                    className="hidden"
                                    ref={fileInputRef}
                                    onBlur={field.onBlur}
                                    name={field.name}
                                    onChange={(e) => {
                                        const files = e.target.files;
                                        field.onChange(files);
                                        if (files && files[0]) {
                                            const reader = new FileReader();
                                            reader.onload = (e) => setImagePreview(e.target?.result as string);
                                            reader.readAsDataURL(files[0]);
                                        } else {
                                          setImagePreview(null);
                                        }
                                    }}
                                    accept="image/png, image/jpeg, image/webp"
                                />
                            </>
                        )}
                        />
                      {errors.image && <p className="text-sm text-destructive">{errors.image.message as string}</p>}
                    </div>
                </div>
                
                 {imagePreview && (
                    <div className="space-y-2">
                      <Label>Vista Previa</Label>
                      <div className="relative w-full max-w-sm h-48 rounded-md overflow-hidden border">
                         <Image src={imagePreview} alt="Vista previa" layout="fill" objectFit="cover" />
                      </div>
                    </div>
                  )}

                <div className="flex justify-end gap-4">
                    <Button type="button" variant="ghost" onClick={handleCloseForm}>Cerrar</Button>
                    <Button type="submit">Agregar Producto</Button>
                </div>
                </form>
            </CardContent>
            </Card>
        )}
        
        <h2 className="text-2xl font-bold mb-6 font-headline">Mis Productos</h2>
        {sellerProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sellerProducts.map((product) => (
                <Card key={product.id} className="overflow-hidden flex flex-col">
                    <div className="relative aspect-video w-full">
                        <Image src={product.image} alt={product.name} fill className="object-cover" />
                    </div>
                    <CardHeader className="flex-grow">
                        <CardTitle className="truncate">{product.name}</CardTitle>
                        <CardDescription className="line-clamp-2 h-10">{product.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-between items-center">
                        <p className="text-xl font-bold">{formatPrice(product.price)}</p>
                        <p className="text-sm font-medium text-muted-foreground">Stock: {product.stock}</p>
                    </CardContent>
                     <CardContent>
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                                 <Button variant="destructive" className="w-full">
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Eliminar
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta acción no se puede deshacer. Esto eliminará permanentemente tu producto.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => removeProduct(product.id)}>
                                    Sí, eliminar
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </CardContent>
                </Card>
            ))}
            </div>
        ) : (
             !showForm &&
            <Alert className="max-w-md mx-auto">
                <UtensilsCrossed className="h-4 w-4" />
                <AlertTitle>¡Aún no tienes productos!</AlertTitle>
                <AlertDescription>
                    Usa el botón "Agregar Producto" para empezar a vender.
                </AlertDescription>
            </Alert>
        )}
      </main>
    </div>
  );
}

    