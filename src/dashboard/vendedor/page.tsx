"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useForm, type SubmitHandler, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
// IMPORTANTE: Asegurarse de que useUser tenga la función 'refreshProfile'
import { useUser } from "@/hooks/use-user"; 
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";

// Componentes UI
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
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
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Iconos
import { 
  PlusCircle, UtensilsCrossed, Upload, User as UserIcon, Trash2, Edit, 
  ShoppingBag, Contact, Truck, Store, Package, Clock, CheckCircle, XCircle, 
  CookingPot, Phone, CheckCircle2, Send, Bell, UserCheck, Star, Loader2, 
  ImageIcon, Pencil, MoreVertical, Eye, Plus, AlertCircle, Check, Home, 
  ArrowLeft, Bike 
} from "lucide-react";

// Hooks y Librerías
import { useToast } from "@/hooks/use-toast";
import { useProducts } from "@/hooks/use-products";
import { useOrders } from "@/hooks/use-orders";
import { useRatings } from "@/hooks/use-ratings";
import { useShippingAlerts } from "@/hooks/use-shipping-alerts";
import { uploadImage } from "@/lib/storage";
import { compressImage } from "@/lib/image-compression";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { PREDEFINED_CATEGORIES } from "@/lib/constants";

// Tipos y Componentes
import type { Product, Order, OrderStatus, SellerType, ShippingAlert, Rating, OrderItem, UserProfile, SellerFormValues as SellerFormValuesType } from "@/types";
import { NotificationsModal } from '@/components/notifications-modal';
import { WorkingHoursManager } from "@/components/working-hours-manager";

// --- CONSTANTES Y ESQUEMAS ---

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/heic"];

const imageSchema = z.union([
  z.string().url("URL inválida"),
  z.any().refine((file) => file instanceof File, "Debe ser un archivo.")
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
  street: z.string().min(5, "La calle debe tener al menos 5 caracteres.").optional().or(z.literal('')),
  streetNumber: z.string().min(1, "La altura es requerida.").optional().or(z.literal('')),
  shippingPrice: z.coerce.number().min(0, "El costo de envío no puede ser negativo.").optional(),
  avatar: z.any().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;
type SellerFormValues = z.infer<typeof sellerSchema>;

const statusConfig: Record<OrderStatus, { label: string; icon: React.ElementType; color: string }> = {
  pendiente: { label: 'Pendiente', icon: Clock, color: 'bg-yellow-500' },
  aceptado: { label: 'Aceptado', icon: CookingPot, color: 'bg-blue-500' },
  entregado: { label: 'Entregado', icon: CheckCircle, color: 'bg-green-500' },
  cancelado: { label: 'Cancelado', icon: XCircle, color: 'bg-red-500' },
  preparando: { label: 'Preparando', icon: UtensilsCrossed, color: 'bg-orange-500' },
  listo: { label: 'Listo', icon: CheckCircle2, color: 'bg-indigo-500' },
  en_camino: { label: 'En Camino', icon: Bike, color: 'bg-cyan-500' },
  rechazado: { label: 'Rechazado', icon: XCircle, color: 'bg-red-700' },
  reembolsado: { label: 'Reembolsado', icon: XCircle, color: 'bg-gray-500' },
};

const SELLER_TYPES: {value: SellerType, label: string}[] = [
  { value: 'cocinero', label: 'Cocinero Particular' },
  { value: 'cocinera', label: 'Cocinera Particular' },
  { value: 'restaurante', label: 'Restaurante' },
  { value: 'bar', label: 'Bar' },
  { value: 'local', label: 'Local de Comida' }
];

// --- SUB-COMPONENTES ---

function GeneralRating({ order, roleToRate, onRated }: { order: Order, roleToRate: 'seller' | 'buyer', onRated: () => void }) {
  const { addRating } = useRatings();
  const { user } = useUser();
  const [hoverRating, setHoverRating] = useState(0);
  const [currentRating, setCurrentRating] = useState(0);
  const [comment, setComment] = useState('');
  const [ratedUser, setRatedUser] = useState<UserProfile | null>(null);
  const supabase = createClient();

  useEffect(() => {
    const fetchRatedUser = async () => {
      const targetUserId = roleToRate === 'seller' ? order.sellerId : order.buyerId;
      
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', targetUserId)
        .single();
        
      if (!error && data) {
         setRatedUser({
             id: data.id,
             name: data.display_name || 'Usuario',
             email: data.email,
             avatar: data.avatar_url,
             roles: data.roles,
         } as any);
      }
    };
    if (order) fetchRatedUser();
  }, [order, roleToRate, supabase]);

  const ratedRoleLabel = roleToRate === 'seller' ? 'vendedor' : 'comprador';

  const handleRating = async () => {
    if (!ratedUser || !user || currentRating === 0) return;

    await addRating({
      orderId: order.id,
      ratedByUserId: user.id,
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
        <CardTitle className="text-base">¡Valora al {ratedRoleLabel}!</CardTitle>
        <CardDescription className="text-sm">Califica tu experiencia con {ratedUser?.name || `el ${ratedRoleLabel}`}.</CardDescription>
      </CardHeader>
      <CardContent className="p-0 flex flex-col gap-4">
        <div className="flex items-center gap-1 my-2 self-center">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={cn(
                "h-8 w-8 cursor-pointer transition-colors",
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
  if (seller?.seller_profile?.mp_access_token) return null;
  return (
    <div className="mx-4 mb-4 p-4 rounded-2xl bg-orange-100 dark:bg-neutral-800 flex flex-col items-center space-y-3 text-center border border-orange-200 dark:border-orange-900/50">
      <div className="flex items-center gap-2">
        <AlertCircle className="w-6 h-6 text-orange-500 dark:text-orange-400 flex-shrink-0" />
        <h4 className="font-bold text-gray-800 dark:text-white">Mercado Pago</h4>
      </div>
      <div>
        <p className="text-sm text-gray-600 dark:text-neutral-400">Conectá tu cuenta para recibir pagos de forma automática y segura.</p>
      </div>
      <Button
        size="sm"
        onClick={onConnect}
        className="mt-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 px-4 rounded-full text-sm shadow w-auto"
        disabled={!seller?.seller_profile}
      >
        {seller?.seller_profile ? 'Conectar' : 'Guarda tu perfil para conectar'}
      </Button>
    </div>
  );
}

function ActiveShippingAlertCard({ alert }: { alert: ShippingAlert }) {
  const [deliveryPerson, setDeliveryPerson] = useState<UserProfile | null>(null);
  const supabase = createClient();

  useEffect(() => {
    const fetchPerson = async () => {
      if (!alert.deliveryPersonId) return;
      const { data } = await supabase.from('users').select('display_name, phone_number').eq('id', alert.deliveryPersonId).single();
      if (data) {
        setDeliveryPerson({ name: data.display_name, phone: data.phone_number } as any);
      }
    };
    fetchPerson();
  }, [alert.deliveryPersonId, supabase]);

  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  return (
    <Card className="p-3 sm:p-4">
      <p className="font-semibold text-sm sm:text-base">Destino: {alert.deliveryAddress}</p>
      <p className="text-xs sm:text-sm text-muted-foreground">Total: {formatPrice(alert.total)}</p>
      <Separator className="my-2" />
      {alert.status === 'pendiente' && (
        <Badge variant="secondary" className="flex items-center gap-2 w-fit"><Bell className="w-3 h-3"/>Buscando repartidor...</Badge>
      )}
      {alert.status === 'aceptada' && deliveryPerson && (
        <div className="flex items-center gap-2 text-sm mt-2 p-2 bg-green-500/10 rounded-md">
          <UserCheck className="w-5 h-5 text-green-600"/>
          <div>
            <p className="font-semibold text-green-700 dark:text-green-400">Repartidor asignado: {deliveryPerson.name}</p>
            <p className="text-xs sm:text-sm text-muted-foreground">Teléfono: {deliveryPerson.phone}</p>
          </div>
        </div>
      )}
    </Card>
  )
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
        <PlusCircle className="mr-2 h-4 w-4"/>
        Agregar Opción
      </Button>
    </div>
  );
}

// --- COMPONENTE PRINCIPAL ---

export default function SellerDashboardPage() {
  const { user, userProfile, updateUserProfile, addRoleToUser, isLoading: isAuthLoading, refreshProfile } = useUser();
  const router = useRouter();
  const [retryCount, setRetryCount] = useState(0);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  
  // ✅ PASO 1: Redirigir usuarios NO autenticados
  useEffect(() => {
    if (!isAuthLoading && !user) {
      console.log('[Dashboard] ❌ Usuario no autenticado, redirigiendo a login...');
      router.replace("/login");
    }
  }, [isAuthLoading, user, router]);

  // ✅ PASO 2: Auto-reintento para cargar el perfil (máximo 5 intentos)
  useEffect(() => {
    if (user && !userProfile && retryCount < 5) {
      const timer = setTimeout(() => {
        console.log(`[Dashboard] 🔄 Reintento ${retryCount + 1}/5 para cargar perfil...`);
        refreshProfile();
        setRetryCount((prev) => prev + 1);
      }, 1000); // Esperar 1 segundo entre reintentos
      
      return () => clearTimeout(timer);
    }
    
    // Marcar como carga inicial completada después del primer intento
    if (user && retryCount > 0) {
      setIsInitialLoad(false);
    }
  }, [user, userProfile, retryCount, refreshProfile]);

  // =====================================================
  // ESTADOS DE CARGA Y VERIFICACIÓN
  // =====================================================

  // 🟡 ESTADO 1: Cargando sesión inicial
  if (isAuthLoading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-neutral-950">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  // 🟡 ESTADO 2: Usuario autenticado pero perfil aún no cargado
  if (!userProfile) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-neutral-950">
        <div className="max-w-md mx-auto p-8 text-center space-y-4 rounded-xl shadow-2xl bg-card border border-primary/20">
          {retryCount < 5 ? (
            <>
              <Loader2 className="h-8 w-8 animate-spin text-yellow-500 mx-auto" />
              <h1 className="text-xl font-bold">Sincronizando perfil...</h1>
              <p className="text-sm text-muted-foreground">
                Intento {retryCount + 1}/5. Esto puede tardar hasta 5 segundos si acabas de registrarte.
              </p>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-primary h-full transition-all duration-500"
                  style={{ width: `${(retryCount / 5) * 100}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
              <h1 className="text-xl font-bold">Error al cargar perfil</h1>
              <p className="text-sm text-muted-foreground">
                No pudimos cargar tu perfil después de 5 intentos. 
                Esto puede ocurrir si el trigger de la base de datos está desactivado o hay un problema de sincronización.
              </p>
              <Alert variant="destructive" className="text-left">
                <AlertTitle>Posibles causas:</AlertTitle>
                <AlertDescription className="text-xs space-y-1 mt-2">
                  <li>El trigger <code>handle_new_user</code> no está activo</li>
                  <li>Hay un error en la función SQL del trigger</li>
                  <li>Las políticas RLS bloquean el acceso a la tabla <code>users</code></li>
                </AlertDescription>
              </Alert>
              <div className="flex gap-2">
                <Button 
                  onClick={() => {
                    setRetryCount(0);
                    refreshProfile();
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  <Loader2 className="mr-2 h-4 w-4"/>
                  Reintentar
                </Button>
                <Button 
                  onClick={() => router.replace("/")}
                  className="flex-1"
                >
                  Volver al Inicio
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // 🔴 ESTADO 3: Perfil cargado pero NO tiene rol de vendedor
  const isSeller = userProfile?.roles?.includes("seller");
  
  if (!isSeller) {
    console.warn('[Dashboard] ⚠️ Usuario sin rol de vendedor:', {
      id: userProfile.id,
      email: userProfile.email,
      roles: userProfile.roles
    });
    
    return (
      <div className="flex h-screen w-full items-center justify-center bg-neutral-950">
        <div className="max-w-md mx-auto p-8 text-center space-y-4 rounded-xl shadow-2xl bg-card border border-red-500/20">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
          <h1 className="text-xl font-bold">Acceso Denegado</h1>
          <p className="text-sm text-muted-foreground">
            Tu cuenta no tiene permisos de vendedor.
          </p>
          
          <Alert>
            <AlertTitle>Información de tu cuenta:</AlertTitle>
            <AlertDescription className="text-xs mt-2 space-y-1">
              <li><strong>Email:</strong> {userProfile.email}</li>
              <li><strong>Roles actuales:</strong> {userProfile.roles?.join(', ') || 'ninguno'}</li>
            </AlertDescription>
          </Alert>
          
          <p className="text-xs text-muted-foreground italic">
            Si acabas de registrarte como vendedor, espera 10 segundos y presiona "Actualizar perfil". 
            Si el problema persiste, contacta a soporte.
          </p>
          
          <div className="flex gap-2">
            <Button 
              onClick={() => {
                console.log('[Dashboard] 🔄 Forzando actualización de perfil...');
                refreshProfile();
              }}
              variant="outline"
              className="flex-1"
            >
              <Loader2 className="mr-2 h-4 w-4"/>
              Actualizar Perfil
            </Button>
            <Button 
              onClick={() => router.replace("/")}
              className="flex-1"
            >
              Volver al Inicio
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ✅ ESTADO 4: TODO OK - Usuario válido con rol vendedor
  console.log('[Dashboard] ✅ Usuario autenticado con rol vendedor:', {
    id: userProfile.id,
    email: userProfile.email,
    roles: userProfile.roles
  });

  // ========================================
  // AQUÍ CONTINÚA EL RESTO DEL DASHBOARD
  // ========================================

  const supabase = createClient();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  // Estados locales
  const {
    products: sellerProducts,
    isLoading: productsLoading,
    addProduct,
    removeProduct,
    updateProduct,
    getProductById
  } = useProducts();

  const { orders, loadUserOrders, updateOrderStatus, setBuyerAsRated, isLoaded: ordersLoaded } = useOrders();
  const { createShippingAlert } = useShippingAlerts();
  
  const [sellerRatings, setSellerRatings] = useState<Rating[]>([]);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditingShipping, setIsEditingShipping] = useState(false);
  const [sellerActiveAlerts, setSellerActiveAlerts] = useState<ShippingAlert[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);

  // Formularios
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

  const {
    register: registerProduct,
    handleSubmit: handleProductSubmit,
    reset: resetProductForm,
    control: productControl,
    formState: { errors: productErrors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: { isActive: true, images: [], variants: [] }
  });

  const { fields: imageFields, append: appendImage, remove: removeImage } = useFieldArray({
    control: productControl,
    name: "images"
  });

  const { fields: variantGroupFields, append: appendVariantGroup, remove: removeVariantGroup } = useFieldArray({
    control: productControl,
    name: "variants"
  });

  // Manejador de Scroll
  const handleScroll = useCallback(() => {
    const currentScrollY = window.scrollY;
    if (currentScrollY > 50) {
      if (isHeaderVisible) setIsHeaderVisible(false);
    } else {
      if (!isHeaderVisible) setIsHeaderVisible(true);
    }
  }, [isHeaderVisible]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // --- CARGA DE DATOS (Supabase Directo) ---
  
  // 1. Cargar Calificaciones
  useEffect(() => {
    const fetchRatings = async () => {
        if (!user) return;
        const { data, error } = await supabase
            .from('ratings')
            .select('*')
            .eq('rated_user_id', user.id)
            .eq('role_of_rated_user', 'seller')
            .order('created_at', { ascending: false });
        
        if (!error && data) {
            setSellerRatings(data as any[]); 
        }
    };
    fetchRatings();
  }, [user, supabase]);

  // 2. Cargar Alertas de Envío
  useEffect(() => {
    const fetchAlerts = async () => {
        if (!user) return;
        const { data, error } = await supabase
            .from('alerts')
            .select('*')
            .eq('seller_id', user.id)
            .in('status', ['pendiente', 'aceptada'])
            .order('created_at', { ascending: false });
            
        if (!error && data) {
            // Mapeo de snake_case a camelCase si es necesario
            const mappedAlerts = data.map((a: any) => ({
                id: a.id,
                sellerId: a.seller_id,
                deliveryPersonId: a.delivery_person_id,
                orderId: a.order_ids[0], // Asumiendo array
                status: a.status,
                deliveryAddress: a.delivery_address,
                items: [], // Simplificación
                total: a.delivery_fee // O total del pedido
            }));
            setSellerActiveAlerts(mappedAlerts as any[]);
        }
    };
    fetchAlerts();
  }, [user, supabase]);

  // 3. Cargar Órdenes (Usa el Hook existente)
  useEffect(() => {
    if(user?.id && ordersLoaded) {
      loadUserOrders(user.id);
    }
  }, [user?.id, ordersLoaded, loadUserOrders]);

  // 4. Inicializar formulario de perfil
  useEffect(() => {
    if (userProfile) {
      const sellerData = userProfile.seller_profile;
      const addressString = sellerData?.address || '';
      const lastSpaceIndex = addressString.lastIndexOf(' ');

      let street = addressString;
      let streetNumber = '';
      if (lastSpaceIndex > -1 && /\d/.test(addressString.substring(lastSpaceIndex + 1))) {
        street = addressString.substring(0, lastSpaceIndex);
        streetNumber = addressString.substring(lastSpaceIndex + 1);
      }
      const defaultProfile: SellerFormValues = {
        name: userProfile.name || '',
        bio: sellerData?.bio || '',
        street: street,
        streetNumber: streetNumber,
        phone: userProfile.phone || '',
        shippingPrice: sellerData?.shippingPrice || 0,
        sellerType: sellerData?.sellerType || 'cocinero',
        avatar: sellerData?.avatar || userProfile.avatar,
      };
      resetSellerForm(defaultProfile);
      setAvatarPreview(defaultProfile.avatar as string);
    }
  }, [userProfile, resetSellerForm]);

  // 5. Manejar Retorno de Mercado Pago
  useEffect(() => {
    const mpStatus = searchParams.get('mp_status');
    if (mpStatus) {
      if (mpStatus === 'connected') {
        toast({ title: "¡Cuenta conectada!", description: "Tu cuenta de Mercado Pago se ha vinculado correctamente." });
      } else {
        toast({ title: "Error de conexión", description: "No se pudo conectar tu cuenta. Intenta de nuevo.", variant: "destructive" });
      }
      router.replace('/vendedor');
    }
  }, [searchParams, router, toast]);

  // --- MANEJADORES ---

  const handleBannerChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const compressedFile = await compressImage(file);
      const imageUrl = await uploadImage(compressedFile, `banners/${user.id}`);

      await updateUserProfile({
        seller_profile: {
          bannerUrl: imageUrl
        }
      });
      toast({ title: "¡Éxito!", description: "El banner de portada se actualizó correctamente." });
    } catch (error: any) {
      console.error('Error banner:', error);
      toast({ title: "Error", description: error.message || "No se pudo actualizar.", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  }, [user, toast, updateUserProfile]);

  const handleRemoveBanner = async () => {
    if (!user || !userProfile?.seller_profile?.bannerUrl) return;
    setIsUploading(true);
    try {
      await updateUserProfile({
        seller_profile: {
          ...userProfile.seller_profile,
          bannerUrl: null
        }
      });
      toast({ title: "Banner eliminado" });
    } catch (error) {
      toast({ title: "Error", description: "No se pudo eliminar el banner.", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const onProductSubmit: SubmitHandler<ProductFormValues> = useCallback(async (data) => {
    if(!user) return;
    setIsUploading(true);
    try {
      const imagePromises = data.images.map(async (image) => {
        if (typeof image === 'string') return image;
        if (image instanceof File) {
          const compressedFile = await compressImage(image);
          return await uploadImage(compressedFile, `products/${user.id}`);
        }
        return null;
      });

      const finalImages = (await Promise.all(imagePromises)).filter((url): url is string => url !== null);
      if (finalImages.length === 0) {
        toast({ variant: 'destructive', title: "Error", description: "Debes subir al menos una imagen." });
        setIsUploading(false);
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
        await updateProduct(editingProduct.id, productData);
        toast({ title: "Producto Actualizado" });
      } else {
        await addProduct({ ...productData });
        toast({ title: "Producto Creado" });
      }

      resetProductForm({isActive: true, images: [], variants: []});
      setEditingProduct(null);
      setIsFormOpen(false);
    } catch (error: any) {
      console.error("Error producto:", error);
      toast({ variant: 'destructive', title: "Error", description: "No se pudo guardar el producto." });
    } finally {
      setIsUploading(false);
    }
  }, [user, editingProduct, addProduct, updateProduct, resetProductForm, toast]);

  const onSellerSubmit: SubmitHandler<SellerFormValues> = useCallback(async (data) => {
    if (!user || !userProfile) return;
    try {
      let avatarUrl = userProfile?.seller_profile?.avatar || userProfile?.avatar || '';
      if (data.avatar && data.avatar instanceof FileList && data.avatar[0]) {
        const avatarFile = data.avatar[0];
        const compressedAvatar = await compressImage(avatarFile);
        avatarUrl = await uploadImage(compressedAvatar, `avatars/${user.id}`);
      }
      
      const fullAddress = `${data.street || ''} ${data.streetNumber || ''}`.trim();
      
      const profileUpdate: Partial<UserProfile> = {
        name: data.name,
        phone: data.phone,
        avatar: avatarUrl,
        seller_profile: {
          storeName: data.name,
          sellerType: data.sellerType,
          bio: data.bio || '',
          address: fullAddress,
          shippingPrice: data.shippingPrice || 0,
          avatar: avatarUrl,
        },
      };

      await updateUserProfile(profileUpdate);
      
      if (!userProfile.roles.includes('seller')) {
        await addRoleToUser('seller');
        toast({ title: "¡Perfil Creado!", description: "Tu perfil de vendedor ha sido activado." });
        // Forzar refresh para actualizar roles en UI
        await refreshProfile(); 
      } else {
        toast({ title: "Perfil Actualizado" });
      }
    } catch (error: any) {
      console.error("Error guardando perfil:", error);
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  }, [user, userProfile, updateUserProfile, addRoleToUser, refreshProfile, toast]);

  const handleMercadoPagoConnect = useCallback(() => {
    if (!user || !userProfile?.seller_profile) {
      toast({ variant: 'destructive', title: 'Perfil incompleto', description: 'Guarda tu perfil antes de conectar Mercado Pago.'});
      return;
    };
    const clientId = process.env.NEXT_PUBLIC_MERCADOPAGO_CLIENT_ID;
    const redirectUri = `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/oauth/callback`;
    const state = user.id;
    const oauthUrl = `https://auth.mercadopago.com.ar/authorization?client_id=${clientId}&response_type=code&platform_id=mp&state=${state}&redirect_uri=${redirectUri}`;
    router.push(oauthUrl);
  }, [user, userProfile, router, toast]);

  // Ayudantes de Producto
  const handleEditProduct = useCallback(async (product: Product) => {
    if(!user) return;
    const fullProduct = await getProductById(product.id);
    if(!fullProduct) return;
    setEditingProduct(fullProduct);
    resetProductForm({...fullProduct, images: fullProduct.images || [], variants: fullProduct.variants || [] });
    setIsFormOpen(true);
  }, [user, getProductById, resetProductForm]);

  const handleDuplicateProduct = useCallback((product: Product) => {
    setEditingProduct(null);
    resetProductForm({
      ...product,
      name: `${product.name} (Copia)`,
      isActive: false,
    });
    setIsFormOpen(true);
    toast({ title: "Producto Duplicado", description: "Edita y guarda para confirmar." });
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

  const handleCreateAlert = useCallback((order: Order) => {
    if (!userProfile?.id) return;
    createShippingAlert({
      orderId: order.id,
      sellerId: userProfile.id,
      deliveryAddress: order.deliveryAddress!,
      items: order.items,
      total: order.totalPrice
    });
    toast({ title: "Alerta creada", description: "Notificando repartidores..." });
    
    // Actualización optimista local
    setSellerActiveAlerts(prev => [...prev, {
        id: crypto.randomUUID(),
        sellerId: userProfile.id,
        orderId: order.id,
        status: 'pendiente',
        deliveryAddress: order.deliveryAddress!,
        total: order.totalPrice
    } as any]);

  }, [userProfile, createShippingAlert, toast]);

  const handleLoadTemplate = useCallback(async (productId: string) => {
    if (!productId || !user) return;
    const templateProduct = await getProductById(productId);
    if (templateProduct) {
      resetProductForm({
        ...templateProduct,
        stock: 0,
        isActive: true,
      });
      toast({title: "Plantilla cargada"});
    }
  }, [user, getProductById, resetProductForm, toast]);

  const handleAvailabilityToggle = useCallback(async (isAvailable: boolean) => {
    if (userProfile?.seller_profile) {
      const newStatus = isAvailable ? 'open' : 'closed';
      await updateUserProfile({ seller_profile: { manualStatus: newStatus }});
      toast({ title: isAvailable ? "Tienda Abierta" : "Tienda Cerrada" });
    }
  }, [userProfile, updateUserProfile, toast]);

  const handleScheduleSave = useCallback(async (data: Partial<Pick<UserProfile, 'seller_profile'>>) => {
    if (userProfile?.seller_profile) {
      await updateUserProfile(data);
    }
  }, [userProfile, updateUserProfile]);

  const onShippingSubmit: SubmitHandler<{shippingPrice?: number}> = useCallback(async (data) => {
    if (userProfile?.seller_profile) {
      await updateUserProfile({ seller_profile: { shippingPrice: data.shippingPrice || 0 }});
      setSellerValue("shippingPrice", data.shippingPrice);
      setIsEditingShipping(false);
    }
  }, [userProfile, updateUserProfile, setSellerValue]);

  // Estado Derivado
  const ordersReadyForShipping = useMemo(() => {
    if (!user) return [];
    // Filtramos órdenes que YA tienen alerta creada
    return orders
      .filter(o => o.sellerId === user.id && o.status === 'aceptado' && o.shippingOption === 'delivery' && !sellerActiveAlerts.some(sa => sa.orderId === o.id));
  }, [orders, user, sellerActiveAlerts]);

  const pendingOrdersCount = useMemo(() => {
    if (!user) return 0;
    return orders.filter(o => o.sellerId === user.id && o.status === 'pendiente' && o.paymentStatus === 'approved').length;
  }, [orders, user]);

  const displaySeller = userProfile?.seller_profile || {
    storeName: user?.displayName || "Nuevo Vendedor",
    avatar: userProfile?.avatar || '',
    reputation: { average: 0, count: 0 },
  };

  const isMpConnected = !!userProfile?.seller_profile?.mp_access_token;
  const isManuallyOpen = userProfile?.seller_profile?.manualStatus === 'open';

  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "dd 'de' MMMM, HH:mm", { locale: es });
  };

  return (
    <div className="bg-background dark:bg-neutral-darkest min-h-screen pb-20 md:pb-0">
      
      {/* HEADER MÓVIL */}
      <div className={cn(
        "md:hidden fixed top-0 left-0 right-0 z-50 transition-all duration-300 bg-background/80 backdrop-blur-md border-b",
        isHeaderVisible ? "translate-y-0" : "-translate-y-full"
      )}>
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <span className="font-semibold text-sm">Panel Vendedor</span>
          <div className="flex items-center gap-1">
            <Link href="/">
                <Button variant="ghost" size="icon"><Home className="w-5 h-5" /></Button>
            </Link>
            <NotificationsModal>
              <Button variant="ghost" size="icon"><Bell className="w-5 h-5" /></Button>
            </NotificationsModal>
          </div>
        </div>
      </div>

      {/* HEADER ESCRITORIO / HERO */}
      <div className="bg-primary md:bg-transparent text-white md:text-foreground pt-16 md:pt-24 pb-12 md:pb-4 rounded-b-[2rem] md:rounded-none shadow-lg md:shadow-none relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10 md:hidden pointer-events-none" />
        <div className="container mx-auto px-4 relative z-10">
          <h1 className="text-3xl font-bold hidden md:block mb-6">Panel de Vendedor</h1>
          
          <div className="flex items-center gap-4 md:gap-6">
            <Avatar className="h-20 w-20 md:h-24 md:w-24 border-4 border-white/20 shadow-xl">
              <AvatarImage src={displaySeller.avatar || undefined} className="object-cover" />
              <AvatarFallback className="bg-neutral-200 text-neutral-500 text-2xl"><UserIcon /></AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold truncate">{displaySeller.storeName}</h2>
              <div className="flex items-center gap-2 mt-1 opacity-90 text-sm">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <span className="font-medium">{displaySeller.reputation?.average.toFixed(1) || "Nuevo"}</span>
                <span>•</span>
                <span>{user?.email}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* INTERRUPTOR DE DISPONIBILIDAD */}
      <div className="container mx-auto px-4 -mt-6 md:mt-6 mb-8 relative z-20">
        <Card className="flex items-center justify-between p-4 shadow-lg border-none bg-card/95 backdrop-blur-sm">
          <div className="flex items-center gap-3">
             <div className={cn("w-3 h-3 rounded-full animate-pulse", isManuallyOpen ? "bg-green-500" : "bg-red-500")} />
             <div className="flex flex-col">
                <span className="font-semibold text-sm sm:text-base">Estado de la Tienda</span>
                <span className="text-xs text-muted-foreground">{isManuallyOpen ? "Recibiendo pedidos" : "Cerrado temporalmente"}</span>
             </div>
          </div>
          {userProfile?.seller_profile && (
            <Switch
              checked={isManuallyOpen}
              onCheckedChange={handleAvailabilityToggle}
            />
          )}
        </Card>
      </div>

      <div className="container mx-auto px-4 md:px-6">
        
        {/* ALERTA PERFIL INCOMPLETO */}
        {!userProfile?.seller_profile && (
          <Alert className="mb-6 bg-yellow-500/10 border-yellow-500/50 text-yellow-700 dark:text-yellow-400">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Perfil incompleto</AlertTitle>
            <AlertDescription>
              Completa la información de tu tienda en la pestaña "Perfil" para comenzar a vender.
            </AlertDescription>
          </Alert>
        )}

        {/* ALERTA MERCADO PAGO */}
        {userProfile?.seller_profile && !isMpConnected && (
           <div className="mb-6">
             <MercadoPagoConnectCard seller={userProfile} onConnect={handleMercadoPagoConnect} />
           </div>
        )}

        {/* CONTENIDO PRINCIPAL - PESTAÑAS */}
        <Tabs defaultValue="profile" className="w-full space-y-6">
          <TabsList className="w-full justify-start h-auto p-1 bg-muted/50 rounded-xl overflow-x-auto">
            <TabsTrigger value="profile" className="rounded-lg py-2.5 px-4 text-xs sm:text-sm">Perfil</TabsTrigger>
            <TabsTrigger value="schedule" className="rounded-lg py-2.5 px-4 text-xs sm:text-sm">Horarios</TabsTrigger>
            <TabsTrigger value="products" className="rounded-lg py-2.5 px-4 text-xs sm:text-sm">Productos</TabsTrigger>
            <TabsTrigger value="sales" className="rounded-lg py-2.5 px-4 text-xs sm:text-sm relative">
              Ventas
              {pendingOrdersCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white animate-bounce">
                  {pendingOrdersCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="shipping" className="rounded-lg py-2.5 px-4 text-xs sm:text-sm">Envíos</TabsTrigger>
          </TabsList>

          {/* PESTAÑA: PERFIL */}
          <TabsContent value="profile" className="space-y-4">
            <form onSubmit={handleSellerSubmit(onSellerSubmit)}>
              <Card>
                <CardHeader>
                  <CardTitle>Información Pública</CardTitle>
                  <CardDescription>Así te verán tus clientes en la app.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                   {/* Carga de Avatar */}
                   <div className="flex items-center gap-6">
                      <div className="relative group cursor-pointer" onClick={() => avatarInputRef.current?.click()}>
                        <Avatar className="h-24 w-24 border-2 border-border group-hover:opacity-80 transition-opacity">
                          <AvatarImage src={avatarPreview || undefined} className="object-cover" />
                          <AvatarFallback className="bg-neutral-200 text-neutral-500 text-2xl"><UserIcon /></AvatarFallback>
                        </Avatar>
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-white">
                           <Pencil className="w-6 h-6" />
                        </div>
                      </div>
                      <div className="flex-1">
                         <h4 className="font-medium text-sm mb-1">Foto de Perfil</h4>
                         <p className="text-xs text-muted-foreground mb-3">Recomendado: 500x500px, PNG o JPG.</p>
                         <Controller
                            name="avatar"
                            control={sellerControl}
                            render={({ field }) => (
                               <Input
                                  type="file"
                                  className="hidden"
                                  ref={avatarInputRef}
                                  onChange={(e) => {
                                     const file = e.target.files?.[0];
                                     if(file) {
                                        field.onChange([file]);
                                        setAvatarPreview(URL.createObjectURL(file));
                                     }
                                  }}
                                  accept="image/*"
                               />
                            )}
                         />
                         <Button type="button" variant="outline" size="sm" onClick={() => avatarInputRef.current?.click()}>Cambiar imagen</Button>
                      </div>
                   </div>

                   {/* Carga de Banner */}
                   <div className="space-y-2">
                      <Label>Imagen de Portada</Label>
                      <div className="relative w-full h-40 bg-muted rounded-xl overflow-hidden border group">
                         {userProfile?.seller_profile?.bannerUrl ? (
                            <Image src={userProfile.seller_profile.bannerUrl} alt="Banner" fill className="object-cover" />
                         ) : (
                            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                               <ImageIcon className="w-8 h-8 mb-2 opacity-50"/>
                               <span className="text-xs">Sin portada</span>
                            </div>
                         )}
                         <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                             <label className="cursor-pointer">
                                <Input type="file" className="hidden" accept="image/*" onChange={handleBannerChange} disabled={isUploading} />
                                <div className="bg-white text-black px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 hover:bg-gray-100 transition-colors">
                                   <Upload className="w-3 h-3"/> {userProfile?.seller_profile?.bannerUrl ? "Cambiar" : "Subir"}
                                </div>
                             </label>
                             {userProfile?.seller_profile?.bannerUrl && (
                                <Button type="button" variant="destructive" size="sm" className="h-8 text-xs" onClick={handleRemoveBanner}><Trash2 className="w-3 h-3 mr-1"/> Borrar</Button>
                             )}
                         </div>
                      </div>
                   </div>

                   {/* Información Básica */}
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                         <Label htmlFor="sellerName">Nombre de la Tienda</Label>
                         <Input id="sellerName" {...registerSeller("name")} />
                         {sellerErrors.name && <p className="text-destructive text-xs">{sellerErrors.name.message}</p>}
                      </div>
                      <div className="space-y-2">
                         <Label htmlFor="sellerType">Categoría del Negocio</Label>
                         <Controller
                            name="sellerType"
                            control={sellerControl}
                            render={({ field }) => (
                               <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                  <SelectContent>
                                     {SELLER_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                                  </SelectContent>
                               </Select>
                            )}
                         />
                         {sellerErrors.sellerType && <p className="text-destructive text-xs">{sellerErrors.sellerType.message}</p>}
                      </div>
                   </div>

                   <div className="space-y-2">
                      <Label htmlFor="sellerBio">Descripción / Biografía</Label>
                      <Textarea id="sellerBio" {...registerSeller("bio")} placeholder="Ej: Especialistas en pastas caseras..." />
                      {sellerErrors.bio && <p className="text-destructive text-xs">{sellerErrors.bio.message}</p>}
                   </div>

                   <Separator/>
                   
                   <div className="space-y-4">
                      <h4 className="font-medium">Datos Privados (Contacto y Retiro)</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="space-y-2">
                            <Label htmlFor="sellerPhone">Teléfono</Label>
                            <Input id="sellerPhone" {...registerSeller("phone")} />
                            {sellerErrors.phone && <p className="text-destructive text-xs">{sellerErrors.phone.message}</p>}
                         </div>
                         <div className="flex gap-2">
                             <div className="space-y-2 flex-1">
                                <Label htmlFor="street">Calle</Label>
                                <Input id="street" {...registerSeller("street")} />
                             </div>
                             <div className="space-y-2 w-24">
                                <Label htmlFor="streetNumber">Altura</Label>
                                <Input id="streetNumber" {...registerSeller("streetNumber")} />
                             </div>
                         </div>
                      </div>
                   </div>
                </CardContent>
                <CardFooter className="bg-muted/30 border-t py-4">
                   <Button type="submit" className="ml-auto" disabled={isUploading}>
                      {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                      Guardar Cambios
                   </Button>
                </CardFooter>
              </Card>

              {/* TARJETA DE REPUTACIÓN */}
              <Card className="mt-6">
                 <CardHeader>
                    <CardTitle>Mi Reputación</CardTitle>
                 </CardHeader>
                 <CardContent>
                    <div className="flex items-center gap-3 mb-6">
                       <div className="bg-yellow-100 dark:bg-yellow-900/30 p-3 rounded-full">
                          <Star className="w-8 h-8 text-yellow-500 fill-yellow-500"/>
                       </div>
                       <div>
                          <div className="text-3xl font-bold">{displaySeller.reputation?.average.toFixed(1) || "0.0"}</div>
                          <div className="text-sm text-muted-foreground">{displaySeller.reputation?.count || 0} calificaciones</div>
                       </div>
                    </div>
                    
                    <div className="space-y-4">
                       <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Últimos Comentarios</h4>
                       {sellerRatings.length > 0 ? (
                          <div className="grid gap-3">
                             {sellerRatings.slice(0, 5).map(r => (
                                <div key={r.id} className="bg-muted/50 p-3 rounded-lg text-sm">
                                   <div className="flex gap-1 mb-1">
                                      {[...Array(5)].map((_, i) => (
                                         <Star key={i} className={cn("w-3 h-3", i < r.score ? "text-yellow-500 fill-yellow-500" : "text-gray-300")}/>
                                      ))}
                                   </div>
                                   <p className="italic text-muted-foreground">"{r.comment}"</p>
                                </div>
                             ))}
                          </div>
                       ) : <p className="text-sm text-muted-foreground">Aún no hay comentarios.</p>}
                    </div>
                 </CardContent>
              </Card>
            </form>
          </TabsContent>

          {/* PESTAÑA: HORARIOS */}
          <TabsContent value="schedule">
             {userProfile?.seller_profile ? (
                <WorkingHoursManager seller={userProfile.seller_profile} onSave={handleScheduleSave} />
             ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center space-y-3 opacity-50">
                   <Clock className="w-12 h-12 text-muted-foreground"/>
                   <p>Debes guardar tu perfil primero.</p>
                </div>
             )}
          </TabsContent>

          {/* PESTAÑA: PRODUCTOS */}
          <TabsContent value="products" className="space-y-6">
             {/* Editor mini de costo de envío */}
             <Card>
                <CardContent className="p-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600">
                         <Bike className="w-5 h-5"/>
                      </div>
                      <div>
                         <p className="text-xs text-muted-foreground font-medium uppercase">Costo de Envío Base</p>
                         <p className="text-xl font-bold">{formatPrice(userProfile?.seller_profile?.shippingPrice || 0)}</p>
                      </div>
                   </div>
                   {isEditingShipping ? (
                      <form onSubmit={handleSellerSubmit(onShippingSubmit)} className="flex gap-2">
                         <Input type="number" {...registerSeller("shippingPrice")} placeholder="$" className="w-24"/>
                         <Button type="submit" size="sm">Ok</Button>
                      </form>
                   ) : (
                      <Button variant="outline" size="sm" onClick={() => setIsEditingShipping(true)}>Editar</Button>
                   )}
                </CardContent>
             </Card>

             <div className="flex justify-between items-center">
                <h3 className="font-semibold text-lg">Mis Productos ({sellerProducts.length})</h3>
                <Button onClick={handleNewProductClick} disabled={!userProfile?.seller_profile}>
                   <Plus className="w-4 h-4 mr-2"/> Nuevo
                </Button>
             </div>

             {productsLoading ? (
                 <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary"/></div>
             ) : sellerProducts.length > 0 ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sellerProducts.map(product => (
                       <Card key={product.id} className="overflow-hidden group hover:shadow-md transition-shadow">
                          <div className="aspect-video relative bg-muted">
                             <Image 
                                src={product.images[0]} 
                                alt={product.name} 
                                fill 
                                className="object-cover"
                             />
                             <div className="absolute top-2 right-2">
                                <Badge variant={product.isActive ? "default" : "secondary"} className="shadow-sm">
                                   {product.isActive ? "Activo" : "Pausado"}
                                </Badge>
                             </div>
                          </div>
                          <CardContent className="p-4">
                             <div className="flex justify-between items-start mb-2">
                                <h4 className="font-semibold truncate flex-1" title={product.name}>{product.name}</h4>
                                <DropdownMenu>
                                   <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2"><MoreVertical className="w-4 h-4"/></Button>
                                   </DropdownMenuTrigger>
                                   <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={() => handleEditProduct(product)}><Pencil className="w-4 h-4 mr-2"/> Editar</DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => handleDuplicateProduct(product)}><PlusCircle className="w-4 h-4 mr-2"/> Duplicar</DropdownMenuItem>
                                      <DropdownMenuSeparator/>
                                      <AlertDialog>
                                         <AlertDialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600"><Trash2 className="w-4 h-4 mr-2"/> Eliminar</DropdownMenuItem>
                                         </AlertDialogTrigger>
                                         <AlertDialogContent>
                                            <AlertDialogHeader>
                                               <AlertDialogTitle>¿Eliminar producto?</AlertDialogTitle>
                                               <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                               <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                               <AlertDialogAction onClick={() => removeProduct(product.id)} className="bg-red-600">Eliminar</AlertDialogAction>
                                            </AlertDialogFooter>
                                         </AlertDialogContent>
                                      </AlertDialog>
                                   </DropdownMenuContent>
                                </DropdownMenu>
                             </div>
                             <p className="text-2xl font-bold mb-1">{formatPrice(product.basePrice)}</p>
                             <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Package className="w-3 h-3"/> Stock: {product.stock}
                             </div>
                          </CardContent>
                       </Card>
                    ))}
                 </div>
             ) : (
                 <div className="text-center py-12 border-2 border-dashed rounded-xl">
                    <UtensilsCrossed className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50"/>
                    <h3 className="font-medium text-lg">Tu menú está vacío</h3>
                    <p className="text-muted-foreground mb-4">Agrega tu primer plato para comenzar a vender.</p>
                    <Button onClick={handleNewProductClick} disabled={!userProfile?.seller_profile}>Crear Producto</Button>
                 </div>
             )}
          </TabsContent>

          {/* PESTAÑA: VENTAS */}
          <TabsContent value="sales" className="space-y-6">
             <Card>
                <CardHeader>
                   <CardTitle>Pedidos Activos</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                   {orders.filter(o => o.sellerId === user?.id).length > 0 ? (
                      orders.filter(o => o.sellerId === user?.id).map(order => {
                         if (!order.status || !statusConfig[order.status]) return null;
                         const { icon: StatusIcon, label, color } = statusConfig[order.status];
                         const isPaid = order.paymentStatus === 'approved';
                         
                         return (
                            <div key={order.id} className="border rounded-xl p-4 space-y-4">
                               <div className="flex justify-between items-start">
                                  <div>
                                     <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium text-white mb-2", color)}>
                                        <StatusIcon className="w-3 h-3"/> {label}
                                     </div>
                                     <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
                                     <h4 className="font-bold text-lg">{formatPrice(order.totalPrice)}</h4>
                                  </div>
                                  <div className="text-right">
                                     <Badge variant="outline" className="gap-1">
                                        {order.shippingOption === 'delivery' ? <Truck className="w-3 h-3"/> : <Store className="w-3 h-3"/>}
                                        {order.shippingOption === 'delivery' ? 'Delivery' : 'Retiro'}
                                     </Badge>
                                  </div>
                               </div>

                               <Separator/>
                               
                               <div className="space-y-2">
                                  <div className="flex items-center gap-2 text-sm font-medium"><Package className="w-4 h-4 text-muted-foreground"/> Detalle del pedido</div>
                                  <ul className="text-sm space-y-1 pl-6 list-disc text-muted-foreground">
                                     {order.items.map(item => (
                                        <li key={item.id}>
                                           <span className="text-foreground font-medium">{item.quantity}x {item.name}</span>
                                           {item.variants?.flatMap(v => v.selectedOptions).length > 0 && (
                                              <span className="text-xs block text-muted-foreground">
                                                 + {item.variants.flatMap(v => v.selectedOptions).map(o => o.label).join(", ")}
                                              </span>
                                           )}
                                        </li>
                                     ))}
                                  </ul>
                               </div>

                               <div className="bg-muted/30 p-3 rounded-lg text-sm space-y-1">
                                  <div className="flex items-center gap-2 font-medium"><Contact className="w-4 h-4"/> Datos del Cliente</div>
                                  <p>{order.buyer.name}</p>
                                  {order.shippingOption === 'delivery' && <p className="text-muted-foreground">{order.deliveryAddress}</p>}
                                  {order.buyer.phone && <p className="text-muted-foreground flex items-center gap-1"><Phone className="w-3 h-3"/> {order.buyer.phone}</p>}
                               </div>

                               {/* ACCIONES */}
                               {order.status !== 'entregado' && order.status !== 'cancelado' && (
                                  <div className="flex gap-2 pt-2">
                                     {order.status === 'pendiente' && isPaid && (
                                        <Button className="flex-1" onClick={() => updateOrderStatus(order.id, 'aceptado')}>
                                           Aceptar Pedido
                                        </Button>
                                     )}
                                     {order.status === 'aceptado' && (
                                        <div className="flex gap-2 flex-1">
                                           <Button className="flex-1" variant="outline" onClick={() => updateOrderStatus(order.id, 'preparando')}>En Preparación</Button>
                                           <Button className="flex-1" onClick={() => updateOrderStatus(order.id, 'listo')}>Listo</Button>
                                        </div>
                                     )}
                                     {order.status === 'listo' && (
                                        <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={() => updateOrderStatus(order.id, 'entregado')}>
                                           Marcar Entregado
                                        </Button>
                                     )}
                                     
                                     <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                           <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600 hover:bg-red-50"><XCircle className="w-5 h-5"/></Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                           <AlertDialogHeader>
                                              <AlertDialogTitle>¿Cancelar Pedido?</AlertDialogTitle>
                                              <AlertDialogDescription>El dinero será reembolsado al cliente.</AlertDialogDescription>
                                           </AlertDialogHeader>
                                           <AlertDialogFooter>
                                              <AlertDialogCancel>Volver</AlertDialogCancel>
                                              <AlertDialogAction onClick={() => updateOrderStatus(order.id, 'cancelado')} className="bg-red-600">Cancelar Pedido</AlertDialogAction>
                                           </AlertDialogFooter>
                                        </AlertDialogContent>
                                     </AlertDialog>
                                  </div>
                               )}
                               
                               {/* CALIFICACIÓN */}
                               {order.status === 'entregado' && !order.isBuyerRated && (
                                  <GeneralRating order={order} roleToRate="buyer" onRated={() => setBuyerAsRated(order.id)} />
                               )}
                            </div>
                         );
                      })
                   ) : (
                      <div className="text-center py-12 text-muted-foreground">
                         <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30"/>
                         <p>No tienes pedidos activos por el momento.</p>
                      </div>
                   )}
                </CardContent>
             </Card>
          </TabsContent>

          {/* PESTAÑA: ENVÍOS */}
          <TabsContent value="shipping" className="space-y-6">
             <Card>
                <CardHeader>
                   <CardTitle>Delivery & Envíos</CardTitle>
                   <CardDescription>Solicita repartidores para tus pedidos listos.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                   <div className="space-y-4">
                      <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Pedidos Listos para Enviar</h4>
                      {ordersReadyForShipping.length > 0 ? (
                         ordersReadyForShipping.map(order => (
                            <div key={order.id} className="flex flex-col sm:flex-row justify-between items-center gap-4 p-4 border rounded-lg bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/30">
                               <div>
                                  <div className="font-bold">Pedido de {order.buyer.name}</div>
                                  <div className="text-sm text-muted-foreground">{order.deliveryAddress}</div>
                                  <div className="text-sm font-medium mt-1">{formatPrice(order.totalPrice)}</div>
                               </div>
                               <Button onClick={() => handleCreateAlert(order)} className="w-full sm:w-auto gap-2 shadow-md shadow-primary/20">
                                  <Send className="w-4 h-4"/> Solicitar Repartidor
                               </Button>
                            </div>
                         ))
                      ) : (
                         <p className="text-sm text-muted-foreground italic">No hay pedidos esperando envío.</p>
                      )}
                   </div>
                   
                   <Separator/>

                   <div className="space-y-4">
                      <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Alertas Activas</h4>
                      {sellerActiveAlerts.length > 0 ? (
                         <div className="grid gap-3">
                            {sellerActiveAlerts.map(alert => <ActiveShippingAlertCard key={alert.id} alert={alert}/>)}
                         </div>
                      ) : (
                         <p className="text-sm text-muted-foreground italic">No estás buscando repartidores actualmente.</p>
                      )}
                   </div>
                </CardContent>
             </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* DIÁLOGO: FORMULARIO DE PRODUCTO */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
         <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0">
            <DialogHeader className="p-6 pb-2">
               <DialogTitle>{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</DialogTitle>
               <DialogDescription>Completa los detalles de tu plato.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-6 pt-2">
               <form id="product-form" onSubmit={handleProductSubmit(onProductSubmit)} className="space-y-6">
                  
                  {/* Cargador de Plantilla */}
                  {!editingProduct && sellerProducts.length > 0 && (
                     <div className="bg-muted/30 p-3 rounded-lg border text-sm">
                        <Label className="mb-1.5 block">Copiar datos de otro producto</Label>
                        <Select onValueChange={handleLoadTemplate}>
                           <SelectTrigger><SelectValue placeholder="Seleccionar plantilla..."/></SelectTrigger>
                           <SelectContent>
                              {sellerProducts.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                           </SelectContent>
                        </Select>
                     </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <Label htmlFor="name">Nombre</Label>
                        <Input id="name" {...registerProduct("name")} placeholder="Ej: Hamburguesa Completa"/>
                        {productErrors.name && <p className="text-destructive text-xs">{productErrors.name.message}</p>}
                     </div>
                     <div className="space-y-2">
                        <Label htmlFor="category">Categoría</Label>
                        <Controller
                           name="category"
                           control={productControl}
                           render={({ field }) => (
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                 <SelectTrigger><SelectValue placeholder="Seleccionar..."/></SelectTrigger>
                                 <SelectContent>
                                    {PREDEFINED_CATEGORIES.sort().map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                 </SelectContent>
                              </Select>
                           )}
                        />
                        {productErrors.category && <p className="text-destructive text-xs">{productErrors.category.message}</p>}
                     </div>
                  </div>

                  <div className="space-y-2">
                     <Label htmlFor="description">Descripción</Label>
                     <Textarea id="description" {...registerProduct("description")} placeholder="Ingredientes, tamaño, detalles..."/>
                     {productErrors.description && <p className="text-destructive text-xs">{productErrors.description.message}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <Label htmlFor="basePrice">Precio</Label>
                        <div className="relative">
                           <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                           <Input id="basePrice" type="number" className="pl-6" {...registerProduct("basePrice")} />
                        </div>
                     </div>
                     <div className="space-y-2">
                        <Label htmlFor="stock">Stock Diario</Label>
                        <Input id="stock" type="number" {...registerProduct("stock")} />
                     </div>
                  </div>

                  <div className="space-y-3">
                     <Label>Imágenes</Label>
                     <div className="grid grid-cols-4 gap-2">
                        {imageFields.map((field, index) => {
                           const val = (field as any).value || field;
                           const preview = typeof val === 'string' ? val : (val instanceof File ? URL.createObjectURL(val) : '');
                           if(!preview) return null;
                           return (
                              <div key={field.id} className="aspect-square relative rounded-md overflow-hidden border">
                                 <Image src={preview} alt="preview" fill className="object-cover"/>
                                 <button type="button" onClick={() => removeImage(index)} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 hover:bg-red-500 transition-colors">
                                    <XCircle className="w-4 h-4"/>
                                 </button>
                              </div>
                           )
                        })}
                        <div 
                           className="aspect-square rounded-md border-2 border-dashed border-muted-foreground/25 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
                           onClick={() => fileInputRef.current?.click()}
                        >
                           <Upload className="w-6 h-6 mb-1"/>
                           <span className="text-xs">Subir</span>
                        </div>
                     </div>
                     <Input 
                        type="file" 
                        multiple 
                        className="hidden" 
                        ref={fileInputRef} 
                        accept={ACCEPTED_IMAGE_TYPES.join(',')}
                        onChange={(e) => {
                           const files = Array.from(e.target.files || []);
                           files.forEach(f => {
                              if(f.size <= MAX_FILE_SIZE) appendImage(f);
                              else toast({variant: "destructive", title: "Archivo muy grande", description: `${f.name} excede 8MB`});
                           });
                        }}
                     />
                     {productErrors.images && <p className="text-destructive text-xs">{productErrors.images.message as string}</p>}
                  </div>

                  <Separator/>

                  <div className="space-y-4">
                     <div className="flex items-center justify-between">
                        <h4 className="font-medium">Variantes y Adicionales</h4>
                        <Button type="button" variant="outline" size="sm" onClick={() => appendVariantGroup({ variantGroup: '', type: 'single', selectionCount: 1, options: [{id: crypto.randomUUID(), label: '', stock: 0, extraUnitPrice: 0}] })}>
                           <Plus className="w-4 h-4 mr-2"/> Agregar Grupo
                        </Button>
                     </div>
                     
                     {variantGroupFields.length === 0 && <p className="text-sm text-muted-foreground italic">No hay variantes configuradas (ej: Sabores, Salsas, Bebidas).</p>}

                     {variantGroupFields.map((group, idx) => (
                        <Card key={group.id} className="p-4 bg-muted/20">
                           <div className="flex justify-between items-start mb-3">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 mr-4">
                                 <div className="space-y-1">
                                    <Label className="text-xs">Título del Grupo</Label>
                                    <Input {...registerProduct(`variants.${idx}.variantGroup`)} placeholder="Ej: Elije tu salsa" className="h-8 text-sm"/>
                                 </div>
                                 <div className="space-y-1">
                                    <Label className="text-xs">Tipo</Label>
                                    <Controller
                                       name={`variants.${idx}.type`}
                                       control={productControl}
                                       render={({field}) => (
                                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                                             <SelectTrigger className="h-8 text-sm"><SelectValue/></SelectTrigger>
                                             <SelectContent>
                                                <SelectItem value="single">Selección Única</SelectItem>
                                                <SelectItem value="multi">Múltiple</SelectItem>
                                             </SelectContent>
                                          </Select>
                                       )}
                                    />
                                 </div>
                                 <div className="space-y-1">
                                    <Label className="text-xs">Máx. Opciones</Label>
                                    <Input type="number" {...registerProduct(`variants.${idx}.selectionCount`)} className="h-8 text-sm"/>
                                 </div>
                              </div>
                              <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeVariantGroup(idx)}><Trash2 className="w-4 h-4"/></Button>
                           </div>
                           <Separator className="mb-3"/>
                           <VariantOptions control={productControl} groupIndex={idx} />
                        </Card>
                     ))}
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/10">
                     <div className="space-y-0.5">
                        <Label>Producto Activo</Label>
                        <p className="text-xs text-muted-foreground">Desactivar para ocultar de la tienda sin borrar.</p>
                     </div>
                     <Controller
                        name="isActive"
                        control={productControl}
                        render={({field}) => <Switch checked={field.value} onCheckedChange={field.onChange}/>}
                     />
                  </div>

               </form>
            </div>
            <DialogFooter className="p-4 border-t bg-background">
               <Button variant="outline" onClick={handleCloseDialog}>Cancelar</Button>
               <Button type="submit" form="product-form" disabled={isUploading}>
                  {isUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                  {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
               </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>

    </div>
  );
}