
"use client";

import Image from "next/image";
import type { Product, CartItem, SelectedVariant, VariantGroup, VariantOption, DayOfWeek, PublicUserProfile, UserProfile } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
} from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { ShoppingCart, Plus, Minus, ChefHat, Settings2, Timer, Ban, Store } from "lucide-react";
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

interface VariantSelectionDialogProps {
  product: Product;
  baseQuantity: number;
  onConfirm: (variants: SelectedVariant[], totalPrice: number) => void;
  trigger: React.ReactNode;
}

const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
};

function VariantSelectionDialog({ product, baseQuantity, onConfirm, trigger }: VariantSelectionDialogProps) {
    const [selectedVariants, setSelectedVariants] = useState<SelectedVariant[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { toast } = useToast();

    const handleOptionChange = useCallback((group: VariantGroup, option: VariantOption, change: number, type: 'base' | 'extra') => {
        setSelectedVariants(prev => {
            const newSelectedVariants = JSON.parse(JSON.stringify(prev)); // Deep copy
            let groupSelection = newSelectedVariants.find((v: SelectedVariant) => v.variantGroup === group.variantGroup);

            if (!groupSelection) {
                groupSelection = { variantGroup: group.variantGroup, selectedOptions: [] };
                newSelectedVariants.push(groupSelection);
            }

            let optionSelection = groupSelection.selectedOptions.find((o: any) => o.id === option.id);
            if (!optionSelection) {
                optionSelection = { id: option.id, label: option.label, quantity: 0, extraQuantity: 0 };
                groupSelection.selectedOptions.push(optionSelection);
            }

            const baseQty = optionSelection.quantity || 0;
            const extraQty = optionSelection.extraQuantity || 0;
            let newBaseQty = baseQty;
            let newExtraQty = extraQty;

            if (type === 'base') newBaseQty += change;
            if (type === 'extra') newExtraQty += change;
            
            if (newBaseQty < 0 || newExtraQty < 0) return prev;
            
            const totalForThisOption = newBaseQty + newExtraQty;
            if (totalForThisOption > option.stock) {
                toast({
                    variant: "destructive",
                    title: `Stock insuficiente para ${option.label}`,
                    description: `Solo quedan ${option.stock} unidades disponibles.`,
                });
                return prev;
            }

            const totalForGroup = groupSelection.selectedOptions.reduce((sum: number, o: any) => {
                const currentOptQty = o.id === option.id ? newBaseQty : (o.quantity || 0);
                return sum + currentOptQty;
            }, 0);
            
            const totalRequiredForGroup = baseQuantity * group.selectionCount;

            if (group.type === 'multi' && type === 'base' && totalForGroup > totalRequiredForGroup) {
                 toast({
                    variant: "destructive",
                    title: `Límite alcanzado para ${group.variantGroup}`,
                    description: `Puedes elegir hasta ${totalRequiredForGroup} opciones base.`,
                });
                return prev;
            }

            if (group.type === 'single' && type === 'base' && change > 0) {
                groupSelection.selectedOptions.forEach((o: any) => o.quantity = 0);
                optionSelection.quantity = 1;
            } else {
                optionSelection.quantity = newBaseQty;
            }
            optionSelection.extraQuantity = newExtraQty;
            
            groupSelection.selectedOptions = groupSelection.selectedOptions.filter((o: any) => (o.quantity || 0) > 0 || (o.extraQuantity || 0) > 0);
            
            return newSelectedVariants.filter((g: SelectedVariant) => g.selectedOptions.length > 0);
        });
    }, [baseQuantity, toast]);
    
    const { finalPrice, isSelectionComplete } = useMemo(() => {
        let extraPrice = 0;
        const isComplete = product.variants.every(group => {
            const groupSelection = selectedVariants.find(v => v.variantGroup === group.variantGroup);
            if (!groupSelection) return false;
            
            const totalBaseSelected = groupSelection.selectedOptions.reduce((sum, o) => sum + (o.quantity || 0), 0);
            
            groupSelection.selectedOptions.forEach(opt => {
                const originalOption = group.options.find(o => o.id === opt.id);
                if (originalOption && originalOption.extraUnitPrice && opt.extraQuantity) {
                    extraPrice += opt.extraQuantity * originalOption.extraUnitPrice;
                }
            });

            return totalBaseSelected === baseQuantity * group.selectionCount;
        });
        
        return {
            finalPrice: (product.basePrice * baseQuantity) + extraPrice,
            isSelectionComplete: isComplete,
        };
    }, [selectedVariants, product, baseQuantity]);


    const handleConfirmClick = useCallback(() => {
        if (!isSelectionComplete) {
             toast({
                variant: "destructive",
                title: "Selección incompleta",
                description: `Revisa las opciones. Debes completar la selección para cada grupo.`,
            });
            return;
        }
        onConfirm(selectedVariants, finalPrice);
        setIsDialogOpen(false);
    }, [isSelectionComplete, onConfirm, selectedVariants, finalPrice, toast]);

    const handleOpenChange = useCallback((open: boolean) => {
        setIsDialogOpen(open);
        if (!open) {
           setSelectedVariants([]);
        }
    }, []);
    
    return (
        <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Elige las opciones para ${product.name}</DialogTitle>
                    <DialogDescription>
                        Completa tu selección y añade extras si lo deseas.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                   {product.variants.map(group => {
                       const groupSelection = selectedVariants.find(v => v.variantGroup === group.variantGroup);
                       const totalSelectedForGroup = groupSelection?.selectedOptions.reduce((sum, o) => sum + (o.quantity || 0), 0) || 0;
                       const totalRequiredForGroup = baseQuantity * group.selectionCount;

                       return (
                        <div key={group.variantGroup} className="px-1 sm:px-4">
                            <div className="flex justify-between items-center bg-muted p-2 rounded-md mb-4 sticky top-0 z-10">
                                <div>
                                    <span className="text-sm font-medium">${group.variantGroup}</span>
                                    <p className="text-xs text-muted-foreground">Selección base: ${totalRequiredForGroup}</p>
                                </div>
                                <span className={cn("font-bold text-sm", totalSelectedForGroup === totalRequiredForGroup ? "text-green-600" : "text-destructive")}>
                                    ${totalSelectedForGroup} / ${totalRequiredForGroup}
                                </span>
                            </div>
                            <div className="space-y-3">
                                {group.options.map(option => {
                                    const currentSelection = groupSelection?.selectedOptions.find(o => o.id === option.id);
                                    const baseQty = currentSelection?.quantity || 0;
                                    const extraQty = currentSelection?.extraQuantity || 0;
                                    return(
                                    <div key={option.id}>
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <Label htmlFor={`option-${option.id}`}>${option.label}</Label>
                                                <p className="text-xs text-muted-foreground">
                                                    Stock: ${option.stock}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleOptionChange(group, option, -1, 'base')} disabled={baseQty === 0}>
                                                    <Minus className="h-4 w-4" />
                                                </Button>
                                                <span className="w-10 text-center font-bold text-lg">${baseQty}</span>
                                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleOptionChange(group, option, 1, 'base')} disabled={totalSelectedForGroup >= totalRequiredForGroup || (baseQty + extraQty) >= option.stock}>
                                                    <Plus className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                         {option.extraUnitPrice && option.extraUnitPrice > 0 && (
                                            <div className="flex items-center justify-between pl-2 pr-1 mt-2 py-1 bg-muted rounded-md">
                                                <div className="text-xs text-muted-foreground px-2">
                                                    <p>Añadir extra (${formatPrice(option.extraUnitPrice)} c/u)</p>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Button variant="outline" size="icon" className="h-6 w-6 bg-white" onClick={() => handleOptionChange(group, option, -1, 'extra')} disabled={extraQty === 0}>
                                                        <Minus className="h-3 w-3" />
                                                    </Button>
                                                    <span className="w-6 text-center font-bold text-sm">${extraQty}</span>
                                                    <Button variant="outline" size="icon" className="h-6 w-6 bg-white" onClick={() => handleOptionChange(group, option, 1, 'extra')} disabled={(baseQty + extraQty) >= option.stock}>
                                                        <Plus className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                        <Separator className="mt-3"/>
                                    </div>
                                    )
                                })}
                            </div>
                        </div>
                       )
                   })}
                </div>
                 <DialogFooter className="flex-col sm:flex-row sm:justify-between items-center border-t pt-4">
                    <p className="font-bold text-lg">Total: ${formatPrice(finalPrice)}</p>
                    <Button onClick={handleConfirmClick} disabled={!isSelectionComplete} className="w-full sm:w-auto">
                        Confirmar y Agregar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function ProductCard({ product }: ProductCardProps) {
  const { user } = useUser();
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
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


  const handleAddToCart = useCallback((variants: SelectedVariant[], price: number) => {
    if (!product.sellerId) return;
    const cartItem: CartItem = {
        productId: product.id,
        productName: product.name,
        quantity: quantity,
        basePrice: product.basePrice,
        selected_variants: variants,
        totalPrice: price,
        sellerId: product.sellerId,
    };
    addToCart(cartItem);
    setQuantity(1);
  }, [addToCart, product, quantity]);

  const handleSimpleAddToCart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    if (!product.sellerId) return;
    const finalPrice = product.basePrice * quantity;
    const cartItem: CartItem = {
      productId: product.id,
      productName: product.name,
      quantity: quantity,
      basePrice: product.basePrice,
      selected_variants: [],
      totalPrice: finalPrice,
      sellerId: product.sellerId,
    };
    addToCart(cartItem);
    setQuantity(1);
  }, [addToCart, product, quantity]);
  
  const handleQuantityChange = useCallback((e: React.MouseEvent, change: number) => {
    e.preventDefault(); 
    setQuantity(prev => {
        const newQuantity = prev + change;
        if (newQuantity < 1) return 1;
        if (newQuantity > product.stock) return prev;
        return newQuantity;
    })
  }, [product.stock]);

  const isOwnProduct = user?.uid === product.sellerId;
  const hasStock = product.stock > 0;
  const canPurchase = hasStock && isStoreOpen && !isOwnProduct;
  const hasVariants = useMemo(() => product.variants && product.variants.length > 0, [product]);

  return (
    <div className="relative">
        <Card className="bg-card border-border p-3">
            <div className="flex gap-3">
                <div className="flex-shrink-0">
                    <Image
                        src={product.images[0] || "/placeholder-food.jpg"}
                        alt={product.name}
                        width={96}
                        height={96}
                        className="w-24 h-24 rounded-lg object-cover"
                    />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="space-y-1">
                        <h3 className="text-base font-semibold text-foreground line-clamp-1 leading-tight">
                            {product.name}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-1">
                            {product.description}
                        </p>
                        <div className="flex items-center gap-1">
                            <Store className="w-3 h-3 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground truncate">
                                {product.seller.sellerProfile?.storeName || product.seller.name}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pr-12 mt-2">
                        <span className="text-lg font-bold text-foreground whitespace-nowrap">
                           $ {product.basePrice.toLocaleString('es-AR')}
                        </span>
                        
                        <div className="hidden sm:flex items-center gap-1.5">
                             <Button 
                                variant="outline" 
                                size="icon"
                                onClick={(e) => handleQuantityChange(e, -1)}
                                disabled={quantity === 1 || !canPurchase}
                                className="w-7 h-7 rounded-full"
                                aria-label="Disminuir cantidad"
                            >
                                <Minus className="w-4 h-4" />
                            </Button>

                            <span className="w-6 text-center text-sm font-medium tabular-nums">
                                {quantity}
                            </span>
                            
                            <Button 
                                variant="outline"
                                size="icon"
                                onClick={(e) => handleQuantityChange(e, 1)}
                                disabled={quantity >= product.stock || !canPurchase}
                                className="w-7 h-7 rounded-full"
                                aria-label="Aumentar cantidad"
                            >
                                <Plus className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {isOwnProduct ? (
                <div 
                    className="absolute bottom-3 right-3 w-11 h-11 flex items-center justify-center rounded-full bg-muted text-muted-foreground"
                    aria-label="No puedes comprar tu propio producto"
                >
                    <Ban className="w-5 h-5" />
                </div>
            ) : hasVariants ? (
                 <VariantSelectionDialog
                    product={product}
                    baseQuantity={quantity}
                    onConfirm={handleAddToCart}
                    trigger={
                        <button 
                            disabled={!canPurchase}
                            className="absolute bottom-3 right-3 w-11 h-11 flex items-center justify-center rounded-full bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all duration-200 shadow-lg"
                            aria-label="Elegir opciones del producto"
                        >
                            <Settings2 className="w-5 h-5 text-primary-foreground" />
                        </button>
                    }
                />
            ) : (
                <button 
                    onClick={handleSimpleAddToCart}
                    disabled={!canPurchase}
                    className="absolute bottom-3 right-3 w-11 h-11 flex items-center justify-center rounded-full bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all duration-200 shadow-lg"
                    aria-label="Agregar al carrito"
                >
                    <ShoppingCart className="w-5 h-5 text-primary-foreground" />
                </button>
            )}
        </Card>
    </div>
  );
}
