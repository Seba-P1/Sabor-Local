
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
import { Trash2, Truck, Store, ArrowLeft, Loader2, ShoppingCart, Plus, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";
import { useState, useMemo, useEffect } from "react";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Label } from "./ui/label";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { useSellers } from "@/hooks/use-sellers";
import type { Seller, OrderItem, Product, CartItem } from "@/types";
import { useBuyers } from "@/hooks/use-buyers";
import { useProducts } from "@/hooks/use-products";
import { useRouter } from "next/navigation";


type CartView = 'cart' | 'shipping' | 'payment';

const getCartItemIdentifier = (item: CartItem): string => {
    const flavorsId = item.selected_flavors
        .map(f => `${f.name}x${f.quantity}`)
        .sort()
        .join(',');
    return `${item.productId}::${item.quantity}::${flavorsId}`;
}

export function CartSheet({ children }: { children: ReactNode }) {
  const { cartItems, removeFromCart, updateQuantity, cartCount, totalPrice: subtotal } = useCart();
  const { getSellerById } = useSellers();
  const { getBuyerById } = useBuyers();
  const { addOrder } = useOrders();
  const { user } = useAuth();
  const { toast } = useToast();
  const { getProductById } = useProducts();
  const router = useRouter();

  const [view, setView] = useState<CartView>('cart');
  const [shippingOption, setShippingOption] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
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

  const handleGoToPayment = async () => {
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
      const newOrderId = `order_${new Date().getTime()}`;
      setOrderId(newOrderId);
      
      const orderItemsForApi: Omit<OrderItem, 'price'>[] = cartItems.map(item => ({
        id: item.productId,
        name: item.productName,
        quantity: item.quantity,
        flavors: item.selected_flavors,
        units_per_product: item.units_per_product,
      }));


      const response = await fetch('/api/mercadopago/create-preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: newOrderId,
          items: orderItemsForApi,
          sellerId: sellerInfo.id,
          shippingCost: shippingCost,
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

      const buyerInfo = await getBuyerById(user.uid);
      
      const orderItems: OrderItem[] = cartItems.map(item => ({
        id: item.productId,
        name: item.productName,
        quantity: item.quantity,
        price: item.basePrice,
        flavors: item.selected_flavors,
        units_per_product: item.units_per_product,
      }));

      await addOrder({
        id: newOrderId,
        buyer: {
          id: user.uid,
          name: user.displayName || user.email || 'Comprador Anónimo',
          email: user.email || 'No disponible',
          phone: buyerInfo?.phone || ''
        },
        sellerId: sellerInfo.id,
        items: orderItems,
        totalPrice: finalTotalPrice,
        shippingOption: shippingOption,
        deliveryAddress: shippingOption === 'delivery' ? deliveryAddress : null,
        status: 'pendiente',
        paymentStatus: 'pending'
      });
      
      router.push(data.init_point);

    } catch (error: any) {
        console.error("Error creating Mercado Pago preference:", error);
        toast({
            variant: 'destructive',
            title: 'Error al iniciar el pago',
            description: error.message || 'Hubo un problema al conectar con Mercado Pago. Por favor, intenta de nuevo.'
        });
    } finally {
        // No resetear 'isProcessing' aquí porque el usuario será redirigido
    }
  }
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };

  const handleSheetOpenChange = (open: boolean) => {
    setIsSheetOpen(open);
    if (!open) {
      setTimeout(() => {
        setView('cart');
        setOrderId(null);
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
            {cartItems.map((item) => {
              const [product, setProduct] = useState<Product | null>(null);
              
              useEffect(() => {
                const fetchProduct = async () => {
                  const p = await getProductById(item.productId);
                  setProduct(p);
                }
                fetchProduct();
              }, [item.productId, getProductById]);

              if (!product) return null; // or a skeleton loader
              const itemIdentifier = getCartItemIdentifier(item);
            return (
              <div key={itemIdentifier} className="flex items-start space-x-4">
                  <div className="relative h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0 overflow-hidden rounded-md">
                  <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      className="object-cover"
                      data-ai-hint={product.dataAiHint}
                  />
                  </div>
                  <div className="flex flex-1 flex-col gap-1 self-start">
                    <span className="font-medium line-clamp-1">{product.name}</span>
                    
                    {item.selected_flavors.length > 0 && (
                        <ul className="text-xs text-muted-foreground list-disc pl-4 mt-1">
                            {item.selected_flavors.map(f => (
                                <li key={f.name}>{f.quantity}x {f.name}</li>
                            ))}
                        </ul>
                    )}

                    <div className="flex items-center space-x-2 mt-2">
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(itemIdentifier, item.quantity - 1)}>
                                <Minus className="h-3 w-3" />
                            </Button>
                            <span className="font-bold text-base">{item.quantity}</span>
                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(itemIdentifier, item.quantity + 1)}>
                                <Plus className="h-3 w-3" />
                            </Button>
                        </div>
                        <span className="font-semibold flex-grow text-right">{formatPrice(item.totalPrice)}</span>
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => removeFromCart(itemIdentifier)}>
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Remove</span>
                        </Button>
                    </div>
                  </div>
              </div>
            )})}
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
    if (cartCount === 0) {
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
            {view === 'cart' && `Carrito (${cartCount})`}
            {view === 'shipping' && 'Detalles de Entrega'}
          </SheetTitle>
        </SheetHeader>
        
        {renderContent()}
      </SheetContent>
    </Sheet>
  );
}
