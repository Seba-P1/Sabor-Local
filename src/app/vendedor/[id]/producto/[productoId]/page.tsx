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
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, ShoppingCart, Share2, Plus, Minus, Store, MapPin, Clock, Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { CartSheet } from '@/components/cart-sheet';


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
  const [showToast, setShowToast] = useState(false);
  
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

  const nombreProducto = product?.name || 'Producto sin nombre';
  const precioProducto = product?.basePrice || 0;
  const stockProducto = product?.stock || 0;
  const imagenProducto = product?.images?.[0] || '/placeholder.jpg';
  const descripcionProducto = product?.description || 'Sin descripción disponible';
  const nombreVendedor = product?.seller?.sellerProfile?.storeName || 'Vendedor';
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };

  const handleShare = async () => {
      if (!product) return;
      const shareData = {
          title: nombreProducto,
          text: descripcionProducto,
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
      if(!product || stockProducto === 0) return;
      addToCart({
          productId: product.id,
          productName: product.name,
          quantity: quantity,
          basePrice: product.basePrice,
          totalPrice: product.basePrice * quantity,
          selected_variants: [],
          sellerId: product.sellerId,
      });
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2000);
  }
  
  const incrementQuantity = () => {
    if (quantity < stockProducto) setQuantity(quantity + 1);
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
    <div className="min-h-screen bg-white dark:bg-[#0a0a0a] pb-24">
      
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-lg border-b border-gray-200 dark:border-[#1f1f1f]">
        <div className="flex items-center justify-between px-4 py-3">
          
          <Button 
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 dark:hover:bg-[#1f1f1f] rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
          </Button>

          <div className="flex items-center gap-2">
            
            <Button 
              variant="ghost"
              size="icon"
              onClick={() => setIsFavorite(!isFavorite)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-[#1f1f1f] rounded-full transition-colors"
            >
              <Heart 
                className={cn('w-5 h-5 transition-all', isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-900 dark:text-white')} 
              />
            </Button>

            <Button variant="ghost" size="icon" onClick={handleShare} className="p-2 hover:bg-gray-100 dark:hover:bg-[#1f1f1f] rounded-full transition-colors">
              <Share2 className="w-5 h-5 text-gray-900 dark:text-white" />
            </Button>

            <CartSheet>
                <Button variant="ghost" size="icon" className="relative p-2 hover:bg-gray-100 dark:hover:bg-[#1f1f1f] rounded-full transition-colors">
                <ShoppingCart className="w-5 h-5 text-gray-900 dark:text-white" />
                {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#ff6b35] text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartCount}
                    </span>
                )}
                </Button>
            </CartSheet>

          </div>
        </div>
      </header>

      <main className="pt-14">
        
        <div className="relative w-full aspect-square bg-gray-100 dark:bg-[#1a1a1a]">
          <Image 
            src={imagenProducto} 
            alt={nombreProducto}
            fill
            className="w-full h-full object-cover"
            priority
          />
          {product.category && (
            <div className="absolute top-4 left-4 px-3 py-1 bg-white/90 dark:bg-black/90 backdrop-blur-sm rounded-full border border-border">
              <span className="text-xs font-semibold text-gray-900 dark:text-white">
                {product.category}
              </span>
            </div>
          )}
        </div>

        <div className="px-4 py-5 space-y-4">
          
          <Link href={`/vendedor/${product.seller.id}`} className="block">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-[#1f1f1f]">
                 <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#ff6b35] to-[#ff8555] flex items-center justify-center text-white font-bold text-sm overflow-hidden flex-shrink-0">
                    {product.seller.avatar ? (
                        <img 
                        src={product.seller.avatar} 
                        alt={nombreVendedor}
                        className="w-full h-full object-cover"
                        />
                    ) : (
                        nombreVendedor.charAt(0).toUpperCase()
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <Store className="w-3.5 h-3.5 text-[#ff6b35]" />
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                            {nombreVendedor}
                        </p>
                    </div>
                </div>
                <button className="text-xs font-medium text-[#ff6b35] hover:text-[#ff8555] transition-colors flex-shrink-0">Ver tienda</button>
            </div>
          </Link>

          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white leading-tight mb-2">
              {nombreProducto}
            </h1>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-bold text-[#ff6b35]">
                  {formatPrice(precioProducto)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Precio por unidad
                </p>
              </div>
               <div className={cn('px-3 py-1.5 rounded-full flex items-center gap-1.5',
                stockProducto > 10 ? 'bg-green-100 dark:bg-green-900/20' : stockProducto > 0 ? 'bg-yellow-100 dark:bg-yellow-900/20' : 'bg-red-100 dark:bg-red-900/20'
              )}>
                <div className={cn('w-2 h-2 rounded-full',
                  stockProducto > 10 ? 'bg-green-500' : stockProducto > 0 ? 'bg-yellow-500' : 'bg-red-500'
                )} />
                <span className={cn('text-xs font-semibold',
                  stockProducto > 10 ? 'text-green-700 dark:text-green-400' : stockProducto > 0 ? 'text-yellow-700 dark:text-yellow-400' : 'text-red-700 dark:text-red-400'
                )}>
                  {stockProducto > 0 ? `${stockProducto} disponibles` : 'Sin stock'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">
              Descripción
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              {descripcionProducto}
            </p>
          </div>

          <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-[#1a1a1a] rounded-lg">
            <Clock className="w-4 h-4 text-[#ff6b35]" />
            <div className="flex-1">
              <p className="text-xs font-semibold text-gray-900 dark:text-white">
                Tiempo de preparación
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                30-45 minutos aproximadamente
              </p>
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3">
              Cantidad
            </label>
            <div className="flex items-center gap-4">
              <div className="flex items-center bg-gray-100 dark:bg-[#1a1a1a] rounded-xl border border-gray-200 dark:border-[#2a2a2a]">
                
                <Button 
                  variant="ghost"
                  size="icon"
                  onClick={decrementQuantity}
                  disabled={quantity <= 1}
                  className="p-3 hover:bg-gray-200 dark:hover:bg-[#2a2a2a] rounded-l-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Minus className="w-5 h-5 text-gray-900 dark:text-white" />
                </Button>

                <div className="px-6 py-3 min-w-[60px] text-center">
                  <span className="text-lg font-bold text-gray-900 dark:text-white">
                    {quantity}
                  </span>
                </div>

                <Button 
                  variant="ghost"
                  size="icon"
                  onClick={incrementQuantity}
                  disabled={quantity >= stockProducto}
                  className="p-3 hover:bg-gray-200 dark:hover:bg-[#2a2a2a] rounded-r-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="w-5 h-5 text-gray-900 dark:text-white" />
                </Button>
              </div>

              <div className="flex-1">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Total
                </p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  {formatPrice(precioProducto * quantity)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {relatedProducts && relatedProducts.length > 0 && (
          <div className="px-4 py-6 bg-gray-50 dark:bg-[#0f0f0f]">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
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

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/95 dark:bg-[#0a0a0a]/95 backdrop-blur-lg border-t border-gray-200 dark:border-[#1f1f1f] z-40">
        <Button 
          onClick={handleAddToCart}
          disabled={stockProducto === 0}
          className="w-full flex items-center justify-center gap-2 bg-[#ff6b35] hover:bg-[#ff8555] disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-xl transition-all active:scale-95 shadow-lg shadow-[#ff6b35]/30"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="text-base">
            {stockProducto > 0 ? 'Agregar al carrito' : 'Sin stock disponible'}
          </span>
        </Button>
      </div>

      {showToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 animate-slide-up">
          <div className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-6 py-3 rounded-full shadow-2xl flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full" />
            <span className="font-semibold text-sm">
              Producto agregado al carrito
            </span>
          </div>
        </div>
      )}

    </div>
  );
}
