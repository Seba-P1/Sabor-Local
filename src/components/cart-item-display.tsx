

"use client";

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { useCart } from '@/hooks/use-cart';
import { useProducts } from '@/hooks/use-products';
import { Button } from '@/components/ui/button';
import type { Product, CartItem, SelectedVariant } from '@/types';
import { Trash2, Plus, Minus } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { getCartItemIdentifier } from '@/lib/utils';

interface CartItemDisplayProps {
  item: CartItem;
  onOperationStart: () => void;
  onOperationEnd: () => void;
}

export function CartItemDisplay({ item, onOperationStart, onOperationEnd }: CartItemDisplayProps) {
  const { getProductById } = useProducts();
  const { updateQuantity, removeFromCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!item.sellerId) {
        console.error("CartItemDisplay: item no tiene sellerId");
        return;
      }
      const p = await getProductById(item.sellerId, item.productId);
      setProduct(p);
    };
    fetchProduct();
  }, [item.productId, item.sellerId, getProductById]);

  const handleUpdateQuantity = (newQuantity: number) => {
    console.log('🔵 [CART-ITEM] handleUpdateQuantity llamado', { 
        itemId: item.productId, 
        oldQuantity: item.quantity, 
        newQuantity,
        stack: new Error().stack 
    });
    
    updateQuantity(itemIdentifier, newQuantity);
    console.log('✅ [CART-ITEM] updateQuantity ejecutado');
  }

  const handleRemove = () => {
    console.log('🔴 [CART-ITEM] handleRemove llamado', { 
        itemId: item.productId,
        stack: new Error().stack 
    });
    
    removeFromCart(itemIdentifier);
    console.log('✅ [CART-ITEM] removeFromCart ejecutado');
  }

  if (!product) {
    return (
        <div className="flex items-start space-x-4">
            <Skeleton className="h-16 w-16 sm:h-20 sm:w-20 rounded-md" />
            <div className="flex flex-1 flex-col gap-2 self-start">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                 <div className="flex items-center space-x-2 mt-2">
                    <Skeleton className="h-7 w-20" />
                    <Skeleton className="h-7 w-16 flex-grow" />
                    <Skeleton className="h-8 w-8" />
                 </div>
            </div>
        </div>
    );
  }

  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };
  
  const itemIdentifier = getCartItemIdentifier(item);

  return (
    <div key={itemIdentifier} className="flex items-start space-x-4">
      <div className="relative h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0 overflow-hidden rounded-md">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          className="object-cover"
          data-ai-hint={product.dataAiHint}
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 self-start">
        <span className="font-medium line-clamp-1">{item.quantity}x {product.name}</span>

        {item.selected_variants && item.selected_variants.length > 0 && (
          <ul className="text-xs text-muted-foreground list-disc pl-4 mt-1 space-y-0.5">
            {item.selected_variants.map(variantGroup => 
              variantGroup.selectedOptions.map(option => {
                if (option.quantity > 0) {
                   return <li key={`${option.id}-base`}>{option.quantity}x {option.label}</li>;
                }
                return null;
              })
            )}
            {item.selected_variants.map(variantGroup => 
              variantGroup.selectedOptions.map(option => {
                 if (option.extraQuantity && option.extraQuantity > 0) {
                    return <li key={`${option.id}-extra`}>{option.extraQuantity}x {option.label} <span className="font-semibold">(extra)</span></li>
                 }
                 return null;
              })
            )}
          </ul>
        )}


        <div className="flex items-center space-x-2 mt-2">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleUpdateQuantity(item.quantity - 1)}>
              <Minus className="h-3 w-3" />
            </Button>
            <span className="font-bold text-base">{item.quantity}</span>
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleUpdateQuantity(item.quantity + 1)}>
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          <span className="font-semibold flex-grow text-right">{formatPrice(item.totalPrice)}</span>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={handleRemove}>
            <Trash2 className="h-4 w-4" />
            <span className="sr-only">Remove</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
