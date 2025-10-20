
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useProducts } from '@/hooks/use-products';
import { useCart } from '@/hooks/use-cart';
import type { Product } from '@/types';
import { AuthLoader } from '@/components/auth-loader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, ShoppingCart, Share2, Plus, Minus, Store, MapPin, Clock, Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';

function ProductDetailPageSkeleton() {
  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8">
       <div className="flex items-center mb-6">
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        <div className="space-y-4">
          <Skeleton className="aspect-square w-full rounded-2xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-1/4" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-5/6" />
          </div>
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function RelatedProductCard({ product }: { product: Product }) {
    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };

  return (
    <Link href={`/vendedor/${product.sellerId}/producto/${product.id}`} className="block flex-shrink-0 w-36">
        <div className="bg-card rounded-xl overflow-hidden border border-border hover:border-primary/50 transition-all">
          <div className="relative aspect-square bg-muted">
            <Image
            src={product.images[0]}
            alt={product.name}
            fill
            className="w-full h-full object-cover"
            />
          </div>
          
          <div className="p-2.5">
            <p className="text-xs font-medium text-muted-foreground mb-1 line-clamp-1">
              {product.seller?.sellerProfile?.storeName}
            </p>
            <p className="text-sm font-semibold text-foreground line-clamp-2 mb-2 leading-tight">
              {product.name}
            </p>
            <p className="text-base font-bold text-primary">
              {formatPrice(product.basePrice)}
            </p>
          </div>
        </div>
    </Link>
  );
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { getProductById } = useProducts();
  const { addToCart, cartCount } = useCart();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isFavorite, setIsFavorite] = useState(false);
  
  const vendedorId = params.id as string;
  const productoId = params.productoId as string;

  useEffect(() => {
    if (!vendedorId || !productoId) {
      setError("Faltan parámetros en la URL.");
      setLoading(false);
      return;
    }

    const fetchProduct = async () => {
      setLoading(true);
      try {
        const fetchedProduct = await getProductById(vendedorId, productoId);
        if (!fetchedProduct) {
          setError("Producto no encontrado.");
        } else {
          setProduct(fetchedProduct);
          const q = query(
            collection(db, `users/${vendedorId}/products`),
            where("isActive", "==", true),
            where("__name__", "!=", productoId),
            limit(4)
          );
          const querySnapshot = await getDocs(q);
          const related = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            seller: fetchedProduct.seller,
          } as Product));
          setRelatedProducts(related);
        }
      } catch (e) {
        console.error("Error fetching product:", e);
        setError("No se pudo cargar el producto.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [vendedorId, productoId, getProductById]);
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };

  const handleShare = async () => {
      if (!product) return;
      const shareData = {
          title: product.name,
          text: `Mira este producto en SaborLocalRC: ${product.description}`,
          url: window.location.href,
      };

      if (navigator.share && navigator.canShare(shareData)) {
          try {
            await navigator.share(shareData);
          } catch (error) {
            console.error('Error al compartir:', error);
          }
      } else {
          try {
              await navigator.clipboard.writeText(window.location.href);
              toast({
                  title: "Enlace copiado",
                  description: "El enlace del producto ha sido copiado al portapapeles.",
              });
          } catch (err) {
               console.error('Error al copiar el enlace:', err);
               toast({
                  variant: "destructive",
                  title: "Error",
                  description: "No se pudo copiar el enlace.",
              });
          }
      }
  };

  const handleAddToCart = () => {
      if(!product) return;
      addToCart({
          productId: product.id,
          productName: product.name,
          sellerId: product.sellerId,
          quantity: quantity,
          basePrice: product.basePrice,
          totalPrice: product.basePrice * quantity,
          selected_variants: [],
      });
      toast({
        title: "¡Agregado!",
        description: `${quantity}x ${product.name} se ha(n) agregado a tu carrito.`,
      });
  }
  
  const incrementQuantity = () => {
    if (product && quantity < product.stock) setQuantity(quantity + 1);
  };

  const decrementQuantity = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  if (loading) {
    return <ProductDetailPageSkeleton />;
  }

  if (error || !product) {
    return (
      <div className="bg-background text-foreground min-h-screen flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-destructive mb-4">{error || "Producto no disponible"}</h2>
        <Button onClick={() => router.back()}>Volver</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="fixed top-0 left-0 right-0 z-30 bg-background/80 dark:bg-[#0a0a0a]/80 backdrop-blur-lg border-b border-border">
        <div className="flex items-center justify-between px-4 py-3 h-16">
          <Button 
            onClick={() => router.back()}
            variant="ghost"
            size="icon"
            className="p-2 hover:bg-muted/50 rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </Button>

          <div className="flex items-center gap-2">
            <Button 
              onClick={() => setIsFavorite(!isFavorite)}
              variant="ghost"
              size="icon"
              className="p-2 hover:bg-muted/50 rounded-full transition-colors"
            >
              <Heart 
                className={cn('w-5 h-5 transition-all', isFavorite ? 'fill-red-500 text-red-500' : 'text-foreground')} 
              />
            </Button>
            <Button onClick={handleShare} variant="ghost" size="icon" className="p-2 hover:bg-muted/50 rounded-full transition-colors">
              <Share2 className="w-5 h-5 text-foreground" />
            </Button>
            <Button onClick={() => router.push('/mi-carrito')} variant="ghost" size="icon" className="relative p-2 hover:bg-muted/50 rounded-full transition-colors">
              <ShoppingCart className="w-5 h-5 text-foreground" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="pt-16 pb-28">
        <div className="relative w-full aspect-square bg-muted">
          <Image 
            src={product.images[0]} 
            alt={product.name}
            fill
            className="w-full h-full object-cover"
            priority
          />
          {product.category && (
            <div className="absolute top-4 left-4 px-3 py-1 bg-background/90 backdrop-blur-sm rounded-full border border-border">
              <span className="text-xs font-semibold text-foreground">
                {product.category}
              </span>
            </div>
          )}
        </div>

        <div className="px-4 py-5 space-y-5">
          <Link href={`/vendedor/${product.seller.id}`} className="block">
            <div className="flex items-center gap-3 pb-4 border-b border-border">
                <Avatar className="h-10 w-10">
                    <AvatarImage src={product.seller?.sellerProfile?.avatar} alt={product.seller.name} />
                    <AvatarFallback>{product.seller.name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <Store className="w-3.5 h-3.5 text-primary" />
                        <p className="text-sm font-semibold text-foreground truncate">
                            {product.seller.sellerProfile?.storeName}
                        </p>
                    </div>
                </div>
                <Button variant="link" size="sm" className="text-xs text-primary">Ver tienda</Button>
            </div>
          </Link>

          <div>
            <h1 className="text-2xl font-bold text-foreground leading-tight mb-2">
              {product.name}
            </h1>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-bold text-primary">
                  {formatPrice(product.basePrice)}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Precio por unidad
                </p>
              </div>
               <div className={cn('px-3 py-1.5 rounded-full flex items-center gap-1.5',
                product.stock > 10 ? 'bg-green-100 dark:bg-green-900/20' : product.stock > 0 ? 'bg-yellow-100 dark:bg-yellow-900/20' : 'bg-red-100 dark:bg-red-900/20'
              )}>
                <div className={cn('w-2 h-2 rounded-full',
                  product.stock > 10 ? 'bg-green-500' : product.stock > 0 ? 'bg-yellow-500' : 'bg-red-500'
                )} />
                <span className={cn('text-xs font-semibold',
                  product.stock > 10 ? 'text-green-700 dark:text-green-400' : product.stock > 0 ? 'text-yellow-700 dark:text-yellow-400' : 'text-red-700 dark:text-red-400'
                )}>
                  {product.stock > 0 ? `${product.stock} disponibles` : 'Sin stock'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <h2 className="text-base font-bold text-foreground mb-2">
              Descripción
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {product.description || 'Este delicioso producto está elaborado con ingredientes de primera calidad.'}
            </p>
          </div>

          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Clock className="w-4 h-4 text-primary" />
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">
                Tiempo de preparación
              </p>
              <p className="text-xs text-muted-foreground">
                30-45 minutos aproximadamente
              </p>
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-sm font-semibold text-foreground mb-3">
              Cantidad
            </label>
            <div className="flex items-center gap-4">
              <div className="flex items-center bg-muted/50 rounded-xl border border-border">
                <Button 
                  onClick={decrementQuantity}
                  disabled={quantity <= 1}
                  variant="ghost"
                  className="p-3 rounded-r-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Minus className="w-5 h-5 text-foreground" />
                </Button>
                <div className="px-6 py-3 min-w-[60px] text-center">
                  <span className="text-lg font-bold text-foreground">
                    {quantity}
                  </span>
                </div>
                <Button 
                  onClick={incrementQuantity}
                  disabled={quantity >= product.stock}
                  variant="ghost"
                  className="p-3 rounded-l-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="w-5 h-5 text-foreground" />
                </Button>
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">
                  Total
                </p>
                <p className="text-xl font-bold text-foreground">
                  {formatPrice(product.basePrice * quantity)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <div className="py-6 bg-muted/30">
            <h2 className="text-lg font-bold text-foreground mb-4 px-4">
              También te podría interesar
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
              {relatedProducts.map(p => (
                <RelatedProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/95 backdrop-blur-lg border-t border-border z-20">
        <Button 
          onClick={handleAddToCart}
          disabled={product.stock === 0}
          className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:cursor-not-allowed text-primary-foreground font-bold py-4 h-14 rounded-xl transition-all active:scale-95 shadow-lg shadow-primary/30"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="text-base">
            {product.stock > 0 ? 'Agregar al carrito' : 'Sin stock disponible'}
          </span>
        </Button>
      </div>
    </div>
  );
}
