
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
import { ArrowLeft, ShoppingCart, CheckCircle, XCircle, Share, Store } from 'lucide-react';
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
    <Link href={`/vendedor/${product.sellerId}/producto/${product.id}`} className="block">
        <div className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border hover:border-primary/50 transition-colors">
        <div className="relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden">
            <Image
            src={product.images[0]}
            alt={product.name}
            fill
            className="object-cover"
            />
        </div>
        <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm truncate">{product.name}</h4>
            <p className="text-xs text-muted-foreground truncate">
            {product.seller?.sellerProfile?.storeName}
            </p>
            <p className="text-primary font-semibold text-sm mt-1">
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
  const { addToCart } = useCart();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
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
          // Fetch related products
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
            // Fallback para copiar enlace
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
          quantity: 1,
          basePrice: product.basePrice,
          totalPrice: product.basePrice,
          selected_variants: [],
      })
  }

  if (loading) {
    return <ProductDetailPageSkeleton />;
  }

  if (error) {
    return (
      <div className="bg-background text-foreground min-h-screen flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-destructive mb-4">{error}</h2>
        <Button onClick={() => router.back()}>Volver</Button>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="min-h-screen bg-background text-foreground">
        <header className="fixed md:static top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md md:bg-transparent md:backdrop-blur-none z-20">
            <div className="container h-full mx-auto px-4 flex items-center">
                <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto hover:bg-transparent text-foreground hover:text-primary">
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    <span className="hidden sm:inline">Volver</span>
                </Button>
            </div>
        </header>

        <main className="max-w-4xl mx-auto px-0 sm:px-4 md:px-6 lg:px-8 pb-8 pt-16 md:pt-8">
            <div className="grid grid-cols-1 md:grid-cols-2 md:gap-8 lg:gap-12">
            
            {/* Columna de Imagen */}
            <div className="relative">
                <div className="aspect-square w-full sm:rounded-2xl overflow-hidden bg-muted">
                    <Image
                        src={product.images[0]}
                        alt={product.name}
                        fill
                        className="object-cover"
                        priority
                    />
                </div>
                <button
                    onClick={handleShare}
                    className="absolute top-4 right-4 z-10 w-10 h-10 bg-background/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg border border-border hover:bg-background transition-all active:scale-95"
                >
                    <Share className="w-5 h-5 text-foreground" />
                </button>
            </div>

            {/* Columna de Información */}
            <div className="p-4 sm:p-0 md:py-4 flex flex-col">
                <div className="flex-grow">
                    <Link href={`/vendedor/${product.seller.id}`} className="block text-sm font-medium text-primary hover:underline">
                        <div className="flex items-center gap-2">
                             <Store className="w-4 h-4"/>
                            {product.seller.sellerProfile?.storeName}
                        </div>
                    </Link>

                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mt-2 text-foreground">{product.name}</h1>
                    
                    <p className="text-2xl sm:text-3xl font-bold text-primary mt-4">{formatPrice(product.basePrice)}</p>
                    
                    <div className="flex items-center gap-2 mt-4 p-3 bg-muted/50 rounded-lg">
                        {product.isActive && product.stock > 0 ? (
                             <>
                                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"/>
                                <span className="text-sm text-muted-foreground font-medium">{product.stock} disponibles</span>
                             </>
                        ) : (
                             <>
                                <div className="w-3 h-3 rounded-full bg-red-500"/>
                                <span className="text-sm text-destructive font-medium">Agotado</span>
                             </>
                        )}
                    </div>
                    
                    <div className="mt-6 space-y-2">
                        <h3 className="font-semibold text-lg">Descripción</h3>
                        <p className="text-muted-foreground leading-relaxed">{product.description}</p>
                    </div>
                </div>
                
                <div className="mt-8">
                    <Button 
                        size="lg" 
                        className="w-full rounded-xl h-14 text-base font-bold shadow-lg shadow-primary/20"
                        onClick={handleAddToCart}
                        disabled={!product.isActive || product.stock <= 0}
                    >
                        <ShoppingCart className="w-5 h-5 mr-3"/>
                        Agregar al carrito
                    </Button>
                </div>
            </div>
            </div>

            {/* Productos Relacionados */}
            {relatedProducts.length > 0 && (
                <section className="mt-16 lg:mt-24 border-t border-border pt-8 sm:pt-12 px-4 sm:px-0">
                    <h2 className="text-xl font-bold mb-6">También te podría interesar</h2>
                    <div className="grid grid-cols-1 gap-3">
                        {relatedProducts.map(p => (
                            <RelatedProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )}
        </main>
    </div>
  );
}

    