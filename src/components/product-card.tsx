
"use client";

import Image from "next/image";
import type { Product, CartItem, SelectedFlavor } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
} from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Plus, Minus, ChefHat } from "lucide-react";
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

interface FlavorSelectionDialogProps {
  product: Product;
  totalUnitsToSelect: number;
  onConfirm: (flavors: SelectedFlavor[]) => void;
  trigger: React.ReactNode;
}

function FlavorSelectionDialog({ product, totalUnitsToSelect, onConfirm, trigger }: FlavorSelectionDialogProps) {
    const [flavorQuantities, setFlavorQuantities] = useState<Record<string, number>>({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { toast } = useToast();

    const totalSelectedFlavors = useMemo(() => {
        return Object.values(flavorQuantities).reduce((sum, q) => sum + (q || 0), 0);
    }, [flavorQuantities]);
    
    const isFlavorSelectionValid = useMemo(() => {
        return totalSelectedFlavors === totalUnitsToSelect;
    }, [totalSelectedFlavors, totalUnitsToSelect]);

    const handleFlavorChange = (flavor: string, change: number) => {
        setFlavorQuantities(prev => {
            const current = prev[flavor] || 0;
            const newQuantity = current + change;
            if (newQuantity < 0) return prev;

            const newTotal = totalSelectedFlavors - current + newQuantity;
            if (newTotal > totalUnitsToSelect) {
                 toast({
                    variant: "destructive",
                    title: `Límite alcanzado`,
                    description: `Puedes elegir hasta ${totalUnitsToSelect} sabores en total.`,
                });
                return prev;
            }
            return { ...prev, [flavor]: newQuantity };
        });
    };

    const handleConfirmClick = () => {
        if (!isFlavorSelectionValid) {
             toast({
                variant: "destructive",
                title: "Selección incompleta",
                description: `Debes seleccionar exactamente ${totalUnitsToSelect} sabores.`,
            });
            return;
        }
        const selected_flavors: SelectedFlavor[] = Object.entries(flavorQuantities)
            .filter(([, quantity]) => quantity > 0)
            .map(([name, quantity]) => ({ name, quantity }));
        onConfirm(selected_flavors);
        setIsDialogOpen(false);
    };

    const handleOpenChange = (open: boolean) => {
        setIsDialogOpen(open);
        if (!open) {
            setFlavorQuantities({}); // Reset on close
        }
    };
    
    return (
        <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Elige los sabores de {product.name}</DialogTitle>
                    <DialogDescription>
                        Selecciona un total de {totalUnitsToSelect} unidades para tu pedido.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 max-h-[50vh] overflow-y-auto">
                    <div className="px-6">
                        <div className="flex justify-between items-center bg-muted p-2 rounded-md mb-4 sticky top-0">
                            <span className="text-sm font-medium">Sabores seleccionados:</span>
                            <span className={cn("font-bold text-sm", isFlavorSelectionValid ? "text-green-600" : "text-destructive")}>
                                {totalSelectedFlavors} / {totalUnitsToSelect}
                            </span>
                        </div>
                        <div className="space-y-3">
                            {product.flavors!.map(flavor => (
                                <div key={flavor} className="flex items-center justify-between">
                                    <Label htmlFor={`flavor-${flavor}`}>{flavor}</Label>
                                    <div className="flex items-center gap-2">
                                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleFlavorChange(flavor, -1)} disabled={(flavorQuantities[flavor] || 0) === 0}>
                                            <Minus className="h-4 w-4" />
                                        </Button>
                                        <span className="w-10 text-center font-bold text-lg">{flavorQuantities[flavor] || 0}</span>
                                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleFlavorChange(flavor, 1)} disabled={totalSelectedFlavors >= totalUnitsToSelect}>
                                            <Plus className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleConfirmClick} disabled={!isFlavorSelectionValid} className="w-full">
                        Confirmar Sabores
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


export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { toast } = useToast();

  const [quantity, setQuantity] = useState(0);
  const [selectedFlavors, setSelectedFlavors] = useState<SelectedFlavor[]>([]);
  
  const hasFlavors = useMemo(() => product.flavors && product.flavors.length > 0 && product.units_per_product > 0, [product]);
  const totalUnitsToSelect = useMemo(() => quantity * product.units_per_product, [quantity, product.units_per_product]);
  const totalPrice = useMemo(() => quantity * product.basePrice, [quantity, product.basePrice]);
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault(); // Evita que el Link se active
    if (quantity === 0) {
        toast({ variant: 'destructive', title: 'Selecciona una cantidad' });
        return;
    }
     if (hasFlavors && selectedFlavors.length === 0) {
        toast({ variant: 'destructive', title: 'Faltan sabores', description: 'Por favor, elige los sabores antes de agregar al carrito.' });
        return;
    }

    const cartItem: CartItem = {
        productId: product.id,
        productName: product.name,
        quantity: quantity,
        basePrice: product.basePrice,
        selected_flavors: selectedFlavors,
        totalPrice: totalPrice,
        units_per_product: product.units_per_product,
    };
    
    addToCart(cartItem);
    setQuantity(0);
    setSelectedFlavors([]);
  };
  
  const handleQuantityChange = (e: React.MouseEvent, change: number) => {
    e.preventDefault(); // Evita que el Link se active
    setQuantity(prev => {
        const newQuantity = prev + change;
        if (newQuantity < 0) return 0;
        if (newQuantity > product.stock) {
            toast({ variant: 'destructive', title: 'Stock insuficiente' });
            return prev;
        }
        // Reset flavors if quantity changes, as the required number of flavors changes too
        setSelectedFlavors([]);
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
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={(e) => handleQuantityChange(e, -1)} disabled={!hasStock || quantity === 0}>
                            <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center font-bold text-sm">{quantity}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={(e) => handleQuantityChange(e, 1)} disabled={!hasStock}>
                            <Plus className="h-3 w-3" />
                        </Button>
                    </div>
                </div>
                
                <div className="flex items-center gap-1" onClick={(e) => e.preventDefault()}>
                    {hasFlavors && (
                        <FlavorSelectionDialog
                            product={product}
                            totalUnitsToSelect={totalUnitsToSelect}
                            onConfirm={setSelectedFlavors}
                            trigger={
                                <Button variant="outline" size="sm" className="text-xs h-8" disabled={!hasStock || quantity === 0}>
                                    Elegir Sabor
                                </Button>
                            }
                        />
                    )}

                    <Button 
                        size="sm"
                        className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs h-8" 
                        onClick={handleAddToCart} 
                        disabled={!hasStock || quantity === 0 || (hasFlavors && selectedFlavors.length === 0)}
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
