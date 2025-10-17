
"use client";

import Image from "next/image";
import type { Product, CartItem, SelectedVariant, VariantGroup, VariantOption, DayOfWeek, PublicUserProfile, UserProfile } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
} from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { ShoppingCart, Plus, Minus, ChefHat, Settings2, Timer, Ban, Store, Eye } from "lucide-react";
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


interface ProductCardProps {
  product: Product;
}

const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
};


export function ProductCard({ product }: ProductCardProps) {
  const { user } = useUser();
  const { addToCart, updateQuantity, cartItems } = useCart();
  const { toast } = useToast();

  const cartItem = cartItems.find(item => item.productId === product.id);
  const quantity = cartItem?.quantity || 0;
  
  const [isStoreOpen, setIsStoreOpen] = useState(true);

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

  const handleIncrement = () => {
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
      updateQuantity(product.id, quantity + 1);
    }
  };

  const handleDecrement = () => {
      if (quantity > 0) {
          updateQuantity(product.id, quantity - 1);
      }
  };
  
  const isOwnProduct = user?.uid === product.sellerId;
  const hasStock = product.stock > 0;
  const canPurchase = hasStock && isStoreOpen && !isOwnProduct;


  return (
    <Card className="bg-card border-border rounded-lg p-3">
        <div className="flex gap-3">
            {/* IMAGEN - Izquierda */}
            <div className="relative w-24 h-24 flex-shrink-0">
                <Image
                    src={product.images[0]}
                    alt={product.name}
                    width={96}
                    height={96}
                    className="w-full h-full object-cover rounded-lg"
                />
                 {/* Badge con inicial */}
                <div className="absolute bottom-1 left-1 w-7 h-7 bg-black/80 rounded flex items-center justify-center">
                    <span className="text-white text-xs font-bold">
                    {product.name.charAt(0).toUpperCase()}
                    </span>
                </div>
            </div>

            {/* INFORMACIÓN - Derecha */}
            <div className="flex-1 flex flex-col justify-between min-w-0">
                 <div>
                    <h3 className="text-base font-bold text-foreground line-clamp-1 mb-0.5">
                        {product.name}
                    </h3>
                    
                    <p className="text-xs text-muted-foreground line-clamp-1 mb-1">
                        {product.description}
                    </p>
                    
                    <Link 
                        href={`/vendedor/${product.sellerId}`}
                        className="flex items-center gap-1 mb-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Store className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs font-medium text-primary hover:underline line-clamp-1">
                        {product.seller.sellerProfile?.storeName || product.seller.name}
                        </span>
                    </Link>
                </div>
                
                <div className="flex items-center justify-between w-full">
                    <span className="text-lg font-bold text-foreground">
                        {formatPrice(product.basePrice)}
                    </span>
                    
                     <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            className="w-6 h-6 bg-muted border-border rounded hover:bg-muted/80"
                            onClick={(e) => { e.stopPropagation(); handleDecrement(); }}
                            disabled={quantity === 0 || !canPurchase}
                        >
                            <Minus className="w-3 h-3" />
                        </Button>
                        
                        <span className="w-6 text-center text-sm font-bold text-foreground">
                            {quantity}
                        </span>
                        
                        <Button
                            variant="outline"
                            size="icon"
                            className="w-6 h-6 bg-muted border-border rounded hover:bg-muted/80"
                            onClick={(e) => { e.stopPropagation(); handleIncrement(); }}
                            disabled={quantity >= product.stock || !canPurchase}
                        >
                            <Plus className="w-3 h-3" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    </Card>
  );
}

