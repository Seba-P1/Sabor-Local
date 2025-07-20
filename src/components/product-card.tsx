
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
import { ShoppingCart, PackageX, Plus, Minus, ChefHat, Info } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "./ui/dialog";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";
import { Badge } from "./ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
}

function FlavorSelectionDialog({ 
    product, 
    selectedPresentation, 
    onConfirm, 
    trigger 
}: { 
    product: Product;
    selectedPresentation: ProductPresentationOption;
    onConfirm: (flavors: SelectedFlavor[]) => void;
    trigger: React.ReactNode;
}) {
    const [flavorQuantities, setFlavorQuantities] = useState<Record<string, number>>({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { toast } = useToast();

    const totalSelectedFlavors = useMemo(() => {
        return Object.values(flavorQuantities).reduce((sum, q) => sum + (q || 0), 0);
    }, [flavorQuantities]);
    
    const isFlavorSelectionValid = useMemo(() => {
        return totalSelectedFlavors === selectedPresentation.quantity;
    }, [totalSelectedFlavors, selectedPresentation]);

    const handleFlavorChange = (flavor: string, change: number) => {
        setFlavorQuantities(prev => {
            const current = prev[flavor] || 0;
            const newQuantity = current + change;
            if (newQuantity < 0) return prev;

            const newTotal = totalSelectedFlavors - current + newQuantity;
            if (newTotal > selectedPresentation.quantity) {
                 toast({
                    variant: "destructive",
                    title: `Límite alcanzado`,
                    description: `Puedes elegir hasta ${selectedPresentation.quantity} sabores para esta presentación.`,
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
                description: `Debes seleccionar exactamente ${selectedPresentation.quantity} sabores.`,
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
                        Selecciona un total de {selectedPresentation.quantity} unidades para tu {selectedPresentation.label}.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 max-h-[50vh] overflow-y-auto pr-4">
                    <div className="flex justify-between items-center bg-muted p-2 rounded-md mb-4 sticky top-0">
                        <span className="text-sm font-medium">Sabores seleccionados:</span>
                        <span className={cn("font-bold text-sm", isFlavorSelectionValid ? "text-green-600" : "text-destructive")}>
                            {totalSelectedFlavors} / {selectedPresentation.quantity}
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
                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleFlavorChange(flavor, 1)} disabled={totalSelectedFlavors >= selectedPresentation.quantity}>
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

  const hasPresentations = useMemo(() => product.presentation_options && product.presentation_options.length > 0, [product]);
  
  const defaultPresentation = useMemo(() => {
    return { id: 'default', label: product.name, quantity: 1, extra_price: 0 };
  }, [product.name]);

  const allPresentations = useMemo(() => {
    const baseProductOption = { id: 'default', label: product.name, quantity: 1, extra_price: 0 };
    return hasPresentations ? [baseProductOption, ...product.presentation_options!] : [baseProductOption];
  }, [hasPresentations, product.presentation_options, product.name]);

  const [selectedPresentationId, setSelectedPresentationId] = useState<string>(allPresentations[0].id);
  const [selectedFlavors, setSelectedFlavors] = useState<SelectedFlavor[]>([]);
  
  const selectedPresentation = useMemo(() => {
    return allPresentations.find(p => p.id === selectedPresentationId) || allPresentations[0];
  }, [allPresentations, selectedPresentationId]);

  const totalPrice = useMemo(() => {
    if (selectedPresentation.id === 'default') {
        return product.basePrice;
    }
    return product.basePrice + selectedPresentation.extra_price;
  }, [product.basePrice, selectedPresentation]);
  
  const hasFlavors = useMemo(() => product.flavors && product.flavors.length > 0, [product]);
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const handleAddToCart = () => {
    const requiredStockForPresentation = selectedPresentation.quantity;
    if (product.stock < requiredStockForPresentation) {
        toast({ variant: 'destructive', title: 'Stock insuficiente' });
        return;
    }
     if (hasFlavors && selectedFlavors.length === 0) {
        toast({ variant: 'destructive', title: 'Faltan sabores', description: 'Por favor, elige los sabores antes de agregar al carrito.' });
        return;
    }

    const cartItem: CartItem = {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        basePrice: product.basePrice,
        selected_presentation: {
            label: selectedPresentation.label,
            unit_quantity: selectedPresentation.quantity,
            extra_price: selectedPresentation.extra_price,
        },
        selected_flavors: selectedFlavors,
        totalPrice: totalPrice,
    };
    
    addToCart(cartItem);
    setSelectedPresentationId(allPresentations[0].id);
    setSelectedFlavors([]);
  };

  const hasStock = product.stock > 0;

  useEffect(() => {
    setSelectedFlavors([]);
  }, [selectedPresentationId]);

  const getPresentationLabel = (opt: ProductPresentationOption) => {
      if (opt.id === 'default') {
          return `${opt.label} (${formatPrice(product.basePrice)})`;
      }
      return `${opt.label} (${formatPrice(product.basePrice + opt.extra_price)})`;
  }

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
        <div className="flex justify-between items-start">
            <div>
              <CardTitle className="font-bold text-lg leading-tight">{product.name}</CardTitle>
              <Link href={`/vendedor/${product.seller.id}`} className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                  <ChefHat className="h-3 w-3" /> {product.seller.name}
              </Link>
            </div>
             <p className="text-xl font-bold text-foreground text-right flex-shrink-0">
                {formatPrice(totalPrice)}
             </p>
        </div>

        <CardDescription className="text-sm line-clamp-2">{product.description}</CardDescription>
        
        <div className="flex flex-col sm:flex-row items-center gap-2 mt-auto">
            {hasPresentations && allPresentations.length > 1 && (
                <Select value={selectedPresentationId} onValueChange={setSelectedPresentationId}>
                    <SelectTrigger className="w-full sm:w-auto sm:flex-grow">
                        <SelectValue placeholder="Presentación" />
                    </SelectTrigger>
                    <SelectContent>
                        {allPresentations.map(opt => (
                            <SelectItem key={opt.id} value={opt.id}>
                                {getPresentationLabel(opt)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}

            {hasFlavors ? (
                <FlavorSelectionDialog
                    product={product}
                    selectedPresentation={selectedPresentation}
                    onConfirm={setSelectedFlavors}
                    trigger={
                        <Button variant="outline" className="w-full sm:w-auto sm:flex-grow" disabled={!hasStock}>
                            {selectedFlavors.length > 0 ? `${selectedPresentation.quantity} Sabores OK` : "Elegir Sabores"}
                        </Button>
                    }
                />
            ) : null}

            <Button 
                className="bg-primary hover:bg-primary/90 text-primary-foreground w-full sm:w-auto" 
                onClick={handleAddToCart} 
                disabled={!hasStock || (hasFlavors && selectedFlavors.length === 0)}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              Agregar
            </Button>
        </div>

      </div>
    </Card>
  );
}
