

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
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Trash2, Truck, Store, ArrowLeft, Loader2, ShoppingCart, Plus, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";
import { useState, useMemo, useEffect, useCallback } from "react";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Label } from "./ui/label";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { useSellers } from "@/hooks/use-sellers";
import type { Seller, OrderItem, Product, CartItem, OrderItemForApi, UserProfile } from "@/types";
import { useProducts } from "@/hooks/use-products";
import { useRouter } from "next/navigation";
import { CartItemDisplay } from "./cart-item-display";
import { getCartItemIdentifier } from "@/lib/utils";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";


type CartView = 'cart' | 'shipping' | 'payment';

export function CartSheet({ children }: { children: ReactNode }) {
  const { cartItems, totalPrice: subtotal } = useCart();
  const { getSellerById } = useSellers();
  const { user } = useUser();
  const { toast } = useToast();
  const { getProductById } = useProducts();
  const router = useRouter();

  const [view, setView] = useState<CartView>('cart');
  const [shippingOption, setShippingOption] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [sellerInfo, setSellerInfo] = useState<Seller | null>(null);

  useEffect(() => {
    const fetchSellerInfo = async () => {
      if (!cartItems || cartItems.length === 0) {
        setSellerInfo(null);
        return;
      };
      const firstItem = cartItems[0];
      const product = await getProductById(firstItem.productId);
      if (!product) {
        setSellerInfo(null);
        return;
      }
      const seller = await getSellerById(product.seller.id);
      setSellerInfo(seller);
    }
    fetchSellerInfo();
  }, [cartItems, getSellerById, getProductById]);

  
  const shippingCost = useMemo(() => {
    if (shippingOption === 'delivery' && sellerInfo?.shippingPrice) {
      return sellerInfo.shippingPrice;
    }
    return 0;
  }, [shippingOption, sellerInfo]);

  const finalTotalPrice = useMemo(() => {
    return subtotal + shippingCost;
  }, [subtotal, shippingCost]);

  const handleGoToPayment = useCallback(async () => {
    if (!user || cartItems.length === 0 || !sellerInfo) {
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
      const buyerProfileRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(buyerProfileRef);
      const buyerInfo = docSnap.exists() ? docSnap.data() as UserProfile : null;
      
      const orderItemsForApi: OrderItemForApi[] = cartItems.map(item => ({
        id: item.productId,
        name: item.productName,
        quantity: item.quantity,
        price: item.basePrice,
        variants: item.selected_variants,
      }));

      const response = await fetch('/api/mercadopago/create-preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: orderItemsForApi,
          sellerId: sellerInfo.id,
          buyer: {
            id: user.uid,
            name: user.displayName || 'Comprador',
            email: user.email!,
            phone: buyerInfo?.phone,
          },
          shippingOption,
          deliveryAddress: shippingOption === 'delivery' ? deliveryAddress : undefined,
        }),
      });
      
      const data = await response.json();

      if (!response.ok || !data.init_point) {
        const errorMessage = data.message || 'Error del servidor al crear la preferencia.';
         if (response.status === 412) { // Precondition Failed
            toast({
                variant: 'destructive',
                title: 'Error de Vendedor',
                description: 'El vendedor no tiene una cuenta de Mercado Pago conectada. No se puede procesar el pago.'
            });
         } else if (response.status === 409) { // Conflict
             toast({
                variant: 'destructive',
                title: 'Conflicto de Pedido',
                description: errorMessage
             })
         } else {
            throw new Error(errorMessage);
         }
         setIsProcessing(false);
         return;
      }
      
      router.push(data.init_point);

    } catch (error: any) {
        console.error("Error creating Mercado Pago preference:", error);
        toast({
            variant: 'destructive',
            title: 'Error al iniciar el pago',
            description: error.message || 'Hubo un problema al conectar con Mercado Pago. Por favor, intenta de nuevo.'
        });
    } finally {
        setIsProcessing(false);
    }
  }, [user, cartItems, sellerInfo, shippingOption, deliveryAddress, finalTotalPrice, router, toast]);
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };

  const handleSheetOpenChange = (open: boolean) => {
    setIsSheetOpen(open);
    if (!open) {
      setTimeout(() => {
        setView('cart');
        setIsProcessing(false);
      }, 300);
    }
  }
  
  const renderCartView = () => {
     if (!cartItems || cartItems.length === 0) return null;
     
     return (
     <>
        <ScrollArea className="flex-1">
            <div className="flex flex-col gap-6 p-4 sm:p-6">
              {cartItems.map((item) => (
                <CartItemDisplay key={getCartItemIdentifier(item)} item={item} />
              ))}
            </div>
        </ScrollArea>
        <Separator />
        <SheetFooter className="p-4 sm:p-6 flex-col sm:flex-row sm:justify-between gap-4">
            <div className="text-lg font-semibold text-center sm:text-left">
                <span>Subtotal: </span>
                <span>{formatPrice(subtotal)}</span>
            </div>
            <Button className="w-full sm:w-auto" onClick={() => setView('shipping')} disabled={cartItems.length === 0}>
                Continuar
            </Button>
        </SheetFooter>
    </>
  )};

  const renderShippingView = () => (
    <>
      <ScrollArea className="flex-1">
        <div className="p-4 sm:p-6">
            <h3 className="text-lg font-medium mb-4">Opciones de Entrega</h3>
            <RadioGroup value={shippingOption} onValueChange={(value) => setShippingOption(value as 'delivery' | 'pickup')} className="gap-4">
                <Label htmlFor="delivery" className="flex items-center gap-4 rounded-md border p-4 cursor-pointer hover:bg-accent has-[[data-state=checked]]:border-primary">
                    <RadioGroupItem value="delivery" id="delivery" />
                    <Truck />
                    <div className="flex flex-col">
                        <span>Envío a domicilio</span>
                        <span className="text-sm text-muted-foreground">Recibí tu pedido en tu puerta.</span>
                    </div>
                </Label>
                 <Label htmlFor="pickup" className="flex items-center gap-4 rounded-md border p-4 cursor-pointer hover:bg-accent has-[[data-state=checked]]:border-primary">
                    <RadioGroupItem value="pickup" id="pickup" />
                    <Store />
                    <div className="flex flex-col">
                        <span>Retirar en el local</span>
                        <span className="text-sm text-muted-foreground">Buscá tu pedido cuando esté listo.</span>
                    </div>
                </Label>
            </RadioGroup>

            {shippingOption === 'delivery' && (
                <div className="mt-4">
                    <Label htmlFor="address">Dirección de envío</Label>
                    <Input id="address" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Ej: Av. San Martín 1234" />
                </div>
            )}
             {shippingOption === 'pickup' && sellerInfo && (
                <Alert className="mt-4">
                    <Store className="h-4 w-4"/>
                    <AlertTitle>Información de retiro</AlertTitle>
                    <AlertDescription>
                        La dirección ({sellerInfo.address}) se te proporcionará al confirmar la compra.
                    </AlertDescription>
                </Alert>
            )}

            <Separator className="my-4"/>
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
      <SheetFooter className="p-4 sm:p-6 flex-col-reverse sm:flex-row sm:justify-between gap-2">
          <Button variant="ghost" onClick={() => setView('cart')} className="w-full sm:w-auto" disabled={isProcessing}>
              <ArrowLeft className="mr-2"/>
              Volver
          </Button>
           <Button
            onClick={handleGoToPayment}
            disabled={(shippingOption === 'delivery' && deliveryAddress.trim().length < 5) || isProcessing || finalTotalPrice <= 0 || !sellerInfo?.mp_access_token}
            className="w-full sm:w-auto"
          >
              {isProcessing && <Loader2 className="mr-2 animate-spin"/>}
              {sellerInfo?.mp_access_token ? 'Ir a Pagar' : 'Vendedor no disponible'}
          </Button>
      </SheetFooter>
    </>
  );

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
  }

  return (
    <Sheet open={isSheetOpen} onOpenChange={handleSheetOpenChange}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="flex w-full flex-col p-0 sm:max-w-lg">
        <SheetHeader className="p-4 sm:p-6 pb-0">
          <SheetTitle>
            {view === 'cart' && `Carrito (${cartItems.reduce((acc, item) => acc + item.quantity, 0)})`}
            {view === 'shipping' && 'Detalles de Entrega'}
          </SheetTitle>
        </SheetHeader>
        
        {renderContent()}
      </SheetContent>
    </Sheet>
  );
}

    
