
"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Truck, Plus, PackageX } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "./ui/badge";

interface ProductCarouselCardProps {
  product: Product;
}

export function ProductCarouselCard({ product }: ProductCarouselCardProps) {
  const { addToCart } = useCart();
  const { toast } = useToast();
  const [formattedPrice, setFormattedPrice] = useState("");
  const [shippingInfo, setShippingInfo] = useState("");

  useEffect(() => {
    // Format price on client to avoid hydration mismatch
    setFormattedPrice(product.price.toLocaleString('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
    }));
    
    if (product.seller?.shippingPrice && product.seller.shippingPrice > 0) {
       setShippingInfo(`+ ${product.seller.shippingPrice.toLocaleString('es-AR', { style: 'currency', 'currency': 'ARS', minimumFractionDigits: 0 })} envío`);
    }

  }, [product.price, product.seller?.shippingPrice]);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation(); 
    e.preventDefault();
    if (product.stock > 0) {
      addToCart(product);
      toast({
        title: "¡Agregado!",
        description: `${product.name} fue agregado a tu carrito.`,
      });
    } else {
       toast({
        variant: "destructive",
        title: "Producto Agotado",
        description: `${product.name} no está disponible en este momento.`,
      });
    }
  };

  const hasStock = product.stock > 0;

  return (
    <div className="overflow-hidden group">
      <Link href={`/vendedor/${product.seller.id}`} className="block w-full">
        <div className="relative aspect-video w-full mb-3 rounded-lg overflow-hidden">
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-110"
            data-ai-hint={product.dataAiHint}
          />
           <Button 
            size="icon" 
            className="absolute top-2 right-2 rounded-full h-8 w-8 bg-red-500 hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity" 
            onClick={handleAddToCart} 
            disabled={!hasStock} 
            aria-label="Agregar al carrito"
          >
            {hasStock ? <Plus className="h-4 w-4" /> : <PackageX className="h-4 w-4" />}
          </Button>
           {!hasStock && (
            <Badge variant="destructive" className="absolute bottom-2 left-2">AGOTADO</Badge>
          )}
        </div>
      </Link>
      <div className="flex items-start gap-3">
        <Avatar className="h-8 w-8 border flex-shrink-0">
          <Link href={`/vendedor/${product.seller.id}`}>
            <AvatarImage src={product.seller.avatar} alt={product.seller.name} />
            <AvatarFallback>{product.seller.name.charAt(0)}</AvatarFallback>
          </Link>
        </Avatar>
        <div className="flex-grow min-w-0">
          <Link href={`/vendedor/${product.seller.id}`}>
            <h3 className="font-semibold text-sm leading-tight truncate">{product.name}</h3>
          </Link>
           <div className="flex justify-between items-start mt-1">
              <div className="text-left">
                  <p className="font-bold text-sm text-foreground">{formattedPrice}</p>
                   {shippingInfo && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                          <Truck className="h-3 w-3" />
                          <span>{shippingInfo}</span>
                      </div>
                  )}
              </div>
              <div className="text-right">
                <Link href={`/vendedor/${product.seller.id}`} className="hover:underline">
                  <p className="text-xs text-muted-foreground truncate">{product.seller.name}</p>
                </Link>
                 {hasStock ? (
                  <p className="text-xs font-medium text-muted-foreground mt-1">Stock: {product.stock}</p>
                ) : (
                  <p className="text-xs font-medium text-destructive mt-1">Agotado</p>
                )}
              </div>
          </div>
        </div>
      </div>
    </div>
  );
}
