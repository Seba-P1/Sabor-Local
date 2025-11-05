
"use client";

import Image from "next/image";
import type { Product, CartItem, SelectedVariant, VariantGroup, VariantOption, DayOfWeek, PublicUserProfile, UserProfile } from "@/types";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { ShoppingCart, Plus, Minus, Settings2, Store, Heart } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "./ui/dialog";
import { Badge } from "./ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { useRouter } from "next/navigation";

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
  const router = useRouter();
  const { user, userProfile, addFavoriteProduct, removeFavoriteProduct } = useUser();
  const { cartItems, addToCart } = useCart();
  const { toast } = useToast();
  const [isStoreOpen, setIsStoreOpen] = useState(true);
  const [localQuantity, setLocalQuantity] = useState(1);
  
  const compositeId = `${product.seller.id}_${product.id}`;
  const isFavorite = useMemo(() => 
    userProfile?.buyerProfile?.favoriteProducts?.includes(compositeId) ?? false,
    [userProfile, compositeId]
  );

  const isInCart = useMemo(() => 
    cartItems.some(item => item.productId === product.id),
    [cartItems, product.id]
  );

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

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!user) {
        toast({
            variant: "destructive",
            title: "Inicia sesión",
            description: "Debes iniciar sesión para guardar favoritos.",
        });
        return;
    }
    if (isFavorite) {
        removeFavoriteProduct(compositeId);
    } else {
        addFavoriteProduct(compositeId);
    }
  };

  const handleVendorClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    router.push(`/vendedor/${product.seller.id}`);
  };
  
  const isOwnProduct = user?.uid === product.sellerId;
  const hasStock = product.stock > 0;
  const canPurchase = hasStock && isStoreOpen && !isOwnProduct;

  return (
    <div 
      onClick={() => router.push(`/vendedor/${product.sellerId}/producto/${product.id}`)}
      className="bg-transparent border border-transparent rounded-xl p-3 hover:bg-gray-100/50 dark:hover:bg-[#1a1a1a]/50 transition-all cursor-pointer"
    >
      <div className="flex gap-3 h-[88px]">
        {/* IMAGEN más grande */}
        <div className="relative flex-shrink-0">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-200 dark:bg-[#0f0f0f]">
            <Image
              src={product.images[0]}
              alt={product.name}
              width={80}
              height={80}
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* BOTÓN FAVORITOS */}
          <button
            onClick={handleFavoriteClick}
            className="absolute -bottom-1 -left-1 p-1.5 bg-white dark:bg-[#1a1a1a] hover:bg-orange-50 dark:hover:bg-orange-950 rounded-full shadow-md transition-colors group border border-gray-200 dark:border-[#2a2a2a] z-10"
          >
            <Heart 
              className={cn(
                "w-4 h-4 transition-colors",
                isFavorite 
                  ? "fill-orange-500 text-orange-500" 
                  : "text-gray-500 dark:text-gray-400 group-hover:text-orange-500"
              )} 
            />
          </button>
          
          {/* BOTÓN AGREGAR AL CARRITO */}
          {canPurchase && !hasVariants && (
            <Button 
              onClick={handleAddToCart}
              variant="outline"
              size="icon" 
              className={cn(
                "absolute -bottom-1 -right-1 w-7 h-7 rounded-full border-gray-300 dark:border-neutral-border/50 transition-colors z-10",
                isInCart
                  ? "bg-primary border-primary text-white hover:bg-primary/90"
                  : "bg-black/50 backdrop-blur-sm text-white hover:bg-orange-500 hover:border-orange-500"
              )}
              aria-label="Agregar al carrito"
            >
              <ShoppingCart className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* CONTENIDO expandido a los bordes */}
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0">
          <div className="space-y-0 flex-1 overflow-hidden">
            {/* TÍTULO más grande y pegado al borde */}
            <h3 className="text-base font-semibold text-gray-900 dark:text-white leading-tight line-clamp-1">
              {product.name}
            </h3>
            
            {/* VENDEDOR */}
            <button
              onClick={handleVendorClick}
              className="flex items-center gap-1 hover:underline text-left -mt-0.5"
            >
              <Store className="w-3.5 h-3.5 text-gray-500 dark:text-neutral-text flex-shrink-0" />
              <span className="text-xs text-primary truncate font-medium">
                {product.seller.sellerProfile?.storeName || product.seller.name}
              </span>
            </button>

            {/* DESCRIPCIÓN expandida */}
            {product.description && (
              <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 leading-tight">
                {product.description}
              </p>
            )}
          </div>

          {/* PRECIO y CONTROLES expandidos */}
          <div className="flex items-center justify-between gap-1 mt-1">
            <span className="text-base font-semibold text-foreground">
              {formatPrice(product.basePrice)}
            </span>
            
            {canPurchase ? (
              <div className="flex items-center gap-1">
                {!hasVariants ? (
                  <>
                    <div className="flex items-center gap-1 bg-gray-100 dark:bg-neutral-dark/50 rounded-full border border-gray-200 dark:border-neutral-border/50">
                      <Button
                        onClick={handleDecrement}
                        disabled={localQuantity <= 1}
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 rounded-full text-gray-900 dark:text-white hover:bg-orange-500 hover:text-white"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      
                      <span className="w-5 text-center text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                        {localQuantity}
                      </span>
                      
                      <Button
                        onClick={handleIncrement}
                        disabled={localQuantity >= product.stock}
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 rounded-full text-gray-900 dark:text-white hover:bg-orange-500 hover:text-white"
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
                            className="h-7 px-3 bg-gray-100 dark:bg-neutral-dark border-gray-200 dark:border-neutral-border text-gray-900 dark:text-white text-sm hover:bg-orange-500 hover:text-white hover:border-orange-500"
                          >
                             <Settings2 className="w-3.5 h-3.5 mr-1" />
                            <span>Opciones</span>
                        </Button>
                      }
                    />
                  </Dialog>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1 items-end">
                {isOwnProduct && (
                  <Badge variant="outline" className="text-xs px-2 py-0.5 rounded-full border-gray-300 dark:border-neutral-border text-gray-500 dark:text-neutral-text">
                    Es tu producto
                  </Badge>
                )}
                {!hasStock && (
                  <Badge variant="destructive" className="text-xs px-2 py-0.5 rounded-full">
                    Agotado
                  </Badge>
                )}
                {hasStock && !isStoreOpen && !isOwnProduct && (
                  <Badge variant="secondary" className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-neutral-card border-gray-200 dark:border-neutral-border text-gray-600 dark:text-neutral-text">
                    Cerrado
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
