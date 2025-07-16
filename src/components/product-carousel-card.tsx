
"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Truck } from "lucide-react";
import { useState, useEffect } from "react";

interface ProductCarouselCardProps {
  product: Product;
}

export function ProductCarouselCard({ product }: ProductCarouselCardProps) {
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
       setShippingInfo(`+ ${product.seller.shippingPrice.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 })} envío`);
    }

  }, [product.price, product.seller?.shippingPrice]);


  return (
    <Link href={`/vendedor/${product.seller.id}`} className="block group w-full">
      <div className="overflow-hidden">
        <div className="relative aspect-video w-full mb-3 rounded-lg overflow-hidden">
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-110"
            data-ai-hint={product.dataAiHint}
          />
        </div>
        <div className="flex items-start gap-3">
          <Avatar className="h-8 w-8 border flex-shrink-0">
            <AvatarImage src={product.seller.avatar} alt={product.seller.name} />
            <AvatarFallback>{product.seller.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex-grow min-w-0">
            <h3 className="font-semibold text-sm leading-tight truncate">{product.name}</h3>
             <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                <p className="font-bold text-sm text-foreground">{formattedPrice}</p>
                <p className="text-xs text-muted-foreground truncate">{product.seller.name}</p>
            </div>
            {shippingInfo && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                    <Truck className="h-3 w-3" />
                    <span>{shippingInfo}</span>
                </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
