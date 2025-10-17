

"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useForm, type SubmitHandler, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useUser } from "@/hooks/use-user";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { format } from "date-fns";
import { es } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlusCircle, UtensilsCrossed, Upload, User as UserIcon, Trash2, Edit, ShoppingBag, Contact, Truck, Store, Package, Clock, CheckCircle, XCircle, CookingPot, Phone, Settings, Link as LinkIcon, CheckCircle2, Send, Bell, UserCheck, Star, MessageSquareQuote, Copy, Timer, Loader2, ImageIcon, Pencil, MoreVertical, Eye, Plus, AlertCircle, Check } from "lucide-react";
import type { Product, Seller, Order, OrderStatus, SellerType, ShippingAlert, Rating, OrderItem, UserProfile, VariantGroup, VariantOption, Buyer, TimeShift, DayOfWeek } from "@/types";
import { useProducts } from "@/hooks/use-products";
import { useOrders } from "@/hooks/use-orders";
import Link from "next/link";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";
import { useShippingAlerts } from "@/hooks/use-shipping-alerts";
import { useRatings } from "@/hooks/use-ratings";
import { Timestamp, collection, getDocs, query, onSnapshot, where, doc, getDoc, serverTimestamp } from "firebase/firestore";
import { WorkingHoursManager } from "@/components/working-hours-manager";
import { db } from "@/lib/firebase";
import { uploadImage, deleteImage } from "@/lib/storage";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

// REFACTOR: Images should not be validated as Files on the server-side schema.
// This schema is now primarily for client-side form validation.
// This schema is now primarily for client-side form validation.
const imageSchema = z.union([
  z.string().url("URL inválida"),
  z.any().refine(
    (file) => file instanceof File && file.size <= MAX_FILE_SIZE, `El tamaño máximo es 5MB.`
  ).refine(
    (file) => file instanceof File && ACCEPTED_IMAGE_TYPES.includes(file.type), "Formato de imagen no válido."
  )
]);


const variantOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1, "El nombre de la opción no puede estar vacío."),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo.").default(0),
  extraUnitPrice: z.coerce.number().int().min(0, "El precio extra no puede ser negativo.").default(0),
});

const variantGroupSchema = z.object({
    variantGroup: z.string().min(1, "El nombre del grupo no puede estar vacío."),
    type: z.enum(['single', 'multi']),
    selectionCount: z.coerce.number().int().min(1, "Debe ser al menos 1.").default(1),
    options: z.array(variantOptionSchema).min(1, "Debe haber al menos una opción."),
});


const productSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres."),
  basePrice: z.coerce.number().positive("El precio del producto debe ser un número positivo."),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo."),
  category: z.string().min(1, "Debes seleccionar una categoría."),
  isActive: z.boolean().default(true),
  images: z.array(imageSchema).min(1, "Se requiere al menos una imagen."),
  variants: z.array(variantGroupSchema).optional(),
});

const sellerSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  sellerType: z.enum(["cocinero", "cocinera", "restaurante", "bar", "local"], {
    required_error: "Debes seleccionar un tipo de perfil.",
  }),
  bio: z.string().max(200, "La descripción no puede superar los 200 caracteres.").optional(),
  phone: z.string().regex(/^[0-9-+\s()]*$/, "Número de teléfono inválido.").optional(),
  address: z.string().min(10, "La dirección debe tener al menos 10 caracteres.").optional(),
  shippingPrice: z.coerce.number().min(0, "El costo de envío no puede ser negativo.").optional(),
  avatar: z
    .any()
    .optional()
    .refine((files) => !files || files?.length === 0 || files?.[0]?.size <= MAX_FILE_SIZE, `El tamaño máximo es de 5MB.`)
    .refine(
      (files) => !files || files?.length === 0 || ACCEPTED_IMAGE_TYPES.includes(files?.[0]?.type),
      "Solo se aceptan formatos .jpg, .jpeg, .png y .webp."
    ).or(z.string()),
});

type ProductFormValues = z.infer<typeof productSchema>;
type SellerFormValues = z.infer<typeof sellerSchema>;

const statusConfig: Record<OrderStatus, { label: string; icon: React.ElementType; color: string }> = {
    pendiente: { label: 'Pendiente', icon: Clock, color: 'bg-yellow-500' },
    aceptado: { label: 'Aceptado', icon: CookingPot, color: 'bg-blue-500' },
    entregado: { label: 'Entregado', icon: CheckCircle, color: 'bg-green-500' },
    cancelado: { label: 'Cancelado', icon: XCircle, color: 'bg-red-500' },
};

const SELLER_TYPES: {value: SellerType, label: string}[] = [
    { value: 'cocinero', label: 'Cocinero Particular' },
    { value: 'cocinera', label: 'Cocinera Particular' },
    { value: 'restaurante', label: 'Restaurante' },
    { value: 'bar', label: 'Bar' },
    { value: 'local', label: 'Local de Comida' }
];

function GeneralRating({ order, roleToRate, onRated }: { order: Order, roleToRate: 'seller' | 'buyer', onRated: () => void }) {
    const { addRating } = useRatings();
    const { user, userProfile } = useUser();
    const [hoverRating, setHoverRating] = useState(0);
    const [currentRating, setCurrentRating] = useState(0);
    const [comment, setComment] = useState('');
    const [ratedUser, setRatedUser] = useState<UserProfile | null>(null);

    useEffect(() => {
        const fetchRatedUser = async () => {
            let userToRate: UserProfile | null = null;
            if (roleToRate === 'seller') {
                // Seller is rating the buyer
                const buyerProfileRef = doc(db, 'users', order.buyer.id);
                const docSnap = await getDoc(buyerProfileRef);
                if(docSnap.exists()){
                    userToRate = docSnap.data() as UserProfile;
                }
            } else {
                 // Buyer is rating the seller (this component is on seller dash, so this is for buyer)
                 const buyerProfileRef = doc(db, 'users', order.buyer.id);
                 const docSnap = await getDoc(buyerProfileRef);
                 if(docSnap.exists()){
                     userToRate = docSnap.data() as UserProfile;
                 }
            }
            setRatedUser(userToRate);
        };
        fetchRatedUser();
    }, [order, roleToRate]);
    
    const ratedRole = roleToRate === 'seller' ? 'vendedor' : 'comprador';

    const handleRating = () => {
        if (!ratedUser || !user || currentRating === 0) return;
        
        addRating({
            orderId: order.id,
            ratedByUserId: user.uid,
            ratedUserId: ratedUser.id,
            roleOfRatedUser: roleToRate,
            score: currentRating,
            comment: comment
        });

        onRated();
    }
    
    return (
        <Card className="bg-accent/10 border-accent/20 p-4 mt-4">
            <CardHeader className="p-0 pb-2">
                <CardTitle className="text-base">¡Valora al ${ratedRole}!</CardTitle>
                <CardDescription className="text-sm">Califica tu experiencia con ${ratedUser?.name || `el ${ratedRole}`}.</CardDescription>
            </CardHeader>
            <CardContent className="p-0 flex flex-col gap-4">
                <div className="flex items-center gap-1 my-2 self-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            className={cn(
                                "h-8 w-8 cursor-pointer",
                                (hoverRating >= star || currentRating >= star) 
                                    ? 'text-yellow-500 fill-yellow-400' 
                                    : 'text-gray-300'
                            )}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setCurrentRating(star)}
                        />
                    ))}
                </div>
                <Textarea 
                    placeholder="Deja un comentario (opcional)..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    maxLength={250}
                    className="bg-background"
                />
                <Button 
                    size="sm" 
                    disabled={currentRating === 0} 
                    onClick={handleRating}
                >
                    Enviar Calificación
                </Button>
            </CardContent>
        </Card>
    )
}

function MercadoPagoConnectCard({ seller, onConnect }: { seller: UserProfile | null, onConnect: () => void }) {
    if (seller?.sellerProfile?.mp_access_token) return null;

    return (
        <div className="bg-gradient-to-r from-primary/20 to-orange-400/20 border border-primary/30 rounded-xl p-4">
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-foreground font-bold text-sm mb-1">
                        Mercado Pago
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        Conectá tu cuenta para recibir pagos de forma automática y segura.
                    </p>
                    <Button 
                        size="sm"
                        onClick={onConnect} 
                        className="text-xs font-semibold py-1.5 px-3 h-auto"
                        disabled={!seller?.sellerProfile}
                    >
                        {seller?.sellerProfile ? 'Conectar con Mercado Pago' : 'Guarda tu perfil para conectar'}
                    </Button>
                </div>
            </div>
        </div>
    );
}


function ActiveShippingAlertCard({ alert }: { alert: ShippingAlert }) {
  const [deliveryPerson, setDeliveryPerson] = useState<UserProfile | null>(null);
  
  useEffect(() => {
    const fetchPerson = async () => {
      if (alert.deliveryPersonId) {
        const personRef = doc(db, 'users', alert.deliveryPersonId);
        const personSnap = await getDoc(personRef);
        if(personSnap.exists()) {
            setDeliveryPerson(personSnap.data() as UserProfile);
        }
      }
    };
    fetchPerson();
  }, [alert.deliveryPersonId]);
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };

  return (
    <Card className="p-3 sm:p-4">
      <p className="font-semibold text-sm sm:text-base">Destino: {alert.deliveryAddress}</p>
      <p className="text-xs sm:text-sm text-muted-foreground">Total: {formatPrice(alert.total)}</p>
      <Separator className="my-2" />
      {alert.status === 'pending' && (
        <Badge variant="secondary" className="flex items-center gap-2"><Bell/>Buscando repartidor...</Badge>
      )}
      {alert.status === 'accepted' && deliveryPerson && (
        <div className="flex items-center gap-2 text-sm">
          <UserCheck />
          <div>
            <p className="font-semibold">Repartidor asignado: {deliveryPerson.name}</p>
            <p className="text-xs sm:text-sm">Teléfono: {deliveryPerson.phone}</p>
          </div>
        </div>
      )}
    </Card>
  )
}

export default function SellerDashboardPage() {
  const { user, userProfile, updateUserProfile, addRoleToUser, isLoading: isAuthLoading } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addProduct, removeProduct, updateProduct, getProductById } = useProducts();
  const { orders, loadUserOrders, updateOrderStatus, setBuyerAsRated, isLoaded: ordersLoaded } = useOrders();
  const { createShippingAlert } = useShippingAlerts();
  const { getRatingsForUser, isLoaded: ratingsLoaded } = useRatings();
  
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [sellerRatings, setSellerRatings] = useState<Rating[]>([]);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const { toast } = useToast();
  const [isEditingShipping, setIsEditingShipping] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [sellerActiveAlerts, setSellerActiveAlerts] = useState<ShippingAlert[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  const {
    register: registerSeller,
    handleSubmit: handleSellerSubmit,
    reset: resetSellerForm,
    control: sellerControl,
    setValue: setSellerValue,
    formState: { errors: sellerErrors }
  } = useForm<SellerFormValues>({
      resolver: zodResolver(sellerSchema),
  });

  const handleBannerChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) return;
    const file = e.target.files?.[0];
    if (!file) return;
  
    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "Error",
        description: "La imagen no puede superar los 5MB.",
        variant: "destructive"
      });
      return;
    }
  
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast({
        title: "Error",
        description: "Solo se admiten archivos de imagen (JPG, PNG, WebP).",
        variant: "destructive"
      });
      return;
    }
  
    setIsUploading(true);
    try {
      // Si ya existe un banner, lo eliminamos primero
      if (userProfile?.sellerProfile?.bannerUrl) {
        await deleteImage(userProfile.sellerProfile.bannerUrl);
      }
      
      const bannerUrl = await uploadImage(file, `banners/${user.uid}`);
      
      await updateUserProfile({
        sellerProfile: {
          bannerUrl: bannerUrl
        }
      });
  
      toast({
        title: "Banner actualizado",
        description: "La imagen de portada se actualizó correctamente."
      });
    } catch (error) {
      console.error('Error al subir banner:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el banner.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveBanner = async () => {
    if (!user || !userProfile?.sellerProfile?.bannerUrl) return;

    setIsUploading(true);
    try {
      await deleteImage(userProfile.sellerProfile.bannerUrl);
      
      await updateUserProfile({
        sellerProfile: {
          bannerUrl: undefined
        }
      });
  
      toast({
        title: "Banner eliminado",
        description: "Se eliminó la imagen de portada."
      });
    } catch (error) {
      console.error('Error al eliminar banner:', error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el banner.",
        variant: "destructive"
      });
    } finally {
        setIsUploading(false);
    }
  };

  useEffect(() => {
    if (user && !isAuthLoading) {
      loadUserOrders(user.uid);
    }
  }, [user, isAuthLoading, loadUserOrders]);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
        router.push('/login');
        return;
    }
    
    if (userProfile?.sellerProfile) {
        const sellerData = userProfile.sellerProfile;
        resetSellerForm({
            name: sellerData.storeName,
            bio: sellerData.bio,
            address: sellerData.address,
            phone: userProfile.phone,
            shippingPrice: sellerData.shippingPrice,
            sellerType: userProfile.sellerProfile.sellerType || 'cocinero',
            avatar: sellerData.avatar,
        });
        setAvatarPreview(sellerData.avatar);
    } else {
        const defaultProfile: SellerFormValues = {
            name: user.displayName || '',
            sellerType: 'cocinero',
            avatar: user.photoURL || '',
            address: '',
            phone: user.phoneNumber || '',
            bio: '',
            shippingPrice: 0,
        };
        resetSellerForm(defaultProfile);
        setAvatarPreview(defaultProfile.avatar as string);
    }
  }, [user, isAuthLoading, userProfile, router, resetSellerForm]);
  
  useEffect(() => {
    if (userProfile?.id) {
        const q = query(collection(db, `users/${userProfile.id}/products`));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setProductsLoading(true);
            const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
            setSellerProducts(prods);
            setProductsLoading(false);
        }, (error) => {
             console.error("Error fetching seller products:", error);
             toast({ variant: 'destructive', title: 'Error de Carga', description: 'No se pudieron cargar tus productos en tiempo real.'});
             setProductsLoading(false);
        });
        return () => unsubscribe();
    } else {
        setSellerProducts([]);
        setProductsLoading(false);
    }
  }, [userProfile, toast]);
  
  useEffect(() => {
    if (user && ratingsLoaded && userProfile?.sellerProfile) {
      const fetchRatings = async () => {
        const ratings = await getRatingsForUser(user.uid);
        setSellerRatings(ratings);
      };
      fetchRatings();
    }
  }, [user, ratingsLoaded, getRatingsForUser, userProfile]);


  const {
    register: registerProduct,
    handleSubmit: handleProductSubmit,
    reset: resetProductForm,
    control: productControl,
    watch: watchProduct,
    formState: { errors: productErrors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
        isActive: true,
        images: [],
        variants: [],
    }
  });

  const { fields: imageFields, append: appendImage, remove: removeImage } = useFieldArray({
    control: productControl,
    name: "images"
  });

  const { fields: variantGroupFields, append: appendVariantGroup, remove: removeVariantGroup } = useFieldArray({
    control: productControl,
    name: "variants"
  });

  useEffect(() => {
    const mpStatus = searchParams.get('mp_status');
    if (mpStatus) {
      if (mpStatus === 'connected') {
        toast({
          title: "¡Cuenta conectada!",
          description: "Tu cuenta de Mercado Pago se ha vinculado correctamente.",
          variant: "default"
        });
         setActiveTab("products");
      } else {
        toast({
          title: "Error de conexión",
          description: "No se pudo conectar tu cuenta de Mercado Pago. Por favor, intenta de nuevo.",
          variant: "destructive"
        });
      }
      router.replace('/dashboard/vendedor');
    }
  }, [searchParams, router, toast]);

  useEffect(() => {
      if (!user) return;
      const q = query(collection(db, "alerts"), where('sellerId', '==', user.uid), where('status', 'in', ['pending', 'accepted']));
      const unsubscribe = onSnapshot(q, (snapshot) => {
          const alerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingAlert));
          setSellerActiveAlerts(alerts);
      });
      return () => unsubscribe();
  }, [user]);

  const sellerOrders = useMemo(() => {
    if (!user) return [];
    return orders
      .filter(o => o.sellerId === user.uid && o.status && statusConfig[o.status])
  }, [orders, user]);

  const ordersReadyForShipping = useMemo(() => {
    return sellerOrders.filter(
      o => o.status === 'aceptado' && o.shippingOption === 'delivery' && !sellerActiveAlerts.some(sa => sa.orderId === o.id)
    );
  }, [sellerOrders, sellerActiveAlerts]);
  
  const pendingOrdersCount = useMemo(() => {
    return sellerOrders.filter(o => o.status === 'pendiente' && o.paymentStatus === 'approved').length;
  }, [sellerOrders]);

  const handleMercadoPagoConnect = useCallback(() => {
    if (!user || !userProfile?.sellerProfile) {
        toast({ variant: 'destructive', title: 'Perfil no encontrado', description: 'Guarda tu perfil de vendedor antes de conectar Mercado Pago.'});
        return;
    };
    const clientId = process.env.NEXT_PUBLIC_MERCADOPAGO_CLIENT_ID;
    const redirectUri = `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/oauth/callback`;
    const state = user.uid;
    const oauthUrl = `https://auth.mercadopago.com.ar/authorization?client_id=${clientId}&response_type=code&platform_id=mp&state=${state}&redirect_uri=${redirectUri}`;
    router.push(oauthUrl);
  }, [user, userProfile, router, toast]);

   const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      // In a real app, this would return a Firebase Storage URL after upload.
      // For now, we return a placeholder to avoid storing large strings.
      resolve(`https://storage.googleapis.com/your-bucket/${file.name}`);
    });
  };

  const onProductSubmit: SubmitHandler<ProductFormValues> = useCallback(async (data) => {
    if(!user) return;
    try {
        const imagePromises = (data.images as (string | File)[]).map(image => {
            if (typeof image === 'string') return Promise.resolve(image);
            if (image instanceof File) return uploadImage(image, `products/${user.uid}`);
            return Promise.resolve(null);
        });
        
        const finalImages = (await Promise.all(imagePromises)).filter((url): url is string => url !== null);

        if (finalImages.length === 0) {
            toast({ variant: 'destructive', title: "Error", description: "Debes subir al menos una imagen." });
            return;
        }
        
        const productData = {
            name: data.name,
            description: data.description,
            basePrice: data.basePrice,
            category: data.category,
            isActive: data.isActive,
            images: finalImages,
            stock: data.stock,
            dataAiHint: `${data.category} ${data.name}`.toLowerCase().substring(0, 20),
            variants: data.variants || [],
        };
        
        if (editingProduct) {
            await updateProduct(user.uid, editingProduct.id, productData);
             toast({ title: "¡Producto actualizado!", description: `${productData.name} se ha modificado correctamente.` });
        } else {
            await addProduct(user.uid, { ...productData, sellerId: user.uid });
             toast({ title: "¡Producto agregado!", description: `${productData.name} ya está a la venta.` });
        }
      
        resetProductForm({isActive: true, images: [], variants: []});
        setEditingProduct(null);
        setIsFormOpen(false);

    } catch (error) {
      console.error("Error al procesar el formulario de producto:", error);
       toast({ variant: 'destructive', title: "Error", description: "No se pudo guardar el producto." });
    }
  }, [user, editingProduct, addProduct, updateProduct, resetProductForm, toast]);

  const onSellerSubmit: SubmitHandler<SellerFormValues> = useCallback(async (data) => {
    if (!user) return;

    let avatarUrl = userProfile?.sellerProfile?.avatar || userProfile?.avatar || '';
    if (data.avatar && typeof data.avatar !== 'string' && data.avatar[0]) {
        const avatarFile = data.avatar[0] as File;
        avatarUrl = await readFileAsDataURL(avatarFile);
    }
    
    const sellerDataToSave = { 
        storeName: data.name,
        sellerType: data.sellerType,
        bio: data.bio || '',
        address: data.address || '',
        shippingPrice: data.shippingPrice || 0,
        avatar: avatarUrl,
    };

    try {
        await updateUserProfile({ sellerProfile: sellerDataToSave, phone: data.phone });
        if (userProfile?.sellerProfile) {
            toast({ title: "Perfil actualizado", description: "Tu información de vendedor se ha guardado." });
        } else {
            await addRoleToUser('seller');
            toast({ title: "¡Perfil Creado!", description: "Tu perfil de vendedor ha sido creado exitosamente." });
        }
    } catch (error) {
        console.error("Error saving seller profile:", error);
        toast({ variant: 'destructive', title: "Error al guardar", description: "No se pudo guardar el perfil." });
    }
  }, [user, userProfile, updateUserProfile, addRoleToUser, toast]);

  const handleScheduleSave = useCallback(async (data: Partial<Pick<UserProfile, 'sellerProfile'>>) => {
    if (userProfile?.sellerProfile) {
      await updateUserProfile(data);
      toast({ title: "Horarios actualizados", description: "Tu nuevo horario de atención ha sido guardado." });
    }
  }, [userProfile, updateUserProfile, toast]);

  const onShippingSubmit: SubmitHandler<{shippingPrice?: number}> = useCallback(async (data) => {
     if (userProfile?.sellerProfile) {
        await updateUserProfile({ sellerProfile: { shippingPrice: data.shippingPrice || 0 }});
        setSellerValue("shippingPrice", data.shippingPrice);
        setIsEditingShipping(false);
        toast({ title: "Configuración guardada", description: "El costo de envío ha sido actualizado." });
    }
  }, [userProfile, updateUserProfile, setSellerValue, toast]);
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const handleEditProduct = useCallback(async (product: Product) => {
    if(!user) return;
    const fullProduct = await getProductById(user.uid, product.id);
    if(!fullProduct) return;
    setEditingProduct(fullProduct);
    resetProductForm({...fullProduct, images: fullProduct.images || [], variants: fullProduct.variants || [] });
    setIsFormOpen(true);
  }, [user, getProductById, resetProductForm]);

  const handleDuplicateProduct = useCallback((product: Product) => {
    setEditingProduct(null); // Asegurarse que estamos en modo "crear"
    resetProductForm({
      ...product,
      name: `${product.name} (Copia)`,
      isActive: false, // El duplicado empieza inactivo
    });
    setIsFormOpen(true);
    toast({ title: "Producto Duplicado", description: "Revisa los datos y guarda el nuevo producto." });
  }, [resetProductForm, toast]);
  
  const handleNewProductClick = useCallback(() => {
    setEditingProduct(null);
    resetProductForm({
        isActive: true, 
        images: [], 
        name: '', 
        description: '', 
        basePrice: 0, 
        stock: 0, 
        variants: [],
    });
    setIsFormOpen(true);
  }, [resetProductForm]);

  const handleCloseDialog = useCallback(() => {
    setIsFormOpen(false);
    setTimeout(() => {
      setEditingProduct(null);
      resetProductForm({isActive: true, images: [], variants: []});
    }, 300);
  }, [resetProductForm]);
  
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "dd 'de' MMMM 'de' yyyy, HH:mm", { locale: es });
  };

  const handleCreateAlert = useCallback((order: Order) => {
    if (!userProfile?.id) return;
    createShippingAlert({
        orderId: order.id,
        sellerId: userProfile.id,
        deliveryAddress: order.deliveryAddress!,
        items: order.items,
        total: order.totalPrice
    });
    toast({
        title: "Alerta de envío creada",
        description: "Los repartidores disponibles han sido notificados."
    });
  }, [userProfile, createShippingAlert, toast]);

   const handleLoadTemplate = useCallback(async (productId: string) => {
    if (!productId || !user) {
      resetProductForm({isActive: true, images: [], name: '', description: '', basePrice: 0, stock: 0, variants: []});
      return;
    };
    const templateProduct = await getProductById(user.uid, productId);
    if (templateProduct) {
      resetProductForm({
        ...templateProduct,
        stock: 0,
        isActive: true,
      });
      toast({title: "Plantilla cargada", description: `Datos de "${templateProduct.name}" listos para usar.`})
    }
  }, [user, getProductById, resetProductForm, toast]);

  const handleAvailabilityToggle = useCallback(async (isAvailable: boolean) => {
      if (userProfile?.sellerProfile) {
          const newStatus = isAvailable ? 'open' : 'closed';
          await updateUserProfile({ sellerProfile: { manualStatus: newStatus }});
          toast({
              title: isAvailable ? "Tu tienda está abierta" : "Tu tienda está cerrada",
              description: isAvailable 
                  ? "Ahora estás visible para recibir pedidos según tus horarios."
                  : "Has cerrado tu tienda manualmente. No recibirás pedidos.",
          });
      }
  }, [userProfile, updateUserProfile, toast]);

  if (isAuthLoading || !ordersLoaded) {
    return <AuthLoader />;
  }
  
  const displaySeller = userProfile?.sellerProfile || {
      storeName: user?.displayName || "Nuevo Vendedor",
      avatar: user?.photoURL || '',
      reputation: { average: 0, count: 0 },
  };
  
  const isMpConnected = !!userProfile?.sellerProfile?.mp_access_token;
  const isManuallyOpen = userProfile?.sellerProfile?.manualStatus === 'open';

  return (
    <div className="container mx-auto px-4 md:px-6 py-4 md:py-8">
      <div className="relative h-16 flex items-center justify-center md:hidden">
        <h1 className="text-xl font-bold font-headline text-center w-full">
            Panel de Vendedor
        </h1>
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold font-headline mb-4 hidden md:block">Panel de Vendedor</h1>
      
      <Card className="mb-4 sm:mb-6 p-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full">
                <Avatar className="h-14 w-14 sm:h-16 sm:w-16 flex-shrink-0">
                    <AvatarImage src={userProfile?.sellerProfile?.avatar || user?.photoURL || undefined} alt="Perfil" />
                    <AvatarFallback><UserIcon /></AvatarFallback>
                </Avatar>
                <div className="flex-grow min-w-0">
                    <h2 className="text-base sm:text-lg font-bold truncate">
                      {displaySeller.storeName}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">
                      {user?.email}
                    </p>
                </div>
            </div>
            
            {userProfile?.sellerProfile && (
                <div className="flex items-center justify-between w-full sm:w-auto mt-4 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-none border-border gap-2">
                    <Label htmlFor="availability-switch" className="font-medium text-xs sm:text-sm">Disponibilidad</Label>
                    <Switch
                        id="availability-switch"
                        checked={isManuallyOpen}
                        onCheckedChange={handleAvailabilityToggle}
                        className="data-[state=checked]:bg-primary data-[state=unchecked]:bg-input"
                    />
                </div>
            )}
        </div>
      </Card>

      {!userProfile?.sellerProfile && (
        <div className="mb-4 sm:mb-6">
            <Card className="bg-yellow-400/20 border border-yellow-400/30">
                <CardHeader className="p-4">
                    <CardTitle className="flex items-center gap-2 text-yellow-100 text-sm sm:text-base">
                        <div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"></div>
                        Primeros Pasos: ¡Completá tu perfil!
                    </CardTitle>
                    <CardDescription className="text-yellow-100/90 text-xs">
                        Para empezar a vender, primero necesitamos que completes la información de tu perfil y guardes los cambios. Una vez guardado, podrás conectar tu cuenta de Mercado Pago.
                    </CardDescription>
                </CardHeader>
            </Card>
        </div>
      )}
      
      {userProfile?.sellerProfile && !isMpConnected && (
         <div className="mb-4 sm:mb-6">
           <MercadoPagoConnectCard seller={userProfile} onConnect={handleMercadoPagoConnect} />
         </div>
      )}

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="sm:max-w-4xl" onInteractOutside={(e) => { e.preventDefault(); handleCloseDialog(); }} onEscapeKeyDown={handleCloseDialog}>
               <form onSubmit={handleProductSubmit(onProductSubmit)} className="flex flex-col h-full overflow-hidden">
                  <DialogHeader>
                      <DialogTitle>{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</DialogTitle>
                      <DialogDescription>
                          {editingProduct ? 'Modifica los datos de tu producto.' : 'Completa los datos para agregar un nuevo producto a tu tienda.'}
                      </DialogDescription>
                  </DialogHeader>
                  <div className="flex-grow overflow-y-auto p-4 sm:p-6 space-y-4">
                      {!editingProduct && sellerProducts.length > 0 && (
                        <div className="space-y-2">
                            <Label htmlFor="template">Usar plantilla (opcional)</Label>
                            <Select onValueChange={handleLoadTemplate}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecciona un producto existente" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sellerProducts.map(prod => (
                                        <SelectItem key={prod.id} value={prod.id}>{prod.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                                  <Label htmlFor="name">Nombre del Producto</Label>
                                  <Input id="name" {...registerProduct("name")} />
                                  {productErrors.name && <p className="text-sm text-destructive">{productErrors.name.message}</p>}
                          </div>
                           <div className="space-y-2">
                              <Label htmlFor="category">Categoría</Label>
                              <Controller
                                  name="category"
                                  control={productControl}
                                  render={({ field }) => (
                                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                                          <SelectTrigger>
                                              <SelectValue placeholder="Selecciona una categoría" />
                                          </SelectTrigger>
                                          <SelectContent>
                                              {PREDEFINED_CATEGORIES.sort().map(cat => (
                                                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                              ))}
                                          </SelectContent>
                                      </Select>
                                  )}
                              />
                              {productErrors.category && <p className="text-sm text-destructive">{productErrors.category.message}</p>}
                          </div>
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="description">Descripción</Label>
                          <Textarea id="description" {...registerProduct("description")} />
                          {productErrors.description && <p className="text-sm text-destructive">{productErrors.description.message}</p>}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                              <Label htmlFor="basePrice">Precio</Label>
                              <Input id="basePrice" type="number" step="1" {...registerProduct("basePrice")} />
                              {productErrors.basePrice && <p className="text-sm text-destructive">{productErrors.basePrice.message}</p>}
                          </div>
                         
                          <div className="space-y-2">
                              <Label htmlFor="stock">Stock General</Label>
                              <Input id="stock" type="number" step="1" {...registerProduct("stock")} />
                              {productErrors.stock && <p className="text-sm text-destructive">{productErrors.stock.message}</p>}
                          </div>
                      </div>
                      
                      <div className="space-y-2">
                          <Label htmlFor="images">Imágenes</Label>
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="mr-2"/>
                            Agregar imágenes
                          </Button>
                          <Input
                              type="file"
                              multiple
                              className="hidden"
                              ref={fileInputRef}
                              onChange={(e) => {
                                const files = Array.from(e.target.files || []);
                                files.forEach(file => {
                                  if (file.size > MAX_FILE_SIZE) {
                                    toast({ variant: 'destructive', title: "Archivo muy grande", description: `La imagen ${file.name} supera los 5MB.`});
                                    return;
                                  }
                                  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
                                     toast({ variant: 'destructive', title: "Formato no válido", description: `La imagen ${file.name} no es un formato válido.`});
                                    return;
                                  }
                                  appendImage(file);
                                });
                              }}
                              accept="image/png, image/jpeg, image/webp"
                          />
                          {productErrors.images && <p className="text-sm text-destructive">{productErrors.images.message as string}</p>}
                      </div>
                      
                      {imageFields.length > 0 && (
                          <div className="space-y-2">
                              <Label>Vistas Previas</Label>
                              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                                {imageFields.map((field, index) => {
                                  const fileOrUrl = (field as any).value || field;
                                  let previewUrl;
                                  
                                  if (typeof fileOrUrl === 'string') {
                                      previewUrl = fileOrUrl;
                                  } else if (fileOrUrl instanceof File) {
                                      previewUrl = URL.createObjectURL(fileOrUrl);
                                  } else {
                                      return null;
                                  }

                                  return (
                                    <div key={field.id} className="relative aspect-square rounded-md overflow-hidden border">
                                      <Image src={previewUrl} alt={`Vista previa ${index + 1}`} fill className="object-cover" />
                                      <Button
                                        type="button"
                                        variant="destructive"
                                        size="icon"
                                        className="absolute top-1 right-1 h-6 w-6"
                                        onClick={() => removeImage(index)}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  )
                                })}
                              </div>
                          </div>
                      )}
                      
                      <Separator />

                      <div className="space-y-4">
                          <div>
                              <h3 className="text-lg font-medium">Variantes de Producto</h3>
                              <p className="text-sm text-muted-foreground">Define opciones como sabores, tamaños o extras. Cada opción puede tener su propio stock y precio adicional.</p>
                          </div>

                          {variantGroupFields.map((groupField, groupIndex) => (
                              <Card key={groupField.id} className="p-4 bg-muted/50">
                                  <div className="flex justify-between items-center mb-4">
                                      <h4 className="font-semibold">Grupo de Variantes</h4>
                                      <Button type="button" variant="ghost" size="icon" onClick={() => removeVariantGroup(groupIndex)}>
                                          <Trash2 className="h-4 w-4 text-destructive" />
                                      </Button>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                      <div className="space-y-2">
                                          <Label>Nombre del Grupo (ej: Sabores)</Label>
                                          <Input {...registerProduct(`variants.${groupIndex}.variantGroup`)} />
                                      </div>
                                      <div className="space-y-2">
                                          <Label>Tipo de Selección</Label>
                                           <Controller
                                              name={`variants.${groupIndex}.type`}
                                              control={productControl}
                                              render={({ field }) => (
                                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                      <SelectTrigger><SelectValue/></SelectTrigger>
                                                      <SelectContent>
                                                          <SelectItem value="single">Única</SelectItem>
                                                          <SelectItem value="multi">Múltiple</SelectItem>
                                                      </SelectContent>
                                                  </Select>
                                              )}
                                          />
                                      </div>
                                      <div className="space-y-2">
                                          <Label>N° de Opciones a Elegir</Label>
                                          <Input type="number" {...registerProduct(`variants.${groupIndex}.selectionCount`)} />
                                      </div>
                                  </div>

                                  <Separator className="my-4"/>
                                  
                                  <VariantOptions control={productControl} groupIndex={groupIndex} />

                                </Card>
                            ))}
                           <Button type="button" variant="outline" size="sm" onClick={() => appendVariantGroup({ variantGroup: '', type: 'multi', selectionCount: 1, options: [{id: crypto.randomUUID(), label: '', stock: 0, extraUnitPrice: 0}] })}>
                              <PlusCircle className="mr-2"/>
                              Agregar Grupo de Variantes
                          </Button>
                      </div>


                      <div className="space-y-2 flex items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                              <Label htmlFor="isActive">Producto Activo</Label>
                              <p className="text-xs text-muted-foreground">
                                  Si está activo, aparecerá en tu tienda. Desactívalo para ocultarlo.
                              </p>
                          </div>
                           <Controller
                              name="isActive"
                              control={productControl}
                              render={({ field }) => (
                                  <Switch
                                      id="isActive"
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                  />
                              )}
                          />
                      </div>
                  </div>
                  <DialogFooter className="border-t flex-shrink-0 bg-background">
                      <Button type="button" variant="ghost" onClick={handleCloseDialog}>Cerrar</Button>
                      <Button type="submit">{editingProduct ? 'Guardar Cambios' : 'Agregar Producto'}</Button>
                  </DialogFooter>
               </form>
          </DialogContent>
      </Dialog>


      <Tabs defaultValue="profile" className="w-full">
      <div className="border-b border-border bg-background sticky top-0 z-10 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="overflow-x-auto whitespace-nowrap scrollbar-hide">
                <TabsList className="h-auto p-0 bg-transparent flex justify-start sm:justify-center w-full min-w-max">
                  <TabsTrigger value="profile" className="flex-shrink-0 text-xs sm:text-sm px-2 py-2 xs:px-3 xs:py-2.5 sm:px-4 sm:py-3 bg-transparent shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors rounded-none">
                    Perfil
                  </TabsTrigger>
                  <TabsTrigger value="schedule" className="flex-shrink-0 text-xs sm:text-sm px-2 py-2 xs:px-3 xs:py-2.5 sm:px-4 sm:py-3 bg-transparent shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors rounded-none">
                    Horarios
                  </TabsTrigger>
                  <TabsTrigger value="products" className="flex-shrink-0 text-xs sm:text-sm px-2 py-2 xs:px-3 xs:py-2.5 sm:px-4 sm:py-3 bg-transparent shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors rounded-none">
                    Productos
                  </TabsTrigger>
                  <TabsTrigger value="sales" className="flex-shrink-0 text-xs sm:text-sm px-2 py-2 xs:px-3 xs:py-2.5 sm:px-4 sm:py-3 relative bg-transparent shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors rounded-none">
                    Ventas
                    {pendingOrdersCount > 0 && (
                      <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 rounded-full flex items-center justify-center p-0 text-[10px]">
                        {pendingOrdersCount}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="shipping" className="flex-shrink-0 text-xs sm:text-sm px-2 py-2 xs:px-3 xs:py-2.5 sm:px-4 sm:py-3 bg-transparent shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary hover:bg-muted/50 transition-colors rounded-none">
                    Envíos
                  </TabsTrigger>
                </TabsList>
            </div>
        </div>
          
          <div className="pt-4 space-y-4">
            <TabsContent value="profile" className="mt-0">
                <form onSubmit={handleSellerSubmit(onSellerSubmit)}>
                <Card>
                    <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="text-base sm:text-xl">Perfil de Vendedor</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">Esta información será pública para tus clientes.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 p-4 sm:p-6 pt-0">
                        <div className="space-y-2">
                                <Label className="text-sm sm:text-base">Foto de Perfil de la Tienda</Label>
                                <div className="flex items-center gap-4">
                                     {avatarPreview && (
                                        <Avatar className="h-16 w-16 sm:h-24 sm:w-24">
                                            <AvatarImage src={avatarPreview} className="object-cover" />
                                            <AvatarFallback><UserIcon/></AvatarFallback>
                                        </Avatar>
                                    )}
                                    <Controller
                                        name="avatar"
                                        control={sellerControl}
                                        render={({ field }) => (
                                            <>
                                                <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="text-xs sm:text-sm"
                                                onClick={() => avatarInputRef.current?.click()}
                                                >
                                                    <Upload className="w-3.5 h-3.5 mr-1.5" />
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
                                                           setAvatarPreview(userProfile?.sellerProfile?.avatar || null);
                                                        }
                                                    }}
                                                    accept="image/png, image/jpeg, image/webp"
                                                />
                                            </>
                                        )}
                                    />
                                </div>
                                {sellerErrors.avatar && <p className="text-sm text-destructive">{sellerErrors.avatar.message as string}</p>}
                        </div>
                        {/* ===== NUEVA SECCIÓN: BANNER DE PORTADA ===== */}
                        <div className="space-y-3">
                            <h3 className="text-base font-semibold text-foreground">
                                Banner de Portada
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Esta imagen se mostrará en la parte superior de tu perfil público.
                                Recomendamos una imagen horizontal (mínimo 1200x400px).
                            </p>
                            
                            <div className="relative w-full h-48 bg-muted rounded-xl overflow-hidden border">
                                {isUploading ? (
                                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                                        <Loader2 className="w-8 h-8 animate-spin mb-2" />
                                        <span className="text-xs">Subiendo...</span>
                                    </div>
                                ) : userProfile?.sellerProfile?.bannerUrl ? (
                                <Image
                                    src={userProfile.sellerProfile.bannerUrl}
                                    alt="Banner de portada"
                                    fill
                                    className="object-cover"
                                />
                                ) : (
                                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                                    <ImageIcon className="w-10 h-10 mb-2" />
                                    <span className="text-xs">Sin banner</span>
                                </div>
                                )}
                            </div>
                            
                            <div className="flex gap-2">
                                <label className="cursor-pointer">
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    className="hidden"
                                    onChange={handleBannerChange}
                                    disabled={isUploading}
                                />
                                <Button size="sm" variant="outline" className="w-full sm:w-auto" asChild disabled={isUploading}>
                                    <span className="text-xs sm:text-sm">
                                    <Upload className="w-4 h-4 mr-2" />
                                    {userProfile?.sellerProfile?.bannerUrl ? 'Cambiar banner' : 'Subir banner'}
                                    </span>
                                </Button>
                                </label>
                                
                                {userProfile?.sellerProfile?.bannerUrl && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive hover:text-destructive"
                                    onClick={handleRemoveBanner}
                                    disabled={isUploading}
                                >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Eliminar
                                </Button>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-sm sm:text-base" htmlFor="sellerName">Nombre de tu tienda o local</Label>
                                <Input id="sellerName" {...registerSeller("name")} className="text-sm"/>
                                {sellerErrors.name && <p className="text-sm text-destructive">{sellerErrors.name.message}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm sm:text-base" htmlFor="sellerType">Tipo de perfil</Label>
                                <Controller
                                    name="sellerType"
                                    control={sellerControl}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <SelectTrigger className="text-sm">
                                                <SelectValue placeholder="Define tu perfil" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {SELLER_TYPES.map(type => (
                                                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                                {sellerErrors.sellerType && <p className="text-sm text-destructive">{sellerErrors.sellerType.message}</p>}
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm sm:text-base" htmlFor="sellerBio">Describe lo que vendes (ej: Comida casera)</Label>
                            <Textarea id="sellerBio" {...registerSeller("bio")} className="text-sm"/>
                            {sellerErrors.bio && <p className="text-sm text-destructive">{sellerErrors.bio.message}</p>}
                        </div>

                        <Separator />
                        <h3 className="text-md font-medium">Información de Contacto y Horarios</h3>
                        <p className="text-xs text-muted-foreground -mt-2">Estos datos solo se comparten con el cliente después de una compra.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-sm sm:text-base" htmlFor="sellerPhone">Teléfono de contacto (privado)</Label>
                                <Input id="sellerPhone" {...registerSeller("phone")} className="text-sm"/>
                                {sellerErrors.phone && <p className="text-sm text-destructive">{sellerErrors.phone.message}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm sm:text-base" htmlFor="sellerAddress">Dirección de retiro (privada)</Label>
                                <Input id="sellerAddress" {...registerSeller("address")} className="text-sm"/>
                                {sellerErrors.address && <p className="text-sm text-destructive">{sellerErrors.address.message}</p>}
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="border-t px-4 sm:px-6 py-3">
                        <Button type="submit" className="w-full sm:w-auto text-sm py-2 sm:py-2.5">Guardar Cambios de Perfil</Button>
                    </CardFooter>
                </Card>

                {userProfile?.sellerProfile && (
                    <div className="mt-4">
                        <MercadoPagoConnectCard seller={userProfile} onConnect={handleMercadoPagoConnect} />
                    </div>
                )}

                <Card className="mt-4">
                    <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="text-base sm:text-xl">Mi Reputación</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0">
                        <div className="flex items-center gap-2 text-muted-foreground mt-2">
                            <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                            <span className="font-bold text-lg">{displaySeller.reputation?.average.toFixed(1) ?? 'N/A'}</span>
                            <span className="text-sm">({displaySeller.reputation?.count ?? 0} calificaciones)</span>
                        </div>
                        <h4 className="font-semibold mt-4 mb-2 text-sm sm:text-base">Comentarios Recibidos:</h4>
                        {sellerRatings.length > 0 ? (
                            <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                                {sellerRatings.map(rating => (
                                    <Card key={rating.id} className="p-3 bg-muted/50">
                                        <div className="flex items-center gap-2 mb-1">
                                            {[...Array(5)].map((_, i) => (
                                                <Star key={i} className={cn("h-4 w-4", i < rating.score ? "text-yellow-500 fill-yellow-500" : "text-gray-300")} />
                                            ))}
                                        </div>
                                        <blockquote className="italic text-xs sm:text-sm text-foreground">"{rating.comment}"</blockquote>
                                    </Card>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">Aún no has recibido comentarios.</p>
                        )}
                    </CardContent>
                </Card>
                </form>
            </TabsContent>
            <TabsContent value="schedule" className="mt-0">
                {userProfile?.sellerProfile ? (
                    <WorkingHoursManager seller={userProfile.sellerProfile} onSave={handleScheduleSave} />
                ) : (
                    <Alert>
                        <Clock className="h-4 w-4" />
                        <AlertTitle>Completa tu perfil</AlertTitle>
                        <AlertDescription>
                            Guarda tu perfil de vendedor primero para poder configurar tus horarios.
                        </AlertDescription>
                    </Alert>
                )}
            </TabsContent>
            <TabsContent value="sales" className="mt-0">
                <Card>
                    <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="text-base sm:text-xl">Historial de Ventas</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">Gestiona todos los pedidos que has recibido.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0">
                        {sellerOrders.length > 0 ? (
                            <div className="space-y-4">
                                {sellerOrders.map(order => {
                                    if (!order.status || !statusConfig[order.status]) return null;
                                    const { icon: StatusIcon, label: statusLabel, color: statusColor } = statusConfig[order.status];
                                    const isPaid = order.paymentStatus === 'approved';
                                    return (
                                        <Card key={order.id} className="p-3 sm:p-4">
                                            <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                                                <div>
                                                    <p className="font-semibold text-sm sm:text-base">{formatPrice(order.totalPrice)}</p>
                                                    <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                                                </div>
                                                <div className="flex flex-col gap-2 items-start sm:items-end w-full sm:w-auto">
                                                    <div className={cn("flex items-center gap-2 text-xs font-medium py-1 px-2 rounded-full text-white", statusColor)}>
                                                        <StatusIcon className="h-3 w-3" />
                                                        <span>{statusLabel}</span>
                                                    </div>
                                                    <div className={`flex items-center gap-2 text-xs font-medium p-1.5 rounded-md bg-secondary text-secondary-foreground`}>
                                                        {order.shippingOption === 'delivery' ? <Truck className="w-3 h-3" /> : <Store className="w-3 h-3" />}
                                                        <span>{order.shippingOption === 'delivery' ? 'Envío a domicilio' : 'Retira en local'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <Separator className="my-3" />
                                            
                                            <div className="mb-3">
                                                <h4 className="font-semibold flex items-center gap-2 mb-2 text-sm"><Package className="w-4 h-4"/>Productos</h4>
                                                <ul className="space-y-1 text-xs list-disc pl-5 text-muted-foreground">
                                                    {order.items.map((item: OrderItem) => {
                                                         return (
                                                            <li key={item.id}>
                                                                {item.quantity}x {item.name} ({formatPrice(item.price)} c/u)
                                                                {item.variants && item.variants.length > 0 && (
                                                                    <ul className="list-[circle] pl-5 text-xs">
                                                                        {item.variants.flatMap(v => v.selectedOptions).map(opt => <li key={opt.id}>{opt.quantity}x {opt.label}</li>)}
                                                                    </ul>
                                                                )}
                                                            </li>
                                                        )
                                                    })}
                                                </ul>
                                            </div>

                                            <Separator className="my-3" />
                                            
                                            <div>
                                                <h4 className="font-semibold flex items-center gap-2 mb-2 text-sm"><Contact className="w-4 h-4"/>Info Cliente</h4>
                                                <p className="text-xs"><strong>Nombre:</strong> {order.buyer.name}</p>
                                                <p className="text-xs"><strong>Email:</strong> {order.buyer.email}</p>
                                                 {order.buyer.phone && (
                                                    <p className="text-xs flex items-center gap-1">
                                                        <Phone className="h-3 w-3" />
                                                        <strong>Teléfono:</strong> {order.buyer.phone}
                                                    </p>
                                                )}
                                                {order.shippingOption === 'delivery' && (
                                                    <p className="text-xs"><strong>Dirección:</strong> {order.deliveryAddress}</p>
                                                )}
                                            </div>
                                            
                                            {order.status !== 'entregado' && order.status !== 'cancelado' && (
                                            <>
                                            <Separator className="my-3"/>
                                            <div className="flex flex-col sm:flex-row justify-end gap-2">
                                                {order.status === 'pendiente' && isPaid && (
                                                    <Button onClick={() => updateOrderStatus(order.id, 'aceptado')} size="sm" className="w-full sm:w-auto">
                                                        <CookingPot/>Aceptar Pedido
                                                    </Button>
                                                )}
                                                 <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                         <Button variant="destructive" size="sm" className="w-full sm:w-auto" disabled={!isPaid && order.status === 'pendiente'}><XCircle/>Cancelar</Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                        <AlertDialogTitle>¿Cancelar este pedido?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            Esta acción no se puede deshacer. El cliente será notificado.
                                                        </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>No, mantener</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => updateOrderStatus(order.id, 'cancelado')}>
                                                                Sí, cancelar
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                            </>
                                            )}
                                             {order.status === 'entregado' && !order.isBuyerRated && (
                                                <GeneralRating order={order} roleToRate="buyer" onRated={() => setBuyerAsRated(order.id)} />
                                            )}
                                        </Card>
                                    )
                                })}
                            </div>
                        ) : (
                            <Alert className="max-w-md mx-auto">
                                <ShoppingBag className="h-4 w-4" />
                                <AlertTitle>¡Aún no tienes ventas!</AlertTitle>
                                <AlertDescription>
                                    Cuando un cliente realice una compra, aparecerá aquí.
                                </AlertDescription>
                            </Alert>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="shipping" className="mt-0">
                <Card>
                    <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="text-base sm:text-xl">Gestión de Envíos</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">Crea alertas para los pedidos listos para enviar y gestiona los envíos en curso.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
                        <div>
                            <h3 className="font-semibold mb-2 text-sm sm:text-base">Pedidos Listos para Enviar</h3>
                            {ordersReadyForShipping.length > 0 ? (
                                <div className="space-y-4">
                                {ordersReadyForShipping.map(order => (
                                    <Card key={order.id} className="p-3 sm:p-4 flex flex-col sm:flex-row justify-between items-start gap-3">
                                        <div>
                                            <p className="font-semibold text-sm">Pedido para: {order.buyer.name}</p>
                                            <p className="text-xs text-muted-foreground">Dirección: {order.deliveryAddress}</p>
                                            <p className="text-xs text-muted-foreground">Total: {formatPrice(order.totalPrice)}</p>
                                        </div>
                                        <Button size="sm" onClick={() => handleCreateAlert(order)}>
                                            <Send className="mr-2"/>
                                            Crear Alerta
                                        </Button>
                                    </Card>
                                ))}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">No tienes pedidos de delivery listos para enviar.</p>
                            )}
                        </div>
                        <Separator />
                        <div>
                            <h3 className="font-semibold mb-2 text-sm sm:text-base">Alertas de Envío Activas</h3>
                            {sellerActiveAlerts.length > 0 ? (
                                <div className="space-y-4">
                                    {sellerActiveAlerts.map(alert => (
                                      <ActiveShippingAlertCard key={alert.id} alert={alert} />
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">No tienes alertas de envío activas.</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="products" className="mt-0">
                <div className="space-y-3 mb-4">
                    <Card className="border-border">
                        {isEditingShipping ? (
                            <form onSubmit={handleSellerSubmit(onShippingSubmit)}>
                                <CardContent className="p-3">
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                                        <div className="flex-grow w-full">
                                            <Label htmlFor="shippingPrice" className="sr-only">Tarifa de envío</Label>
                                            <Input id="shippingPrice" type="number" step="1" {...registerSeller("shippingPrice")} placeholder="Costo de envío" className="h-9 text-xs sm:text-sm" />
                                        </div>
                                        <Button type="submit" size="sm" className="w-full sm:w-auto h-9 text-xs sm:text-sm">Guardar</Button>
                                    </div>
                                    {sellerErrors.shippingPrice && <p className="text-sm text-destructive mt-1">{sellerErrors.shippingPrice.message}</p>}
                                </CardContent>
                            </form>
                        ) : (
                            <div className="flex items-center justify-between p-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                                        <Truck className="w-5 h-5 text-primary" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Costo de Envío</p>
                                        <p className="text-foreground font-bold text-sm sm:text-base">{formatPrice(userProfile?.sellerProfile?.shippingPrice || 0)}</p>
                                    </div>
                                </div>
                                <Button variant="ghost" size="sm" onClick={() => setIsEditingShipping(true)} disabled={!userProfile?.sellerProfile} className="text-primary hover:text-primary gap-1.5 text-xs h-9">
                                    <Pencil className="w-3.5 h-3.5" />
                                    Editar
                                </Button>
                            </div>
                        )}
                    </Card>
                    <Button onClick={handleNewProductClick} className="w-full font-bold py-3 text-sm active:scale-95 shadow-lg shadow-primary/20" disabled={!userProfile?.sellerProfile}>
                        <Plus className="w-5 h-5" />
                        Agregar Producto
                    </Button>
                </div>

                {productsLoading ? (
                     <div className="flex items-center justify-center p-10 mt-6">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : sellerProducts.length > 0 ? (
                    <div className="space-y-3 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-4 md:grid-cols-3 md:gap-3 lg:gap-4">
                        {sellerProducts.map((product) => (
                           <div key={product.id} className="bg-card rounded-xl border border-border transition-all group overflow-hidden sm:flex sm:flex-col">
                               {/* Vista MOBILE - Layout Horizontal */}
                               <div className="flex xs:gap-3 p-3 items-center sm:hidden">
                                    <div className="relative w-20 h-20 flex-shrink-0">
                                        <div className="w-full h-full rounded-lg overflow-hidden bg-muted ring-1 ring-border/50">
                                            <Image 
                                                src={product.images[0]} 
                                                alt={product.name}
                                                width={80}
                                                height={80}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                         <Badge className={cn(
                                            "absolute top-1 left-1 px-2 py-0.5 text-[11px] leading-none font-bold backdrop-blur-sm shadow-md flex items-center gap-1",
                                            product.isActive ? 'bg-primary/90 text-white' : 'bg-gray-800/90 text-gray-300'
                                        )}>
                                            <Check className="w-3 h-3"/>
                                            Activo
                                        </Badge>
                                    </div>
                                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-1 xs:gap-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-sm xs:text-base font-semibold leading-tight line-clamp-2">
                                                    {product.name}
                                                </h3>
                                                <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                                                    <div className={cn("w-2 h-2 rounded-full", product.stock > 0 ? 'bg-green-500' : 'bg-red-500')} />
                                                    <span>
                                                        {product.stock > 0 ? `${product.stock} disp.` : 'Agotado'}
                                                    </span>
                                                </div>
                                            </div>
                                             <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="flex-shrink-0 p-1.5 h-auto w-auto hover:bg-muted rounded-lg transition-colors -mr-2">
                                                        <MoreVertical className="w-5 h-5 text-muted-foreground" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                     <DropdownMenuItem onClick={() => handleEditProduct(product)}><Pencil className="mr-2 text-primary" />Editar producto</DropdownMenuItem>
                                                    <DropdownMenuItem asChild><Link href={`/vendedor/${user?.uid}/producto/${product.id}`}><Eye className="mr-2 text-blue-400"/>Ver en tienda</Link></DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleDuplicateProduct(product)}><Copy className="mr-2 text-green-400"/>Duplicar</DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-400 focus:text-red-400 focus:bg-red-500/10">
                                                                <Trash2 className="mr-2" />Eliminar
                                                            </DropdownMenuItem>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    Esta acción eliminará permanentemente tu producto.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => removeProduct(userProfile!.id, product.id)}>
                                                                    Sí, eliminar
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                       <div className="flex items-center justify-between gap-2">
                                            <div className="text-primary font-bold text-lg xs:text-xl">
                                                {formatPrice(product.basePrice)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                               {/* Vista TABLET/DESKTOP - Layout Vertical */}
                               <div className="hidden sm:block">
                                    <div className="relative w-full aspect-video rounded-t-xl overflow-hidden">
                                     <Image 
                                         src={product.images[0]} 
                                         alt={product.name}
                                         fill
                                         className="object-cover group-hover:scale-105 transition-transform duration-300"
                                     />
                                     <Badge className={cn(
                                         "absolute top-2 left-2 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm shadow-lg",
                                         product.isActive ? 'bg-primary/90 text-white' : 'bg-gray-800/90 text-gray-300'
                                     )}>
                                         <Check className="w-3 h-3 mr-1" />
                                         {product.isActive ? 'Activo' : 'Inactivo'}
                                     </Badge>
                                   </div>
                                   <div className="p-3">
                                     <div className="flex items-start justify-between gap-2 mb-2">
                                       <h3 className="text-foreground font-bold text-base leading-tight line-clamp-2 min-h-[2.5rem]">
                                           {product.name}
                                       </h3>
                                       <DropdownMenu>
                                           <DropdownMenuTrigger asChild>
                                               <Button variant="ghost" size="icon" className="flex-shrink-0 p-1.5 h-auto w-auto hover:bg-muted rounded-lg transition-colors -mr-2">
                                                   <MoreVertical className="w-5 h-5 text-muted-foreground" />
                                               </Button>
                                           </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                               <DropdownMenuItem onClick={() => handleEditProduct(product)}><Pencil className="mr-2 text-primary" />Editar producto</DropdownMenuItem>
                                               <DropdownMenuItem asChild><Link href={`/vendedor/${user?.uid}/producto/${product.id}`}><Eye className="mr-2 text-blue-400"/>Ver en tienda</Link></DropdownMenuItem>
                                               <DropdownMenuItem onClick={() => handleDuplicateProduct(product)}><Copy className="mr-2 text-green-400"/>Duplicar</DropdownMenuItem>
                                               <DropdownMenuSeparator />
                                               <AlertDialog>
                                                   <AlertDialogTrigger asChild>
                                                       <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-400 focus:text-red-400 focus:bg-red-500/10">
                                                           <Trash2 className="mr-2" />Eliminar
                                                       </DropdownMenuItem>
                                                   </AlertDialogTrigger>
                                                   <AlertDialogContent>
                                                       <AlertDialogHeader>
                                                           <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                                           <AlertDialogDescription>
                                                               Esta acción eliminará permanentemente tu producto.
                                                           </AlertDialogDescription>
                                                       </AlertDialogHeader>
                                                       <AlertDialogFooter>
                                                           <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                           <AlertDialogAction onClick={() => removeProduct(userProfile!.id, product.id)}>
                                                               Sí, eliminar
                                                           </AlertDialogAction>
                                                       </AlertDialogFooter>
                                                   </AlertDialogContent>
                                               </AlertDialog>
                                           </DropdownMenuContent>
                                       </DropdownMenu>
                                     </div>
                                     <div className="flex items-center justify-between">
                                         <span className="text-primary font-bold text-xl">
                                             {formatPrice(product.basePrice)}
                                         </span>
                                         <div className="flex items-center gap-2">
                                               <div className={cn("w-2 h-2 rounded-full", product.stock > 0 ? 'bg-green-500' : 'bg-red-500')} />
                                               <span className="text-xs text-muted-foreground">
                                                   {product.stock > 0 ? `${product.stock} disp.` : 'Sin stock'}
                                               </span>
                                           </div>
                                     </div>
                                   </div>
                               </div>
                           </div>
                        ))}
                    </div>
                ) : (
                    userProfile?.sellerProfile && (
                        <Alert className="max-w-md mx-auto mt-6">
                            <UtensilsCrossed className="h-4 w-4" />
                            <AlertTitle>¡Aún no tienes productos!</AlertTitle>
                            <AlertDescription>
                                Usa el botón "Agregar Producto" para empezar a vender.
                            </AlertDescription>
                        </Alert>
                    )
                )}
            </TabsContent>
          </div>
      </Tabs>
    </div>
  );
}

function VariantOptions({ groupIndex, control }: { groupIndex: number, control: any }) {
    const { fields, append, remove } = useFieldArray({
        control,
        name: `variants.${groupIndex}.options`
    });

    return (
        <div className="space-y-3">
             <Label>Opciones</Label>
            {fields.map((optionField, optionIndex) => (
                <div key={optionField.id} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-5 space-y-1">
                        <Input
                            placeholder="Nombre Opción"
                            {...control.register(`variants.${groupIndex}.options.${optionIndex}.label`)}
                        />
                    </div>
                    <div className="col-span-3 space-y-1">
                        <Input
                            type="number"
                            placeholder="Stock"
                            {...control.register(`variants.${groupIndex}.options.${optionIndex}.stock`)}
                        />
                    </div>
                    <div className="col-span-3 space-y-1 relative">
                         <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                        <Input
                            type="number"
                            placeholder="Precio Extra"
                            className="pl-6"
                            {...control.register(`variants.${groupIndex}.options.${optionIndex}.extraUnitPrice`)}
                        />
                    </div>
                     <div className="col-span-1 flex justify-end">
                        <Button type="button" variant="ghost" size="icon" onClick={() => remove(optionIndex)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                    </div>
                </div>
            ))}
             <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => append({ id: crypto.randomUUID(), label: '', stock: 0, extraUnitPrice: 0 })}
            >
                <PlusCircle className="mr-2"/>
                Agregar Opción
            </Button>
        </div>
    );
}
    
    

    

    
