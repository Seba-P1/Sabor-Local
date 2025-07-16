
"use client";

import Image from "next/image";
import type { Product } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, User, PackageX, Plus, Truck } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { useSellers } from "@/hooks/use-sellers";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { getSellerById } = useSellers();
  const { toast } = useToast();
  const [formattedPrice, setFormattedPrice] = useState("");
  const [formattedShippingPrice, setFormattedShippingPrice] = useState("");


  useEffect(() => {
    setFormattedPrice(product.price.toLocaleString('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
    }));
    
    if (product.seller?.shippingPrice && product.seller.shippingPrice > 0) {
        setFormattedShippingPrice(product.seller.shippingPrice.toLocaleString('es-AR', {
            style: 'currency',
            currency: 'ARS',
            minimumFractionDigits: 0,
        }));
    }

  }, [product.price, product.seller?.shippingPrice]);


  const handleAddToCart = () => {
    addToCart(product);
    toast({
      title: "¡Agregado!",
      description: `${product.name} fue agregado a tu carrito.`,
    });
  };

  const hasStock = product.stock > 0;
  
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
            <Badge variant="destructive" className="text-sm">AGOTADO</Badge>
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
            </p>
             {formattedShippingPrice && (
                 <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Truck className="h-3 w-3" />
                    <span>+ {formattedShippingPrice} de envío</span>
                </p>
            )}
            {hasStock && product.stock > 0 && product.stock <= 5 && (
              <p className="text-xs text-destructive font-medium mt-1">¡Quedan {product.stock}!</p>
            )}
          </div>
          <Button size="icon" className="rounded-full h-10 w-10 bg-red-500 hover:bg-red-600" onClick={handleAddToCart} disabled={!hasStock} aria-label="Agregar al carrito">
            {hasStock ? <Plus className="h-5 w-5" /> : <PackageX className="h-5 w-5" />}
          </Button>
        </div>
      </div>
    </Card>
  );
}
