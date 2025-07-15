
"use client";

import Image from "next/image";
import { useCart } from "@/hooks/use-cart";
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
import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";

export function CartSheet({ children }: { children: ReactNode }) {
  const { cartItems, removeFromCart, updateQuantity, cartCount, totalPrice, decreaseStock } = useCart();
  const { toast } = useToast();

  const handleCheckout = () => {
    cartItems.forEach(item => {
        decreaseStock(item.id, item.quantity);
    });
    toast({
        title: "¡Gracias por tu compra!",
        description: "Hemos procesado tu pedido. El vendedor se pondrá en contacto contigo."
    });
    // Here we would typically integrate with a payment gateway.
    // For now, we'll just clear the cart and simulate a successful purchase.
    // The cart context should handle clearing the cart.
  }
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };

  return (
    <Sheet>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="flex w-full flex-col pr-0 sm:max-w-lg">
        <SheetHeader className="px-6">
          <SheetTitle>Carrito ({cartCount})</SheetTitle>
        </SheetHeader>
        <Separator />
        {cartCount > 0 ? (
          <>
            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-6 p-6">
              {cartItems.map((item) => (
                <div key={item.id} className="flex items-center space-x-4">
                  <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md">
                    <Image
                      src={item.image}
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
            <SheetFooter className="p-6 sm:justify-between">
                <div className="text-lg font-semibold">
                    <span>Total: </span>
                    <span>{formatPrice(totalPrice)}</span>
                </div>
                <Button className="w-full sm:w-auto" onClick={handleCheckout}>
                    Pagar con Mercado Pago
                </Button>
            </SheetFooter>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <div className="text-5xl">🛒</div>
            <h3 className="font-semibold">Tu carrito está vacío</h3>
            <p className="text-sm text-muted-foreground">Agrega productos para verlos aquí.</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
