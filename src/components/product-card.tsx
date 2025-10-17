
"use client";

import Image from "next/image";
import type { Product, CartItem, SelectedVariant, VariantGroup, VariantOption, DayOfWeek, PublicUserProfile, UserProfile } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
} from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { ShoppingCart, Plus, Minus, Settings2, Store } from "lucide-react";
import { useState, useMemo, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "./ui/dialog";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";
import { Badge } from "./ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useToast } from "@/hooks/use-toast";
import { Timestamp } from "firebase/firestore";
import { useUser } from "@/hooks/use-user";
import { getCartItemIdentifier } from "@/lib/utils";


interface ProductCardProps {
  product: Product;
}

const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
};

// TODO: Implement VariantSelectionDialog
const VariantSelectionDialog = ({ trigger, onConfirm }: { trigger: React.ReactNode, onConfirm: (item: CartItem) => void, product: Product, baseQuantity: number }) => {
    return <DialogTrigger asChild>{trigger}</DialogTrigger>
}


export function ProductCard({ product }: ProductCardProps) {
  const { user } = useUser();
  const { addToCart, updateQuantity, cartItems } = useCart();
  const { toast } = useToast();
  const [isStoreOpen, setIsStoreOpen] = useState(true);

  const hasVariants = product.variants && product.variants.length > 0;
  
  // A simple identifier for items without variants
  const simpleCartItemIdentifier = getCartItemIdentifier({
    productId: product.id,
    sellerId: product.sellerId,
    selected_variants: [],
    // Dummy values for type compliance
    productName: '',
    quantity: 0,
    basePrice: 0,
    totalPrice: 0
  });

  const cartItem = cartItems.find(item => getCartItemIdentifier(item) === simpleCartItemIdentifier);
  const quantity = cartItem?.quantity || 0;

  useEffect(() => {
    const checkStoreStatus = () => {
        const sellerProfile = product.seller?.sellerProfile;
        if (!sellerProfile) {
          setIsStoreOpen(false);
          return;
        }

        if (sellerProfile.manualStatus === 'closed') {
          setIsStoreOpen(false);
          return;
        }
        
        if (sellerProfile.manualStatus === 'open') {
            if (sellerProfile.temporaryCloseUntil && sellerProfile.temporaryCloseUntil.toDate().getTime() > Date.now()) {
                setIsStoreOpen(false);
                return;
            }
            setIsStoreOpen(true);
            return;
        }
        
        if (!sellerProfile.workingDays || !sellerProfile.shifts) {
            setIsStoreOpen(false);
            return;
        }

        if (sellerProfile.temporaryCloseUntil && sellerProfile.temporaryCloseUntil.toDate().getTime() > Date.now()) {
            setIsStoreOpen(false);
            return;
        }

        const now = new Date();
        const dayNames: DayOfWeek[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const currentDayName = dayNames[now.getDay()];
        
        if (!sellerProfile.workingDays?.includes(currentDayName)) {
            setIsStoreOpen(false);
            return;
        }

        const timeToMinutes = (time: string) => {
            const [hours, minutes] = time.split(':').map(Number);
            return hours * 60 + minutes;
        };

        const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();

        const isOpenInShift = sellerProfile.shifts?.some(shift => {
            if (shift.day !== currentDayName) return false;

            const openingTime = timeToMinutes(shift.opening);
            const closingTime = timeToMinutes(shift.closing);
            
            if (closingTime < openingTime) {
                return currentTimeInMinutes >= openingTime || currentTimeInMinutes < closingTime;
            }

            return currentTimeInMinutes >= openingTime && currentTimeInMinutes < closingTime;
        });

        setIsStoreOpen(!!isOpenInShift);
    };

    checkStoreStatus();
    const interval = setInterval(checkStoreStatus, 60000);
    return () => clearInterval(interval);
  }, [product.seller]);

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!product.sellerId) return;

    if (quantity === 0) {
      addToCart({
        productId: product.id,
        productName: product.name,
        quantity: 1,
        basePrice: product.basePrice,
        totalPrice: product.basePrice,
        selected_variants: [],
        sellerId: product.sellerId,
      });
    } else {
      updateQuantity(simpleCartItemIdentifier, quantity + 1);
    }
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
      if (quantity > 0 && cartItem) {
          updateQuantity(simpleCartItemIdentifier, quantity - 1);
      }
  };

  const handleAddToCart = useCallback((item: CartItem) => {
      addToCart(item);
  }, [addToCart]);
  
  const isOwnProduct = user?.uid === product.sellerId;
  const hasStock = product.stock > 0;
  const canPurchase = hasStock && isStoreOpen && !isOwnProduct;

  return (
    <Card className="bg-card border-border rounded-lg p-3 hover:border-primary/50 transition-colors">
        <div className="flex gap-3 items-center">
            {/* IMAGEN CON BADGES Y BOTÓN */}
            <div className="relative w-20 h-20 flex-shrink-0">
                <Image
                    src={product.images[0]}
                    alt={product.name}
                    width={80}
                    height={80}
                    className="w-full h-full object-cover rounded-lg"
                />
                
                <div className="absolute bottom-1 left-1 w-6 h-6 bg-black/80 rounded flex items-center justify-center">
                    <span className="text-xs font-bold text-white">
                    {product.name.charAt(0).toUpperCase()}
                    </span>
                </div>
                
                {canPurchase && (
                    <button
                        onClick={hasVariants ? undefined : handleIncrement}
                        disabled={!canPurchase || hasVariants}
                        className="absolute bottom-1 right-1 w-7 h-7 bg-primary hover:bg-primary/90 rounded-full flex items-center justify-center shadow-md transition-all z-10"
                        aria-label="Agregar al carrito"
                    >
                    {hasVariants ? (
                        <VariantSelectionDialog
                        product={product}
                        baseQuantity={quantity || 1}
                        onConfirm={handleAddToCart}
                        trigger={<Settings2 className="w-3.5 h-3.5 text-white" />}
                        />
                    ) : (
                        <ShoppingCart className="w-3.5 h-3.5 text-white" />
                    )}
                    </button>
                )}
            </div>

            {/* INFORMACIÓN */}
            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                <Link href={`/vendedor/${product.sellerId}/producto/${product.id}`} className="w-fit">
                    <h3 className="text-sm font-semibold text-foreground line-clamp-1 hover:underline">
                    {product.name}
                    </h3>
                </Link>
                
                <div className="flex items-center gap-1">
                    <Store className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                    <Link 
                    href={`/vendedor/${product.seller.id}`}
                    className="text-xs font-medium text-primary hover:underline truncate"
                    onClick={(e) => e.stopPropagation()}
                    >
                    {product.seller.sellerProfile?.storeName || product.seller.name}
                    </Link>
                </div>
                
                <div className="flex items-center justify-between mt-1">
                    <span className="text-base font-bold text-foreground whitespace-nowrap">
                    {formatPrice(product.basePrice)}
                    </span>
                    
                    {canPurchase ? (
                        hasVariants ? null : ( // No mostrar controles si hay variantes, el botón de config lo maneja
                          <div className="flex items-center gap-1.5">
                              <Button
                                  onClick={handleDecrement}
                                  disabled={quantity === 0}
                                  variant="outline"
                                  size="icon"
                                  className="w-6 h-6 rounded-full bg-muted/50 border-border/50 hover:bg-muted"
                                  aria-label="Disminuir cantidad"
                              >
                                  <Minus className="w-3 h-3" />
                              </Button>
                              
                              <span className="w-5 text-center text-sm font-bold tabular-nums">
                                  {quantity}
                              </span>
                              
                              <Button
                                  onClick={handleIncrement}
                                  disabled={quantity >= product.stock}
                                  variant="outline"
                                  size="icon"
                                  className="w-6 h-6 rounded-full bg-muted/50 border-border/50 hover:bg-muted"
                                  aria-label="Aumentar cantidad"
                              >
                                  <Plus className="w-3 h-3" />
                              </Button>
                          </div>
                        )
                    ) : (
                    <div className="flex flex-col gap-1 items-end">
                        {isOwnProduct && <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full">Es tu producto</Badge>}
                        {!hasStock && <Badge variant="destructive" className="text-[10px] px-2 py-0.5 rounded-full">Agotado</Badge>}
                        {hasStock && !isStoreOpen && !isOwnProduct && <Badge variant="secondary" className="text-[10px] px-2 py-0.5 rounded-full">Cerrado</Badge>}
                    </div>
                    )}
                </div>
            </div>
        </div>
    </Card>
  );
}