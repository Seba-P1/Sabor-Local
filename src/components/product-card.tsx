
"use client";

import Image from "next/image";
import type { Product, CartItem, SelectedFlavor, ProductPresentationOption } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
  CardDescription,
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
                <div className="space-y-4 py-4 max-h-[50vh] overflow-y-auto pr-4">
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
                <DialogFooter>
                    <Button onClick={handleConfirmClick} disabled={!isFlavorSelectionValid} className="w-full">
                        Confirmar Sabores
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { toast } = useToast();

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedFlavors, setSelectedFlavors] = useState<SelectedFlavor[]>([]);
  
  const hasPresentations = useMemo(() => product.presentation_options && product.presentation_options.length > 0, [product]);
  
  const defaultPresentation: ProductPresentationOption = useMemo(() => {
    return { id: 'default', label: "Unidad", quantity: 1, extra_price: 0 };
  }, []);

  const allPresentations: ProductPresentationOption[] = useMemo(() => {
    return hasPresentations ? [...product.presentation_options!] : [defaultPresentation];
  }, [hasPresentations, product.presentation_options, defaultPresentation]);

  const { totalPrice, totalUnits, totalQuantity } = useMemo(() => {
    let price = 0;
    let units = 0;
    let quantity = 0;
    allPresentations.forEach(p => {
        const q = quantities[p.id!] || 0;
        if (q > 0) {
            price += q * ((product.basePrice * p.quantity) + p.extra_price);
            units += q * p.quantity;
            quantity += q;
        }
    });
    return { totalPrice: price, totalUnits: units, totalQuantity: quantity };
  }, [quantities, allPresentations, product.basePrice]);
  
  const hasFlavors = useMemo(() => product.flavors && product.flavors.length > 0, [product]);
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const handleAddToCart = () => {
    if (totalQuantity === 0) {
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
        quantity: totalQuantity, // total number of presentations
        basePrice: product.basePrice,
        selected_presentations: Object.entries(quantities)
            .filter(([,q]) => q > 0)
            .map(([id, q]) => {
                const pres = allPresentations.find(p => p.id === id)!;
                return {
                    label: pres.label,
                    quantity: q,
                    unit_quantity: pres.quantity,
                    price_per_presentation: (product.basePrice * pres.quantity) + pres.extra_price
                }
            }),
        selected_flavors: selectedFlavors,
        totalPrice: totalPrice,
    };
    
    addToCart(cartItem);
    setQuantities({});
    setSelectedFlavors([]);
  };
  
  const handleQuantityChange = (presentationId: string, change: number) => {
    setQuantities(prev => {
        const newQuantities = { ...prev };
        const currentQuantity = newQuantities[presentationId] || 0;
        const newQuantityValue = currentQuantity + change;
        
        if (newQuantityValue < 0) return prev;

        // Check stock
        let requiredStock = 0;
        Object.entries(newQuantities).forEach(([pid, q]) => {
            const pres = allPresentations.find(p => p.id === pid)!;
            if (pid !== presentationId) {
                requiredStock += q * pres.quantity;
            }
        });
        const currentPres = allPresentations.find(p => p.id === presentationId)!;
        requiredStock += newQuantityValue * currentPres.quantity;

        if (requiredStock > product.stock) {
            toast({ variant: 'destructive', title: 'Stock insuficiente' });
            return prev;
        }
        
        newQuantities[presentationId] = newQuantityValue;
        
        // Reset flavors if quantities change
        setSelectedFlavors([]);

        return newQuantities;
    })
  };

  const hasStock = product.stock > 0;

  return (
    <Card className="w-full flex flex-col sm:flex-row overflow-hidden transition-all duration-300 hover:shadow-lg dark:hover:border-primary/20">
      <div className="relative h-48 sm:h-auto sm:w-52 flex-shrink-0">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          className="object-cover"
          data-ai-hint={product.dataAiHint}
        />
        {!hasStock && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
             <Badge variant="destructive" className="text-sm font-bold">AGOTADO</Badge>
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col justify-between flex-grow gap-4">
        <div>
          <CardTitle className="font-bold text-lg leading-tight">{product.name}</CardTitle>
          <Link href={`/vendedor/${product.seller.id}`} className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
              <ChefHat className="h-3 w-3" /> {product.seller.name}
          </Link>
          <CardDescription className="text-sm line-clamp-2 mt-2">{product.description}</CardDescription>
        </div>
        
        <div className="space-y-2">
            {allPresentations.map(p => (
                <div key={p.id} className="flex justify-between items-center">
                    <div>
                        <p className="font-medium">{p.label}</p>
                        <p className="text-sm text-muted-foreground">{formatPrice((product.basePrice * p.quantity) + p.extra_price)}</p>
                    </div>
                     <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleQuantityChange(p.id!, -1)} disabled={!hasStock || (quantities[p.id!] || 0) === 0}>
                            <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-10 text-center font-bold text-lg">{quantities[p.id!] || 0}</span>
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleQuantityChange(p.id!, 1)} disabled={!hasStock}>
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            ))}
        </div>
        
        <Separator />

        <div className="flex flex-col sm:flex-row items-center gap-2 mt-auto">
            <div className="flex-grow text-center sm:text-left">
                <span className="text-sm text-muted-foreground">Total: </span>
                <span className="text-xl font-bold">{formatPrice(totalPrice)}</span>
            </div>
            
            {hasFlavors ? (
                <FlavorSelectionDialog
                    product={product}
                    totalUnitsToSelect={totalUnits}
                    onConfirm={setSelectedFlavors}
                    trigger={
                        <Button variant="outline" className="w-full sm:w-auto" disabled={!hasStock || totalQuantity === 0}>
                            {selectedFlavors.length > 0 ? `${totalUnits} Sabores OK` : "Elegir Sabores"}
                        </Button>
                    }
                />
            ) : null}

            <Button 
                className="bg-primary hover:bg-primary/90 text-primary-foreground w-full sm:w-auto" 
                onClick={handleAddToCart} 
                disabled={!hasStock || totalQuantity === 0 || (hasFlavors && selectedFlavors.length === 0)}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              Agregar
            </Button>
        </div>

      </div>
    </Card>
  );
}
