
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
import { ShoppingCart, User, PackageX, Plus, Truck, Eye, Badge } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { useSellers } from "@/hooks/use-sellers";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Separator } from "./ui/separator";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
}

function ProductVariantDialog({ product, onAddToCart }: { product: Product, onAddToCart: (item: CartItem) => void }) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    
    // Step 1: Presentation Selection
    const defaultPresentationId = product.presentation_options?.[0]?.id || 'default';
    const [selectedPresentationId, setSelectedPresentationId] = useState<string>(defaultPresentationId);
    
    // Step 2: Flavor Selection
    const [flavorQuantities, setFlavorQuantities] = useState<Record<string, number>>({});
    
    const selectedPresentation = useMemo(() => {
        if (!product.presentation_options || product.presentation_options.length === 0) {
            return { id: 'default', label: 'Unidad', quantity: 1, extra_price: 0 };
        }
        return product.presentation_options.find(p => p.id === selectedPresentationId) || product.presentation_options[0];
    }, [product.presentation_options, selectedPresentationId]);

    const totalSelectedFlavors = useMemo(() => {
        return Object.values(flavorQuantities).reduce((sum, q) => sum + (q || 0), 0);
    }, [flavorQuantities]);

    const isFlavorSelectionValid = useMemo(() => {
        if (!product.flavors || product.flavors.length === 0) return true; // No flavors to select
        return totalSelectedFlavors === selectedPresentation.quantity;
    }, [totalSelectedFlavors, selectedPresentation, product.flavors]);
    
    const { toast } = useToast();

    const resetState = () => {
        setSelectedPresentationId(product.presentation_options?.[0]?.id || 'default');
        setFlavorQuantities({});
    }

    const handleOpenChange = (open: boolean) => {
        setIsDialogOpen(open);
        if (!open) {
            resetState();
        }
    }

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
    }

    const handleConfirm = () => {
        if (!isFlavorSelectionValid) {
            toast({
                variant: "destructive",
                title: "Selección incompleta",
                description: `Debes seleccionar exactamente ${selectedPresentation.quantity} sabores.`,
            });
            return;
        }

        const unitsPerPresentation = selectedPresentation.quantity;
        const requiredStock = unitsPerPresentation;

        if (requiredStock > product.stock) {
            toast({ variant: 'destructive', title: 'Stock insuficiente' });
            return;
        }

        const selected_flavors: SelectedFlavor[] = Object.entries(flavorQuantities)
            .filter(([, quantity]) => quantity > 0)
            .map(([name, quantity]) => ({ name, quantity }));

        const pricePerUnit = product.basePrice;
        const totalBasePrice = pricePerUnit * unitsPerPresentation;
        const finalPrice = totalBasePrice + selectedPresentation.extra_price;

        const cartItem: CartItem = {
            productId: product.id,
            productName: product.name,
            quantity: 1, // Always adding one set (e.g., one dozen) at a time
            basePrice: product.basePrice,
            selected_presentation: {
                label: selectedPresentation.label,
                unit_quantity: selectedPresentation.quantity,
                extra_price: selectedPresentation.extra_price,
            },
            selected_flavors,
            totalPrice: finalPrice,
        };

        onAddToCart(cartItem);
        handleOpenChange(false);
    }
    
    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };

    const hasPresentations = product.presentation_options && product.presentation_options.length > 0;
    const hasFlavors = product.flavors && product.flavors.length > 0;
    
    return (
        <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button className="bg-red-500 hover:bg-red-600" disabled={!product.stock || product.stock <= 0}>
                    <Eye className="mr-2 h-4 w-4"/> Ver Opciones
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{product.name}</DialogTitle>
                    <DialogDescription>Elige las opciones para tu pedido. Stock disponible: {product.stock} unidades.</DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4 max-h-[60vh] overflow-y-auto pr-4">
                    {hasPresentations && (
                        <div>
                            <h4 className="font-semibold mb-2">1. Elige una presentación</h4>
                             <RadioGroup value={selectedPresentationId} onValueChange={setSelectedPresentationId} className="gap-2">
                                {product.presentation_options!.map(option => (
                                    <Label key={option.id} htmlFor={option.id} className="flex items-center justify-between rounded-md border p-3 cursor-pointer hover:bg-accent has-[[data-state=checked]]:border-primary">
                                        <div>
                                            <p className="font-medium">{option.label}</p>
                                            <p className="text-xs text-muted-foreground">{option.quantity} unidad(es)</p>
                                        </div>
                                        <div className="text-right">
                                             <p className="font-medium">{formatPrice((product.basePrice * option.quantity) + option.extra_price)}</p>
                                             {option.extra_price !== 0 && (
                                                <p className="text-xs text-muted-foreground">
                                                    {option.extra_price > 0 ? `+${formatPrice(option.extra_price)} extra` : `${formatPrice(option.extra_price)} desc.`}
                                                </p>
                                            )}
                                        </div>
                                        <RadioGroupItem value={option.id} id={option.id} className="ml-4" />
                                    </Label>
                                ))}
                            </RadioGroup>
                        </div>
                    )}
                    
                    {hasFlavors && (
                        <div>
                            <h4 className="font-semibold mb-2">2. Elige tus sabores</h4>
                             <div className="flex justify-between items-center bg-muted p-2 rounded-md mb-4">
                                <span className="text-sm font-medium">Sabores seleccionados:</span>
                                <span className={cn("font-bold text-sm", isFlavorSelectionValid ? "text-green-600" : "text-destructive")}>
                                    {totalSelectedFlavors} / {selectedPresentation.quantity}
                                </span>
                            </div>
                            <div className="space-y-2">
                                {product.flavors!.map(flavor => (
                                    <div key={flavor} className="flex items-center justify-between">
                                        <Label htmlFor={`flavor-${flavor}`}>{flavor}</Label>
                                        <div className="flex items-center gap-2">
                                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleFlavorChange(flavor, -1)} disabled={(flavorQuantities[flavor] || 0) === 0}>-</Button>
                                            <span className="w-8 text-center font-bold">{flavorQuantities[flavor] || 0}</span>
                                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleFlavorChange(flavor, 1)} disabled={totalSelectedFlavors >= selectedPresentation.quantity}>+</Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                <DialogFooter>
                    <div className="w-full flex justify-between items-center">
                        <p className="font-bold text-lg">{formatPrice((product.basePrice * selectedPresentation.quantity) + selectedPresentation.extra_price)}</p>
                        <Button onClick={handleConfirm} disabled={!isFlavorSelectionValid && hasFlavors}>
                            Agregar al carrito
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { toast } = useToast();
  const { getSellerById } = useSellers();
  const [formattedPrice, setFormattedPrice] = useState("");
  const [formattedShippingPrice, setFormattedShippingPrice] = useState("");

  const seller = getSellerById(product.seller.id);

  useEffect(() => {
    setFormattedPrice(product.basePrice.toLocaleString('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
    }));
    
    if (seller?.shippingPrice && seller.shippingPrice > 0) {
        setFormattedShippingPrice(seller.shippingPrice.toLocaleString('es-AR', {
            style: 'currency',
            currency: 'ARS',
            minimumFractionDigits: 0,
        }));
    }

  }, [product.basePrice, seller?.shippingPrice]);


  const handleSimpleAddToCart = () => {
    if (product.stock < 1) {
        toast({ variant: 'destructive', title: 'Producto agotado' });
        return;
    }
    const cartItem: CartItem = {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        basePrice: product.basePrice,
        selected_presentation: { label: 'Unidad', unit_quantity: 1, extra_price: 0 },
        selected_flavors: [],
        totalPrice: product.basePrice,
    };
    addToCart(cartItem);
  };
  
  const handleVariantAddToCart = (item: CartItem) => {
    addToCart(item);
  }

  const hasStock = product.stock > 0;
  const hasOptions = (product.presentation_options && product.presentation_options.length > 0) || (product.flavors && product.flavors.length > 0);
  
  return (
    <Card className="w-full flex flex-col sm:flex-row overflow-hidden transition-all duration-300 hover:shadow-lg">
      <div className="relative h-48 sm:h-auto sm:w-48 flex-shrink-0">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          className="object-cover"
          data-ai-hint={product.dataAiHint}
        />
        {!hasStock && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
             <span className="inline-flex items-center rounded-md bg-destructive px-2 py-1 text-sm font-medium text-destructive-foreground">AGOTADO</span>
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col justify-between flex-grow">
        <div>
          <CardTitle className="font-bold text-lg leading-tight">{product.name}</CardTitle>
          <CardDescription className="mt-1 text-sm line-clamp-2">{product.description}</CardDescription>
        </div>
        <div className="flex items-end justify-between mt-4">
          <div>
            <p className="text-xl font-bold text-foreground">
              {formattedPrice || <>&nbsp;</>}
              <span className="text-sm font-normal text-muted-foreground"> (por unidad)</span>
            </p>
             {formattedShippingPrice && (
                 <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Truck className="h-3 w-3" />
                    <span>+ {formattedShippingPrice} de envío</span>
                </p>
            )}
            <p className="text-xs text-muted-foreground font-medium mt-1">Stock: {product.stock}</p>
          </div>

          {hasOptions ? (
             <ProductVariantDialog product={product} onAddToCart={handleVariantAddToCart} />
          ) : (
            <Button size="icon" className="rounded-full h-10 w-10 bg-red-500 hover:bg-red-600" onClick={handleSimpleAddToCart} disabled={!hasStock} aria-label="Agregar al carrito">
              {hasStock ? <Plus className="h-5 w-5" /> : <PackageX className="h-5 w-5" />}
            </Button>
          )}

        </div>
      </div>
    </Card>
  );
}
