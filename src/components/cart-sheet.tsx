
"use client";

import Image from "next/image";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { useOrders } from "@/hooks/use-orders";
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
import { Trash2, Truck, Store, ArrowLeft, PartyPopper, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";
import { useState, useMemo } from "react";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Label } from "./ui/label";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import Link from "next/link";
import { useSellers } from "@/hooks/use-sellers";
import type { Seller } from "@/types";
import { useBuyers } from "@/hooks/use-buyers";
import { useRouter } from "next/navigation";

type CartView = 'cart' | 'shipping' | 'confirmation';

export function CartSheet({ children }: { children: ReactNode }) {
  const { cartItems, removeFromCart, updateQuantity, cartCount, totalPrice: subtotal, clearCart, decreaseStock } = useCart();
  const { getSellerById } = useSellers();
  const { getBuyerById } = useBuyers();
  const { addOrder } = useOrders();
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [view, setView] = useState<CartView>('cart');
  const [shippingOption, setShippingOption] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const getSellerInfo = (): Seller | null => {
    if (!cartItems || cartItems.length === 0) return null;
    const sellerId = cartItems[0].seller.id;
    return getSellerById(sellerId);
  }

  const sellerInfo = useMemo(() => getSellerInfo(), [cartItems, getSellerById]);
  
  const shippingCost = useMemo(() => {
    if (shippingOption === 'delivery' && sellerInfo?.shippingPrice) {
      return sellerInfo.shippingPrice;
    }
    return 0;
  }, [shippingOption, sellerInfo]);

  const finalTotalPrice = useMemo(() => {
    return subtotal + shippingCost;
  }, [subtotal, shippingCost]);

  const handleCheckout = async () => {
    if (!user || cartItems.length === 0) {
        toast({
            variant: 'destructive',
            title: "Error",
            description: "No se puede procesar el pedido."
        });
        return;
    }
    setIsProcessing(true);
    const buyerInfo = getBuyerById(user.uid);
    
    // 1. Create order in 'pending' state
    const orderId = new Date().getTime().toString();
    addOrder({
      id: orderId,
      buyer: {
        id: user.uid,
        name: user.displayName || user.email || 'Comprador Anónimo',
        email: user.email || 'No disponible',
        phone: buyerInfo?.phone || ''
      },
      sellerId: cartItems[0].seller.id,
      items: cartItems,
      totalPrice: finalTotalPrice,
      shippingOption: shippingOption,
      deliveryAddress: shippingOption === 'delivery' ? deliveryAddress : null,
      status: 'pendiente',
      paymentStatus: 'pending'
    });
    
    try {
      // 2. Create Mercado Pago preference
      const response = await fetch('/api/mercadopago/create-preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderId,
          title: `Pedido en SaborLocal a ${sellerInfo?.name}`,
          price: finalTotalPrice,
          payerEmail: user.email,
        }),
      });

      const preference = await response.json();

      if (preference.init_point) {
        // 3. Redirect user to Mercado Pago
        router.push(preference.init_point);
      } else {
        throw new Error('No se pudo obtener el link de pago.');
      }
    } catch (error) {
        console.error("Error creating Mercado Pago preference:", error);
        toast({
            variant: 'destructive',
            title: 'Error al procesar el pago',
            description: 'Hubo un problema al conectar con Mercado Pago. Por favor, intenta de nuevo.'
        });
        // Here you might want to revert the order or mark it as failed
    } finally {
        setIsProcessing(false);
    }
  }
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };

  const handleSheetOpenChange = (open: boolean) => {
    setIsSheetOpen(open);
    if (!open && view === 'confirmation') {
      setTimeout(() => setView('cart'), 300);
    }
  }

  const renderCartView = () => (
     <>
        <ScrollArea className="flex-1">
            <div className="flex flex-col gap-6 p-4 sm:p-6">
            {cartItems.map((item) => (
            <div key={item.id} className="flex items-center space-x-4">
                <div className="relative h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0 overflow-hidden rounded-md">
                <Image
                    src={item.images[0]}
                    alt={item.name}
                    fill
                    className="object-cover"
                    data-ai-hint={item.dataAiHint}
                />
                </div>
                <div className="flex flex-1 flex-col gap-1 self-start">
                <span className="font-medium line-clamp-1">{item.name}</span>
                <span className="text-sm text-muted-foreground">{formatPrice(item.price)}</span>
                <div className="flex items-center space-x-2">
                    <Input
                        type="number"
                        min="1"
                        max={item.stock}
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.id, Number(e.target.value))}
                        className="h-8 w-16"
                    />
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => removeFromCart(item.id)}>
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Remove</span>
                    </Button>
                </div>
                </div>
            </div>
            ))}
            </div>
        </ScrollArea>
        <Separator />
        <SheetFooter className="p-4 sm:p-6 flex-col sm:flex-row sm:justify-between gap-4">
            <div className="text-lg font-semibold text-center sm:text-left">
                <span>Total: </span>
                <span>{formatPrice(subtotal)}</span>
            </div>
            <Button className="w-full sm:w-auto" onClick={() => setView('shipping')} disabled={cartItems.length === 0}>
                Continuar
            </Button>
        </SheetFooter>
    </>
  );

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
             {shippingOption === 'pickup' && (
                <Alert className="mt-4">
                    <Store className="h-4 w-4"/>
                    <AlertTitle>Información de retiro</AlertTitle>
                    <AlertDescription>
                        La dirección se te proporcionará al confirmar la compra.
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
            onClick={handleCheckout}
            disabled={(shippingOption === 'delivery' && deliveryAddress.trim().length < 5) || isProcessing}
            className="w-full sm:w-auto"
          >
              {isProcessing && <Loader2 className="mr-2 animate-spin"/>}
              Ir a Pagar
          </Button>
      </SheetFooter>
    </>
  );

  const renderConfirmationView = () => {
    return (
        <>
            <div className="p-4 sm:p-6 flex-1 flex flex-col items-center justify-center text-center">
                <PartyPopper className="h-16 w-16 text-primary mb-4" />
                <h3 className="text-2xl font-bold mb-2">¡Gracias!</h3>
                <p className="text-muted-foreground mb-6">Tu pedido ha sido confirmado.</p>
                
                {shippingOption === 'delivery' ? (
                    <Alert>
                        <Truck className="h-4 w-4"/>
                        <AlertTitle>Envío a domicilio</AlertTitle>
                        <AlertDescription>
                            Tu pedido será enviado a: <br />
                            <span className="font-medium">{deliveryAddress}</span>
                        </AlertDescription>
                    </Alert>
                ) : (
                    <Alert>
                        <Store className="h-4 w-4"/>
                        <AlertTitle>Retiro en local</AlertTitle>
                        <AlertDescription>
                            Puedes retirar tu pedido en: <br />
                            <span className="font-medium">{sellerInfo?.address ?? 'Dirección no disponible'}</span>
                            <br />
                            Teléfono de contacto: <br />
                            <span className="font-medium">{sellerInfo?.phone ?? 'No disponible'}</span>
                        </AlertDescription>
                    </Alert>
                )}
                <p className="text-xs text-muted-foreground mt-4">
                    El vendedor coordinará contigo.
                </p>
                 <Link href="/dashboard/comprador" className="mt-4">
                    <Button variant="outline" onClick={() => setIsSheetOpen(false)} className="w-full">
                        Ver mis pedidos
                    </Button>
                </Link>
            </div>
            <Separator />
            <SheetFooter className="p-4 sm:p-6">
                <Button className="w-full" onClick={() => {
                    setIsSheetOpen(false);
                }}>
                    Cerrar
                </Button>
            </SheetFooter>
        </>
    )
  }

  const renderContent = () => {
    if (cartCount === 0 && view !== 'confirmation') {
         return (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center p-6">
            <div className="text-5xl">🛒</div>
            <h3 className="font-semibold">Tu carrito está vacío</h3>
            <p className="text-sm text-muted-foreground">Agrega productos para verlos aquí.</p>
          </div>
        );
    }
    
    switch (view) {
        case 'shipping':
            return renderShippingView();
        case 'confirmation':
            // Confirmation view is no longer needed here, as user is redirected.
            // But we keep it for now in case of direct access.
            return renderConfirmationView();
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
            {view === 'cart' && `Carrito (${cartCount})`}
            {view === 'shipping' && 'Detalles de Entrega'}
            {view === 'confirmation' && 'Pedido Confirmado'}
          </SheetTitle>
        </SheetHeader>
        
        {renderContent()}
      </SheetContent>
    </Sheet>
  );
}

    