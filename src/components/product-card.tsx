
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
const VariantSelectionDialog = ({ trigger, onConfirm, product, baseQuantity }: { trigger: React.ReactNode, onConfirm: (item: CartItem) => void, product: Product, baseQuantity: number }) => {
    return <DialogTrigger asChild>{trigger}</DialogTrigger>
}


export function ProductCard({ product }: ProductCardProps) {
  const { user } = useUser();
  const { addToCart } = useCart();
  const { toast } = useToast();
  const [isStoreOpen, setIsStoreOpen] = useState(true);
  const [localQuantity, setLocalQuantity] = useState(1);

  const hasVariants = product.variants && product.variants.length > 0;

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

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!product.sellerId) return;

    addToCart({
      productId: product.id,
      productName: product.name,
      quantity: localQuantity,
      basePrice: product.basePrice,
      totalPrice: product.basePrice * localQuantity,
      selected_variants: [],
      sellerId: product.sellerId,
    });
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (localQuantity < product.stock) {
      setLocalQuantity(prev => prev + 1);
    }
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (localQuantity > 1) {
      setLocalQuantity(prev => prev - 1);
    }
  };
  
  const isOwnProduct = user?.uid === product.sellerId;
  const hasStock = product.stock > 0;
  const canPurchase = hasStock && isStoreOpen && !isOwnProduct;

  return (
    <Card className="bg-white dark:bg-neutral-card border-gray-200 dark:border-neutral-border rounded-lg p-3 hover:border-primary/50 transition-colors text-gray-900 dark:text-white">
      <div className="flex gap-3 items-center">
        <div className="relative w-20 h-20 flex-shrink-0">
          <Image
            src={product.images[0]}
            alt={product.name}
            width={80}
            height={80}
            className="w-full h-full object-cover rounded-lg"
          />
           {canPurchase && !hasVariants && (
                <Button 
                    onClick={handleAddToCart}
                    variant="outline"
                    size="icon" 
                    className="absolute bottom-1 right-1 w-7 h-7 rounded-full border-gray-300 dark:border-neutral-border/50 bg-black/50 backdrop-blur-sm text-white"
                    aria-label="Agregar al carrito"
                >
                    <ShoppingCart className="w-4 h-4" />
                </Button>
            )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <Link href={`/vendedor/${product.sellerId}/producto/${product.id}`}>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white line-clamp-1 hover:underline">
              {product.name}
            </h3>
          </Link>
          
          <div className="flex items-center gap-1">
            <Store className="w-3 h-3 text-gray-500 dark:text-neutral-text flex-shrink-0" />
            <Link 
              href={`/vendedor/${product.seller.id}`}
              className="text-xs font-medium text-primary hover:underline truncate"
              onClick={(e) => e.stopPropagation()}
            >
              {product.seller.sellerProfile?.storeName || product.seller.name}
            </Link>
          </div>
          
          <div className="flex items-center justify-between gap-3 mt-1">
            <span className="text-base font-bold text-gray-900 dark:text-white whitespace-nowrap">
              {formatPrice(product.basePrice)}
            </span>
            
            {canPurchase ? (
              <div className="flex items-center gap-2">
                {!hasVariants ? (
                  <>
                    <div className="flex items-center gap-0.5 bg-gray-100 dark:bg-neutral-dark/50 rounded-full border border-gray-200 dark:border-neutral-border/50">
                      <Button
                        onClick={handleDecrement}
                        disabled={localQuantity <= 1}
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 rounded-full text-gray-900 dark:text-white"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      
                      <span className="w-4 text-center text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                        {localQuantity}
                      </span>
                      
                      <Button
                        onClick={handleIncrement}
                        disabled={localQuantity >= product.stock}
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 rounded-full text-gray-900 dark:text-white"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </>
                ) : (
                   <Dialog>
                    <VariantSelectionDialog
                      product={product}
                      baseQuantity={1}
                      onConfirm={addToCart}
                      trigger={
                         <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 bg-gray-100 dark:bg-neutral-dark border-gray-200 dark:border-neutral-border text-gray-900 dark:text-white"
                          >
                             <Settings2 className="w-3.5 h-3.5 mr-1.5" />
                            <span className="text-xs">Opciones</span>
                        </Button>
                      }
                    />
                  </Dialog>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1 items-end">
                {isOwnProduct && <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full border-gray-300 dark:border-neutral-border text-gray-500 dark:text-neutral-text">Es tu producto</Badge>}
                {!hasStock && <Badge variant="destructive" className="text-[10px] px-2 py-0.5 rounded-full">Agotado</Badge>}
                {hasStock && !isStoreOpen && !isOwnProduct && <Badge variant="secondary" className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-neutral-card border-gray-200 dark:border-neutral-border text-gray-600 dark:text-neutral-text">Cerrado</Badge>}
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
