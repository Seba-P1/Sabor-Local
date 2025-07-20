
"use client";

import Image from "next/image";
import type { Product, CartItem, SelectedVariant, ProductVariant } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, User, PackageX, Plus, Truck, Eye, Badge } from "lucide-react";
import { useEffect, useState } from "react";
import { useSellers } from "@/hooks/use-sellers";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

interface ProductCardProps {
  product: Product;
}

function ProductVariantDialog({ product, onAddToCart }: { product: Product, onAddToCart: (item: CartItem) => void }) {
    const [variantQuantities, setVariantQuantities] = useState<Record<string, number>>({});
    const { toast } = useToast();
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const totalSelectedVariants = Object.values(variantQuantities).reduce((sum, q) => sum + (q || 0), 0);
    const canAdd = totalSelectedVariants > 0 && totalSelectedVariants <= product.stock;

    const handleQuantityChange = (variantId: string, quantity: number) => {
        const newQuantities = { ...variantQuantities, [variantId]: quantity };
        const newTotal = Object.values(newQuantities).reduce((sum, q) => sum + (q || 0), 0);

        if (newTotal > product.stock) {
            toast({
                variant: "destructive",
                title: "Stock excedido",
                description: `No puedes seleccionar más de ${product.stock} unidades en total.`
            });
            return;
        }
        setVariantQuantities(newQuantities);
    }

    const handleConfirm = () => {
        if (!canAdd) return;

        const selectedVariants: SelectedVariant[] = Object.entries(variantQuantities)
            .filter(([, quantity]) => quantity > 0)
            .map(([variantId, quantity]) => {
                const variant = product.variants.find(v => v.id === variantId)!;
                return {
                    variantId,
                    variantName: variant.name,
                    quantity,
                    priceModifier: variant.priceModifier,
                };
            });
        
        // El precio base se aplica una vez por cada "set" de variantes que se añade.
        // El precio total es el precio base + la suma de los (modificadores * cantidad de esa variante).
        const totalVariantPriceModifier = selectedVariants.reduce((sum, v) => sum + (v.priceModifier * v.quantity), 0);
        const totalPricePerSet = product.basePrice + totalVariantPriceModifier;

        const cartItem: CartItem = {
            productId: product.id,
            productName: product.name,
            quantity: 1, // La cantidad de "sets" de variantes es 1. La cantidad de cada variante está adentro.
            basePrice: product.basePrice,
            selectedVariants,
            totalPrice: totalPricePerSet,
        };
        onAddToCart(cartItem);
        setIsDialogOpen(false); // Cierra el diálogo después de agregar
    }
    
    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                <Button className="bg-red-500 hover:bg-red-600" disabled={!product.stock || product.stock <= 0}>
                    <Eye className="mr-2 h-4 w-4"/> Ver Opciones
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Elige tus variantes de {product.name}</DialogTitle>
                    <DialogDescription>Selecciona las opciones que prefieras. El stock total disponible para este producto es de {product.stock} unidades.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 max-h-[50vh] overflow-y-auto">
                    {product.variants.map(variant => (
                        <div key={variant.id} className="flex items-center justify-between">
                            <div>
                                <Label htmlFor={`variant-${variant.id}`}>{variant.name}</Label>
                                <p className="text-sm text-muted-foreground">
                                    {variant.priceModifier > 0 ? `+${formatPrice(variant.priceModifier)}` : variant.priceModifier < 0 ? formatPrice(variant.priceModifier) : 'Precio base'}
                                </p>
                            </div>
                            <Input
                                id={`variant-${variant.id}`}
                                type="number"
                                min="0"
                                className="w-20 h-9"
                                value={variantQuantities[variant.id] || 0}
                                onChange={(e) => handleQuantityChange(variant.id!, parseInt(e.target.value) || 0)}
                            />
                        </div>
                    ))}
                </div>
                <DialogFooter>
                    <div className="w-full flex justify-between items-center">
                        <p className="font-bold">Total: {totalSelectedVariants} / {product.stock}</p>
                        <Button onClick={handleConfirm} disabled={!canAdd}>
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
    const cartItem: CartItem = {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        basePrice: product.basePrice,
        selectedVariants: [],
        totalPrice: product.basePrice,
    };
    addToCart(cartItem);
  };
  
  const handleVariantAddToCart = (item: CartItem) => {
    addToCart(item);
  }

  const hasStock = product.stock > 0;
  const hasVariants = product.variants && product.variants.length > 0;
  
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
              {hasVariants && <span className="text-sm font-normal text-muted-foreground"> (base)</span>}
            </p>
             {formattedShippingPrice && (
                 <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Truck className="h-3 w-3" />
                    <span>+ {formattedShippingPrice} de envío</span>
                </p>
            )}
            <p className="text-xs text-muted-foreground font-medium mt-1">Stock: {product.stock}</p>
          </div>

          {hasVariants ? (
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
