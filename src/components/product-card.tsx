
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
import { ShoppingCart, User, PackageX } from "lucide-react";
import { useEffect, useState } from "react";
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

  const seller = getSellerById(product.seller.id);

  useEffect(() => {
    // Format price on client to avoid hydration mismatch
    setFormattedPrice(product.price.toLocaleString('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
    }));
  }, [product.price]);


  const handleAddToCart = () => {
    addToCart(product);
    toast({
      title: "¡Agregado!",
      description: `${product.name} fue agregado a tu carrito.`,
    });
  };

  const hasStock = product.stock > 0;
  
  return (
    <Card className="w-full flex flex-col overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
      <CardHeader className="p-0">
        <div className="relative aspect-[4/3] w-full">
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover"
            data-ai-hint={product.dataAiHint}
          />
           {!hasStock && (
             <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <Badge variant="destructive" className="text-lg">AGOTADO</Badge>
             </div>
           )}
        </div>
        <div className="p-4">
          <CardTitle className="font-headline text-lg h-12 line-clamp-2">{product.name}</CardTitle>
          <CardDescription className="pt-1 h-10 line-clamp-2 text-xs">{product.description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex-grow p-4 pt-0">
        <div className="flex items-center justify-between">
           <p className="text-xl font-bold text-foreground">
             {formattedPrice || <>&nbsp;</>}
          </p>
          <div className="flex items-center gap-2">
            {hasStock && product.stock > 0 && product.stock <= 5 && (
                <Badge variant="destructive">¡Quedan {product.stock}!</Badge>
            )}
            {seller && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link href={`/vendedor/${seller.id}`} className="group flex items-center gap-2" >
                        <Avatar className="h-8 w-8 transition-transform group-hover:scale-110">
                            <AvatarImage src={seller.avatar} className="object-cover" />
                            <AvatarFallback><User /></AvatarFallback>
                        </Avatar>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{seller.name}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button className="w-full" onClick={handleAddToCart} disabled={!hasStock}>
            {hasStock ? <ShoppingCart className="mr-2 h-5 w-5" /> : <PackageX className="mr-2 h-5 w-5" />}
            {hasStock ? 'Agregar al Carrito' : 'Agotado'}
        </Button>
      </CardFooter>
    </Card>
  );
}
