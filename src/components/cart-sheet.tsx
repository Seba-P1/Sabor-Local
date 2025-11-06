

"use client";

import Image from "next/image";
import { useCart } from "@/hooks/use-cart";
import { useUser } from "@/hooks/use-user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Trash2, Bike, Store, ArrowLeft, Loader2, ShoppingCart, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Label } from "./ui/label";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { useSellers } from "@/hooks/use-sellers";
import type { PublicUserProfile, SavedAddress } from "@/types";
import { useRouter } from "next/navigation";
import { CartItemDisplay } from "./cart-item-display";
import { getCartItemIdentifier } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type CartView = 'cart' | 'shipping' | 'payment';

export function CartSheet({ children }: { children: ReactNode }) {
  const { cartItems, totalPrice: subtotal, updateQuantity, removeFromCart } = useCart();
  const { getSellerById } = useSellers();
  const { user, userProfile } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const isOperatingRef = useRef(false);

  const [view, setView] = useState<CartView>('cart');
  const [shippingOption, setShippingOption] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [sellerInfo, setSellerInfo] = useState<PublicUserProfile | null>(null);
  
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  
  // Cargar direcciones del usuario y establecer la predeterminada
  useEffect(() => {
    if (userProfile?.buyerProfile?.savedAddresses) {
      const addresses = userProfile.buyerProfile.savedAddresses;
      setSavedAddresses(addresses);
      const defaultAddress = addresses.find(addr => addr.isDefault);
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress.id);
        setDeliveryAddress(`${defaultAddress.street} ${defaultAddress.streetNumber}`);
      } else if (addresses.length > 0) {
        // Si no hay predeterminada, selecciona la primera
        setSelectedAddressId(addresses[0].id);
        setDeliveryAddress(`${addresses[0].street} ${addresses[0].streetNumber}`);
      } else {
        setSelectedAddressId('new');
        setDeliveryAddress('');
      }
    }
  }, [userProfile?.buyerProfile?.savedAddresses, isSheetOpen]);


  // Cargar información del vendedor cuando cambia el carrito
  useEffect(() => {
    const fetchSellerInfo = async () => {
      if (!cartItems || cartItems.length === 0 || !cartItems[0].sellerId) {
        setSellerInfo(null);
        return;
      }
      const firstItem = cartItems[0];
      const seller = await getSellerById(firstItem.sellerId);
      setSellerInfo(seller);
    };
    fetchSellerInfo();
  }, [cartItems, getSellerById]);

  // Calcular costo de envío
  const shippingCost = useMemo(() => {
    if (shippingOption === 'delivery' && sellerInfo?.sellerProfile?.shippingPrice) {
      return sellerInfo.sellerProfile.shippingPrice;
    }
    return 0;
  }, [shippingOption, sellerInfo]);

  // Calcular precio total final
  const finalTotalPrice = useMemo(() => {
    return subtotal + shippingCost;
  }, [subtotal, shippingCost]);
  
  const handleOperationStart = useCallback(() => {
    isOperatingRef.current = true;
  }, []);

  const handleOperationEnd = useCallback(() => {
    setTimeout(() => {
      isOperatingRef.current = false;
    }, 500);
  }, []);
  
  // Actualizar dirección cuando cambia la selección
  const handleAddressSelectionChange = (addressId: string) => {
    setSelectedAddressId(addressId);
    if (addressId === 'new') {
      setDeliveryAddress('');
    } else {
      const selectedAddr = savedAddresses.find(addr => addr.id === addressId);
      if (selectedAddr) {
        setDeliveryAddress(`${selectedAddr.street} ${selectedAddr.streetNumber}`);
      }
    }
  };

  // Procesar pago con Mercado Pago
  const handleGoToPayment = useCallback(async () => {
    if (!user || !userProfile || cartItems.length === 0 || !sellerInfo) {
      toast({
        variant: 'destructive',
        title: "Error",
        description: "No se puede procesar el pedido. Revisa tu carrito o tu sesión de usuario."
      });
      return;
    }
    
    if (shippingOption === 'delivery' && deliveryAddress.trim().length < 5) {
      toast({
        variant: 'destructive',
        title: "Dirección inválida",
        description: "Por favor, ingresa una dirección de envío válida."
      });
      return;
    }
    
    if (finalTotalPrice <= 0) {
      toast({
        variant: 'destructive',
        title: "Monto inválido",
        description: "El total de la compra no puede ser cero."
      });
      return;
    }
    
    setIsProcessing(true);
    
    try {
      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cartItems,
          buyerId: user.uid,
          buyerData: {
            id: user.uid,
            name: userProfile.name,
            email: userProfile.email,
            phone: userProfile.phone,
          },
          shippingOption: shippingOption,
          deliveryAddress: deliveryAddress,
        }),
      });
      
      const data = await response.json();

      if (!response.ok || !data.initPoint) {
        const errorMessage = data.error || 'Error del servidor al crear la orden.';
        
        if (response.status === 412) {
          toast({
            variant: 'destructive',
            title: 'Error de Vendedor',
            description: 'El vendedor no tiene una cuenta de Mercado Pago conectada. No se puede procesar el pago.'
          });
        } else if (response.status === 409 || response.status === 400) {
          toast({
            variant: 'destructive',
            title: 'Conflicto de Pedido',
            description: errorMessage
          });
        } else {
          throw new Error(errorMessage);
        }
        
        setIsProcessing(false);
        return;
      }
      
      router.push(data.initPoint);

    } catch (error: any) {
      console.error("Error al crear la orden:", error);
      toast({
        variant: 'destructive',
        title: 'Error al iniciar el pago',
        description: error.message || 'Hubo un problema al conectar con el servidor. Por favor, intenta de nuevo.'
      });
    } finally {
      setIsProcessing(false);
    }
  }, [user, userProfile, cartItems, sellerInfo, shippingOption, deliveryAddress, finalTotalPrice, router, toast]);
  

  // Formatear precio en pesos argentinos
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { 
      style: 'currency', 
      currency: 'ARS', 
      minimumFractionDigits: 0 
    });
  };

  const handleSheetOpenChange = useCallback((open: boolean) => {
    if (!open && isOperatingRef.current) {
        return;
    }
    setIsSheetOpen(open);
    
    if (!open) {
        setTimeout(() => {
            setView('cart');
            setIsProcessing(false);
        }, 300);
    }
  }, []);
  
  // Renderizar vista del carrito
  const renderCartView = () => {
    if (!cartItems || cartItems.length === 0) return null;
    
    return (
      <>
        <ScrollArea className="flex-1">
          <div className="flex flex-col gap-6 p-4 sm:p-6">
            {cartItems.map((item) => (
              <CartItemDisplay 
                key={getCartItemIdentifier(item)} 
                item={item}
                onOperationStart={handleOperationStart}
                onOperationEnd={handleOperationEnd}
               />
            ))}
          </div>
        </ScrollArea>
        <Separator />
        <SheetFooter className="p-4 sm:p-6 flex-col sm:flex-row sm:justify-between gap-4">
          <div className="text-lg font-semibold text-center sm:text-left">
            <span>Subtotal: </span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <Button 
            type="button"
            className="w-full sm:w-auto rounded-full" 
            onClick={() => setView('shipping')} 
            disabled={cartItems.length === 0}
          >
            Continuar
          </Button>
        </SheetFooter>
      </>
    );
  };

  // Renderizar vista de envío
  const renderShippingView = () => (
    <>
      <ScrollArea className="flex-1">
        <div className="p-4 sm:p-6">
          <h3 className="text-lg font-medium mb-4">Opciones de Entrega</h3>
          
          {/* Opciones de envío */}
          <RadioGroup 
            value={shippingOption} 
            onValueChange={(value) => setShippingOption(value as 'delivery' | 'pickup')} 
            className="gap-4"
          >
            <Label 
              htmlFor="delivery" 
              className="flex items-center gap-4 rounded-md border p-4 cursor-pointer hover:bg-accent has-[[data-state=checked]]:border-primary"
            >
              <RadioGroupItem value="delivery" id="delivery" />
              <Bike className="text-green-500" />
              <div className="flex flex-col">
                <span>Envío a domicilio</span>
                <span className="text-sm text-muted-foreground">Recibí tu pedido en tu puerta.</span>
              </div>
            </Label>
            
            <Label 
              htmlFor="pickup" 
              className="flex items-center gap-4 rounded-md border p-4 cursor-pointer hover:bg-accent has-[[data-state=checked]]:border-primary"
            >
              <RadioGroupItem value="pickup" id="pickup" />
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4 21V10.083C4 9.54807 4.19532 9.03456 4.54593 8.65345L9.6133 3.19597C10.5186 2.22234 11.967 1.63751 13.483 1.66691C16.107 1.71691 18.239 3.86491 18.273 6.48891V7H20V21H18M18 10H15V7C15 5.34315 13.6569 4 12 4C11.3333 4 11 4.33333 10 5L6 9.3V21" stroke="hsl(var(--foreground))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M18 21V11C18 10.4477 18.4477 10 19 10C19.5523 10 20 10.4477 20 11V21" stroke="hsl(var(--primary))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="hsl(var(--primary) / 0.1)"/>
                <path d="M2 21H22" stroke="hsl(var(--foreground))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M15 21V17C15 16.4477 14.5523 16 14 16H10C9.44772 16 9 16.4477 9 17V21" stroke="hsl(var(--foreground))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="hsl(var(--foreground) / 0.1)"/>
              </svg>

              <div className="flex flex-col">
                <span>Retirar en el local</span>
                <span className="text-sm text-muted-foreground">Buscá tu pedido cuando esté listo.</span>
              </div>
            </Label>
          </RadioGroup>

          {/* Campo de dirección para delivery */}
          {shippingOption === 'delivery' && (
             <div className="mt-4 space-y-2">
              <Label htmlFor="address-select">Dirección de envío</Label>
               <Select value={selectedAddressId} onValueChange={handleAddressSelectionChange}>
                <SelectTrigger id="address-select">
                  <SelectValue placeholder="Selecciona una dirección" />
                </SelectTrigger>
                <SelectContent>
                  {savedAddresses.map(addr => (
                    <SelectItem key={addr.id} value={addr.id}>
                       <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-muted-foreground"/>
                        <span>{addr.label}: {addr.street} {addr.streetNumber}</span>
                       </div>
                    </SelectItem>
                  ))}
                  <SelectItem value="new">Usar una dirección nueva</SelectItem>
                </SelectContent>
              </Select>
              
              {selectedAddressId === 'new' && (
                <Input 
                  id="address" 
                  value={deliveryAddress} 
                  onChange={(e) => setDeliveryAddress(e.target.value)} 
                  placeholder="Ej: Av. San Martín 1234"
                  className="mt-2"
                />
              )}
            </div>
          )}
          
          {/* Alerta de información para pickup */}
          {shippingOption === 'pickup' && sellerInfo?.sellerProfile && (
            <Alert className="mt-4">
              <Store className="h-4 w-4"/>
              <AlertTitle>Información de retiro</AlertTitle>
              <AlertDescription>
                La dirección ({sellerInfo.sellerProfile.address}) se te proporcionará al confirmar la compra.
              </AlertDescription>
            </Alert>
          )}

          <Separator className="my-4"/>
          
          {/* Resumen de costos */}
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Envío</span>
              <span>{formatPrice(shippingCost)}</span>
            </div>
            <div className="flex justify-between font-bold text-base">
              <span>Total</span>
              <span>{formatPrice(finalTotalPrice)}</span>
            </div>
          </div>
        </div>
      </ScrollArea>
      
      <Separator />
      
      {/* Botones de navegación */}
      <SheetFooter className="p-4 sm:p-6 flex-col-reverse sm:flex-row sm:justify-between gap-2">
        <Button 
          type="button"
          variant="ghost" 
          onClick={() => setView('cart')} 
          className="w-full sm:w-auto" 
          disabled={isProcessing}
        >
          <ArrowLeft className="mr-2"/>
          Volver
        </Button>
        
        <Button
          type="button"
          onClick={handleGoToPayment}
          disabled={
            (shippingOption === 'delivery' && deliveryAddress.trim().length < 5) || 
            isProcessing || 
            finalTotalPrice <= 0 || 
            !sellerInfo?.sellerProfile?.mp_access_token
          }
          className="w-full sm:w-auto rounded-full"
        >
          {isProcessing && <Loader2 className="mr-2 animate-spin"/>}
          {sellerInfo?.sellerProfile?.mp_access_token ? 'Ir a Pagar' : 'Vendedor no disponible'}
        </Button>
      </SheetFooter>
    </>
  );

  // Renderizar contenido según la vista actual
  const renderContent = () => {
    if (cartItems.length === 0) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center p-6">
          <ShoppingCart className="h-12 w-12 text-muted-foreground" />
          <h3 className="font-semibold text-lg">Tu carrito está vacío</h3>
          <p className="text-sm text-muted-foreground">Agrega productos para verlos aquí.</p>
        </div>
      );
    }
    
    switch (view) {
      case 'shipping':
        return renderShippingView();
      case 'cart':
      default:
        return renderCartView();
    }
  };

  return (
    <Sheet 
      open={isSheetOpen} 
      onOpenChange={handleSheetOpenChange}
      modal={true}
    >
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent 
        className="flex w-full flex-col p-0 sm:max-w-lg bg-white dark:bg-background"
        onInteractOutside={(e) => {
            if (isOperatingRef.current) {
                e.preventDefault();
            }
        }}
        onEscapeKeyDown={(e) => {
            if (isOperatingRef.current) {
                e.preventDefault();
            }
        }}
      >
        <SheetHeader className="p-4 sm:p-6 pb-0">
          <SheetTitle>
            {view === 'cart' && `Carrito (${cartItems.reduce((acc, item) => acc + item.quantity, 0)})`}
            {view === 'shipping' && 'Detalles de Entrega'}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {view === 'cart' ? 'Revisa los productos en tu carrito.' : 'Configura los detalles de envío y pago.'}
          </SheetDescription>
        </SheetHeader>
        
        {renderContent()}
      </SheetContent>
    </Sheet>
  );
}
