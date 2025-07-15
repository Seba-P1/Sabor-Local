
"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Star } from "lucide-react";
import { useState, useEffect } from "react";

interface ProductCarouselCardProps {
  product: Product;
}

export function ProductCarouselCard({ product }: ProductCarouselCardProps) {
  const [rating, setRating] = useState('0.0');

  useEffect(() => {
    // Generate random rating on client to avoid hydration mismatch
    setRating((Math.random() * (4.8 - 4.2) + 4.2).toFixed(1));
  }, []);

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
            <h3 className="font-semibold text-sm leading-tight truncate">{product.seller.name}</h3>
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                <div className="flex items-center gap-1 text-amber-500">
                  <Star className="h-4 w-4 fill-current" />
                  <span className="font-semibold text-foreground">{rating}</span>
              </div>
              <p className="truncate">20-35 min</p>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
