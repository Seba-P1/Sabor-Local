
"use client";

import Image from "next/image";
import type { Product, CartItem, SelectedVariant, VariantGroup, VariantOption } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
} from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Plus, Minus, ChefHat, Settings2 } from "lucide-react";
import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "./ui/dialog";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";
import { Badge } from "./ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "./ui/carousel";

interface ProductCardProps {
  product: Product;
}

interface VariantSelectionDialogProps {
  product: Product;
  quantity: number;
  onConfirm: (variants: SelectedVariant[]) => void;
  trigger: React.ReactNode;
}

function VariantSelectionDialog({ product, quantity, onConfirm, trigger }: VariantSelectionDialogProps) {
    const [selectedVariants, setSelectedVariants] = useState<SelectedVariant[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { toast } = useToast();

    const handleOptionChange = (group: VariantGroup, option: VariantOption, change: number) => {
        setSelectedVariants(prev => {
            const newSelectedVariants = [...prev];
            let groupSelection = newSelectedVariants.find(v => v.variantGroup === group.variantGroup);

            if (!groupSelection) {
                groupSelection = { variantGroup: group.variantGroup, selectedOptions: [] };
                newSelectedVariants.push(groupSelection);
            }

            let optionSelection = groupSelection.selectedOptions.find(o => o.id === option.id);
            const currentQuantity = optionSelection?.quantity || 0;
            const newQuantity = currentQuantity + change;

            if (newQuantity < 0) return prev; // Cannot go below 0

            // Check against individual option stock
            if (newQuantity > option.stock) {
                 toast({
                    variant: "destructive",
                    title: `Stock insuficiente para ${option.label}`,
                    description: `Solo quedan ${option.stock} unidades.`,
                });
                return prev;
            }

            const totalForGroup = groupSelection.selectedOptions.reduce((sum, o) => sum + (o.id === option.id ? newQuantity : o.quantity), 0);
            const totalUnitsToSelect = quantity * group.selectionCount;

            if (group.type === 'multi' && totalForGroup > totalUnitsToSelect) {
                 toast({
                    variant: "destructive",
                    title: `Límite alcanzado para ${group.variantGroup}`,
                    description: `Puedes elegir hasta ${totalUnitsToSelect} opciones en total.`,
                });
                return prev;
            }
            
            if (group.type === 'single') {
                 groupSelection.selectedOptions = [{ id: option.id, label: option.label, quantity: 1 }];
            } else {
                 if (newQuantity > 0) {
                    if (optionSelection) {
                        optionSelection.quantity = newQuantity;
                    } else {
                        groupSelection.selectedOptions.push({ id: option.id, label: option.label, quantity: newQuantity });
                    }
                } else {
                    groupSelection.selectedOptions = groupSelection.selectedOptions.filter(o => o.id !== option.id);
                }
            }

            return newSelectedVariants;
        });
    };

    const isSelectionComplete = useMemo(() => {
        return product.variants.every(group => {
            const groupSelection = selectedVariants.find(v => v.variantGroup === group.variantGroup);
            if (!groupSelection) return false;
            const totalSelected = groupSelection.selectedOptions.reduce((sum, o) => sum + o.quantity, 0);
            return totalSelected === quantity * group.selectionCount;
        });
    }, [selectedVariants, product.variants, quantity]);


    const handleConfirmClick = () => {
        if (!isSelectionComplete) {
             toast({
                variant: "destructive",
                title: "Selección incompleta",
                description: `Revisa las opciones. Debes completar la selección para cada grupo.`,
            });
            return;
        }
        onConfirm(selectedVariants);
        setIsDialogOpen(false);
    };

    const handleOpenChange = (open: boolean) => {
        setIsDialogOpen(open);
        if (!open) {
            setSelectedVariants([]); // Reset on close
        }
    };
    
    return (
        <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Elige las opciones para {product.name}</DialogTitle>
                    <DialogDescription>
                        Completa tu selección para continuar con la compra.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                   {product.variants.map(group => {
                       const groupSelection = selectedVariants.find(v => v.variantGroup === group.variantGroup);
                       const totalSelectedForGroup = groupSelection?.selectedOptions.reduce((sum, o) => sum + o.quantity, 0) || 0;
                       const totalRequiredForGroup = quantity * group.selectionCount;

                       return (
                        <div key={group.variantGroup} className="px-6">
                            <div className="flex justify-between items-center bg-muted p-2 rounded-md mb-4 sticky top-0">
                                <div>
                                    <span className="text-sm font-medium">{group.variantGroup}</span>
                                    <p className="text-xs text-muted-foreground">Debes elegir {totalRequiredForGroup}.</p>
                                </div>
                                <span className={cn("font-bold text-sm", totalSelectedForGroup === totalRequiredForGroup ? "text-green-600" : "text-destructive")}>
                                    {totalSelectedForGroup} / {totalRequiredForGroup}
                                </span>
                            </div>
                            <div className="space-y-3">
                                {group.options.map(option => (
                                    <div key={option.id} className="flex items-center justify-between">
                                        <div>
                                            <Label htmlFor={`option-${option.id}`}>{option.label}</Label>
                                            <p className="text-xs text-muted-foreground">
                                                {option.extraPrice > 0 ? `+${formatPrice(option.extraPrice)}` : 'Sin costo extra'} - Stock: {option.stock}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleOptionChange(group, option, -1)} disabled={(groupSelection?.selectedOptions.find(o => o.id === option.id)?.quantity || 0) === 0}>
                                                <Minus className="h-4 w-4" />
                                            </Button>
                                            <span className="w-10 text-center font-bold text-lg">{groupSelection?.selectedOptions.find(o => o.id === option.id)?.quantity || 0}</span>
                                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleOptionChange(group, option, 1)} disabled={totalSelectedForGroup >= totalRequiredForGroup || option.stock === 0}>
                                                <Plus className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                       )
                   })}
                </div>
                <DialogFooter>
                    <Button onClick={handleConfirmClick} disabled={!isSelectionComplete} className="w-full">
                        Confirmar Selección
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const ProductImageDialog = ({ product }: { product: Product }) => {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <div className="relative h-full w-24 flex-shrink-0 rounded-l-xl overflow-hidden cursor-pointer">
                    <Image
                        src={product.images[0]}
                        alt={product.name}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        data-ai-hint={product.dataAiHint}
                    />
                    {!product.stock || product.stock <= 0 && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                            <Badge variant="destructive" className="text-xs font-bold">AGOTADO</Badge>
                        </div>
                    )}
                </div>
            </DialogTrigger>
            <DialogContent className="max-w-md p-0 border-0">
                <DialogHeader className="sr-only">
                    <DialogTitle>{product.name}</DialogTitle>
                    <DialogDescription>Visor de imágenes del producto</DialogDescription>
                </DialogHeader>
                <Carousel className="w-full">
                    <CarouselContent>
                        {product.images.map((img, index) => (
                            <CarouselItem key={index}>
                                <div className="relative aspect-square w-full">
                                    <Image src={img} alt={`${product.name} - image ${index + 1}`} fill className="object-cover rounded-lg" />
                                </div>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    {product.images.length > 1 && (
                        <>
                            <CarouselPrevious className="left-2" />
                            <CarouselNext className="right-2" />
                        </>
                    )}
                </Carousel>
            </DialogContent>
        </Dialog>
    )
}

const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
};

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { toast } = useToast();

  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<SelectedVariant[]>([]);
  
  const hasVariants = useMemo(() => product.variants && product.variants.length > 0, [product]);

  const variantsPrice = useMemo(() => {
    if (!hasVariants) return 0;
    return selectedVariants.reduce((total, group) => {
        const groupInfo = product.variants.find(v => v.variantGroup === group.variantGroup);
        if (!groupInfo) return total;
        
        return total + group.selectedOptions.reduce((groupTotal, option) => {
            const optionInfo = groupInfo.options.find(o => o.id === option.id);
            return groupTotal + (optionInfo?.extraPrice || 0) * option.quantity;
        }, 0);
    }, 0);
  }, [selectedVariants, product.variants, hasVariants]);
  
  const totalPrice = useMemo(() => (product.basePrice * quantity) + (variantsPrice * quantity), [quantity, product.basePrice, variantsPrice]);
  
  const isSelectionComplete = useMemo(() => {
    if (!hasVariants) return true; // No variants, always complete
    return product.variants.every(group => {
        const groupSelection = selectedVariants.find(v => v.variantGroup === group.variantGroup);
        if (!groupSelection) return false;
        const totalSelected = groupSelection.selectedOptions.reduce((sum, o) => sum + o.quantity, 0);
        return totalSelected === quantity * group.selectionCount;
    });
  }, [selectedVariants, product.variants, quantity, hasVariants]);

  
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault(); 
    if (quantity < 1) {
        toast({ variant: 'destructive', title: 'Selecciona una cantidad' });
        return;
    }
     if (hasVariants && !isSelectionComplete) {
        toast({ variant: 'destructive', title: 'Completa la selección', description: "Debes elegir todas las opciones requeridas." });
        return;
    }

    const cartItem: CartItem = {
        productId: product.id,
        productName: product.name,
        quantity: quantity,
        basePrice: product.basePrice,
        selected_variants: selectedVariants,
        totalPrice: totalPrice,
    };
    
    addToCart(cartItem);
    setQuantity(1);
    setSelectedVariants([]);
  };
  
  const handleQuantityChange = (e: React.MouseEvent, change: number) => {
    e.preventDefault(); 
    setQuantity(prev => {
        const newQuantity = prev + change;
        if (newQuantity < 1) return 1;
        if (newQuantity > product.stock) {
            toast({ variant: 'destructive', title: 'Stock insuficiente' });
            return prev;
        }
        // Reset variants if quantity changes, as the required number of selections changes too
        setSelectedVariants([]);
        return newQuantity;
    })
  };

  const hasStock = product.stock > 0;

  return (
    <Card className="w-full flex flex-row overflow-hidden transition-all duration-300 hover:shadow-lg dark:hover:border-primary/20 rounded-xl group h-24">
        <ProductImageDialog product={product} />
        <Link href={`/vendedor/${product.seller.id}`} className="p-2 flex flex-col justify-center flex-grow gap-1">
            <div className="flex justify-between items-start">
                <div className="flex-grow">
                  <CardTitle className="font-bold text-sm leading-tight">{product.name}</CardTitle>
                  <p className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                      <ChefHat className="h-3 w-3" /> {product.seller.name}
                  </p>
                </div>
                <div className="text-right flex-shrink-0 pr-1">
                    <span className="text-xs text-muted-foreground">Total</span>
                    <p className="font-bold text-sm">{formatPrice(totalPrice)}</p>
                </div>
            </div>
            
            <div className="flex items-center justify-between mt-auto gap-2">
                <div className="flex items-center gap-1">
                    <p className="font-bold text-sm">{formatPrice(product.basePrice)}</p>
                    <div className="flex items-center gap-1 ml-2">
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={(e) => handleQuantityChange(e, -1)} disabled={!hasStock || quantity <= 1}>
                            <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center font-bold text-sm">{quantity}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={(e) => handleQuantityChange(e, 1)} disabled={!hasStock}>
                            <Plus className="h-3 w-3" />
                        </Button>
                    </div>
                </div>
                
                <div className="flex items-center gap-1" onClick={(e) => e.preventDefault()}>
                    {hasVariants && (
                        <VariantSelectionDialog
                            product={product}
                            quantity={quantity}
                            onConfirm={setSelectedVariants}
                            trigger={
                                <Button variant="outline" size="sm" className="text-xs h-8" disabled={!hasStock || quantity < 1}>
                                    <Settings2 className="h-3 w-3 mr-1"/>
                                    Opciones
                                </Button>
                            }
                        />
                    )}

                    <Button 
                        size="sm"
                        className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs h-8" 
                        onClick={handleAddToCart} 
                        disabled={!hasStock || quantity < 1 || !isSelectionComplete}
                    >
                      <ShoppingCart className="h-3 w-3 mr-1" />
                      Agregar
                    </Button>
                </div>
            </div>
        </Link>
    </Card>
  );
}
