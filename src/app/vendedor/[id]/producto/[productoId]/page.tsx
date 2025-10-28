
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useProducts } from '@/hooks/use-products';
import { useCart } from '@/hooks/use-cart';
import type { Product } from '@/types';
import { AuthLoader } from '@/components/auth-loader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, ShoppingCart, Share2, Plus, Minus, Store, Heart, Truck, Shield, ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { CartSheet } from '@/components/cart-sheet';
import { useUser } from '@/hooks/use-user';
import { FavoritesSheet } from '@/components/favorites-sheet';

function ProductDetailPageSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
      <div className="flex items-center mb-6">
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        <div className="space-y-4">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="flex gap-2">
            <Skeleton className="h-20 w-20 rounded-xl" />
            <Skeleton className="h-20 w-20 rounded-xl" />
            <Skeleton className="h-20 w-20 rounded-xl" />
          </div>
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
    <Link href={`/vendedor/${product.sellerId}/producto/${product.id}`} className="block flex-shrink-0 w-48">
        <div className="bg-white dark:bg-neutral-card rounded-xl overflow-hidden border border-gray-200 dark:border-neutral-border hover:border-primary/50 transition-all shadow-sm hover:shadow-md">
          <div className="relative aspect-square bg-gray-100 dark:bg-neutral-dark">
            <Image
            src={product.images[0]}
            alt={product.name}
            fill
            className="w-full h-full object-cover"
            />
          </div>
          
          <div className="p-3">
            <p className="text-xs font-medium text-gray-600 dark:text-neutral-text mb-1 line-clamp-1">
              {product.seller?.sellerProfile?.storeName}
            </p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white line-clamp-2 mb-2 leading-tight min-h-[2.5rem]">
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

function ImageLightbox({ images, selectedIndex, onClose, onSelectIndex }: { images: string[], selectedIndex: number, onClose: () => void, onSelectIndex: (index: number) => void }) {
  const handleNext = () => {
    onSelectIndex((selectedIndex + 1) % images.length);
  };

  const handlePrev = () => {
    onSelectIndex((selectedIndex - 1 + images.length) % images.length);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center animate-in fade-in-0" onClick={onClose}>
      <div className="relative w-full h-full max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
        
        {/* Close Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute -top-10 right-0 z-10 h-10 w-10 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white"
        >
          <X className="h-6 w-6" />
        </Button>
        
        {/* Image */}
        <div className="relative w-full h-full flex items-center justify-center">
            <Image
                src={images[selectedIndex]}
                alt={`Vista ampliada ${selectedIndex + 1}`}
                fill
                className="object-contain"
            />
        </div>

        {/* Prev Button */}
        {images.length > 1 && (
            <Button
                variant="ghost"
                size="icon"
                onClick={handlePrev}
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 h-12 w-12 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white"
            >
                <ChevronLeft className="h-8 w-8" />
            </Button>
        )}

        {/* Next Button */}
        {images.length > 1 && (
            <Button
                variant="ghost"
                size="icon"
                onClick={handleNext}
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 h-12 w-12 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white"
            >
                <ChevronRight className="h-8 w-8" />
            </Button>
        )}
      </div>
    </div>
  );
}


export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { getProductById } = useProducts();
  const { addToCart, cartCount } = useCart();
  const { toast } = useToast();
  const { userProfile, addFavoriteProduct, removeFavoriteProduct } = useUser();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [showToast, setShowToast] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  
  const vendedorId = params.id as string;
  const productoId = params.productoId as string;
  const favoriteProductId = `${vendedorId}_${productoId}`;

  const isFavorited = useMemo(() => 
    userProfile?.buyerProfile?.favoriteProducts?.includes(favoriteProductId) ?? false,
    [userProfile, favoriteProductId]
  );

  const handleFavoriteToggle = () => {
      if (!userProfile) {
          toast({
              variant: "destructive",
              title: "Inicia sesión",
              description: "Debes iniciar sesión para guardar favoritos.",
          });
          return;
      }
      if (isFavorited) {
          removeFavoriteProduct(favoriteProductId);
      } else {
          addFavoriteProduct(favoriteProductId);
      }
  };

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
  const imagenesProducto = product?.images || ['/placeholder.jpg'];
  const descripcionProducto = product?.description || 'Sin descripción disponible';
  const nombreVendedor = product?.seller?.sellerProfile?.storeName || 'Vendedor';
  const precioEnvio = product?.seller?.sellerProfile?.shippingPrice;
  
  const formatPrice = (price: number) => {
    return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
  };

  const formatShippingPrice = (price?: number) => {
    if (price !== undefined && price > 0) {
        return formatPrice(price);
    }
    return "A consultar";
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
      <div className="bg-white dark:bg-neutral-darkest text-gray-900 dark:text-white min-h-screen flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-destructive mb-4">{error || "Producto no disponible"}</h2>
        <Button onClick={() => router.back()}>Volver</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-darkest pb-24">
      
      {isLightboxOpen && (
        <ImageLightbox 
            images={imagenesProducto}
            selectedIndex={selectedImageIndex}
            onClose={() => setIsLightboxOpen(false)}
            onSelectIndex={setSelectedImageIndex}
        />
      )}
      
      {/* HEADER TRANSPARENTE CON BOTONES CIRCULARES */}
      <header className="fixed top-0 left-0 right-0 z-50">
        <div className="container mx-auto flex items-center justify-between px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm"
          >
            <ArrowLeft className="h-5 w-5 text-white" />
          </Button>

          <div className="flex items-center gap-2">
            <FavoritesSheet>
                <Button
                    variant="ghost"
                    size="icon"
                    className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm"
                >
                    <Heart className="w-5 h-5 text-white" />
                </Button>
            </FavoritesSheet>

            <Button variant="ghost" size="icon" onClick={handleShare} className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm">
              <Share2 className="w-5 h-5 text-white" />
            </Button>

            <CartSheet>
                <Button variant="ghost" size="icon" className="relative p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm">
                <ShoppingCart className="w-5 h-5 text-white" />
                {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartCount}
                    </span>
                )}
                </Button>
            </CartSheet>
          </div>
        </div>
      </header>

      <main className="md:pt-0">
        {/* LAYOUT PARA MÓVIL Y TABLET PEQUEÑA */}
        <div className="block md:hidden">
          <div
            className="relative w-full aspect-square bg-gray-100 dark:bg-neutral-dark block cursor-zoom-in rounded-b-3xl"
            onClick={() => setIsLightboxOpen(true)}
          >
            <Image 
              src={imagenesProducto[selectedImageIndex]} 
              alt={nombreProducto}
              fill
              className="w-full h-full object-cover rounded-b-3xl"
              priority
            />
            <Button 
              size="icon"
              variant="ghost"
              onClick={(e) => { e.stopPropagation(); handleFavoriteToggle(); }}
              className="absolute bottom-4 right-4 h-10 w-10 bg-black/30 backdrop-blur-sm rounded-full hover:bg-black/50"
              aria-label="Agregar a favoritos"
            >
              <Heart className={cn('w-5 h-5 transition-all', isFavorited ? 'fill-white text-white' : 'text-white/80')} />
            </Button>
          </div>

          <div className="px-4 py-5 space-y-4">
            <Link href={`/vendedor/${product.seller.id}`} className="block">
              <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-neutral-border">
                  <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                          <Store className="w-3.5 h-3.5 text-primary" />
                          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                              {nombreVendedor}
                          </p>
                      </div>
                  </div>
                  <button className="text-xs font-medium text-primary hover:text-primary/80 transition-colors flex-shrink-0">Ver tienda</button>
              </div>
            </Link>

            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white leading-tight mb-2">
                {nombreProducto}
              </h1>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold text-primary">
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

            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <Truck className="w-4 h-4" />
              <span>Envío: {formatShippingPrice(precioEnvio)}</span>
            </div>

            <div className="pt-2">
              <h2 className="text-base font-bold text-gray-900 dark:text-white mb-2">
                Descripción
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                {descripcionProducto}
              </p>
            </div>

            <div className="pt-2">
              <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3">
                Cantidad
              </label>
              <div className="flex items-center gap-4">
                <div className="flex items-center bg-gray-100 dark:bg-neutral-dark rounded-xl border border-gray-200 dark:border-neutral-border">
                  
                  <Button 
                    variant="ghost"
                    size="icon"
                    onClick={decrementQuantity}
                    disabled={quantity <= 1}
                    className="p-3 hover:bg-gray-200 dark:hover:bg-neutral-card rounded-l-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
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
                    className="p-3 hover:bg-gray-200 dark:hover:bg-neutral-card rounded-r-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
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
        </div>

        {/* LAYOUT PARA PC Y TABLET GRANDE */}
        <div className="hidden md:block">
          <div className="max-w-7xl mx-auto px-8 py-8">
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-6">
              <button onClick={() => router.back()} className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
                Volver
              </button>
              <span>/</span>
              <Link href={`/vendedor/${product.seller.id}`} className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
                {nombreVendedor}
              </Link>
              <span>/</span>
              <span className="text-gray-900 dark:text-white font-medium">{nombreProducto}</span>
            </div>

            <div className="grid grid-cols-12 gap-8">
              <div className="col-span-7">
                 <div className="flex gap-6">
                  {imagenesProducto.length > 1 && (
                    <div className="flex flex-col gap-3 flex-shrink-0">
                      {imagenesProducto.map((imagen, index) => (
                        <button
                          key={index}
                          onClick={() => setSelectedImageIndex(index)}
                          className={cn(
                            "relative w-20 h-20 bg-gray-100 dark:bg-neutral-dark rounded-lg overflow-hidden border-2 transition-all",
                            selectedImageIndex === index 
                              ? "border-primary" 
                              : "border-transparent hover:border-gray-300 dark:hover:border-gray-600"
                          )}
                        >
                          <Image
                            src={imagen}
                            alt={`${nombreProducto} ${index + 1}`}
                            fill
                            className="object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex-1">
                    <div 
                      className="relative aspect-square bg-gray-100 dark:bg-neutral-dark rounded-2xl overflow-hidden w-full h-full block cursor-zoom-in"
                      onClick={() => setIsLightboxOpen(true)}
                    >
                      <Image 
                        src={imagenesProducto[selectedImageIndex]} 
                        alt={nombreProducto}
                        fill
                        className="w-full h-full object-contain"
                        priority
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 bg-background p-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Descripción del producto</h2>
                  <div className="prose prose-gray dark:prose-invert max-w-none">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-lg">
                      {descripcionProducto}
                    </p>
                  </div>
                </div>

              </div>

              <div className="col-span-5">
                <div className="sticky top-8 space-y-6">
                  <div className="space-y-2">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Nuevo | {stockProducto} disponibles</p>
                    <Link href={`/vendedor/${product.seller.id}`} className="flex items-center gap-2 group">
                      <Store className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium text-primary group-hover:text-primary/80 transition-colors">
                        {nombreVendedor}
                      </span>
                      <ArrowRight className="w-3 h-3 text-primary group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>

                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white leading-tight">
                    {nombreProducto}
                  </h1>

                  <div className="space-y-2">
                    <p className="text-4xl font-bold text-primary">
                      {formatPrice(precioProducto)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                    <Truck className="w-5 h-5" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">Costo de envío</p>
                      <p className="text-sm">{formatShippingPrice(precioEnvio)}</p>
                    </div>
                  </div>
                  
                   <div className="space-y-4">
                    <div className="space-y-3">
                      <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                        Cantidad
                      </label>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center bg-gray-100 dark:bg-neutral-dark rounded-xl border border-gray-200 dark:border-neutral-border">
                          <Button 
                            variant="ghost"
                            size="icon"
                            onClick={decrementQuantity}
                            disabled={quantity <= 1}
                            className="p-3 hover:bg-gray-200 dark:hover:bg-neutral-card rounded-l-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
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
                            className="p-3 hover:bg-gray-200 dark:hover:bg-neutral-card rounded-r-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-5 h-5 text-gray-900 dark:text-white" />
                          </Button>
                        </div>

                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Total
                          </p>
                          <p className="text-xl font-bold text-gray-900 dark:text-white">
                            {formatPrice(precioProducto * quantity)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <Button 
                      onClick={handleAddToCart}
                      disabled={stockProducto === 0}
                      className="w-full flex items-center justify-center gap-3 bg-primary hover:bg-primary/90 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-xl transition-all active:scale-95 shadow-lg shadow-primary/30 text-lg h-14"
                    >
                      <ShoppingCart className="w-6 h-6" />
                      <span>
                        {stockProducto > 0 ? 'Agregar al carrito' : 'Sin stock disponible'}
                      </span>
                    </Button>

                    <div className="flex gap-3">
                      <Button 
                        variant="outline"
                        onClick={handleFavoriteToggle}
                        className="flex-1 border-gray-300 dark:border-neutral-border text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-dark"
                      >
                        <Heart className={cn('w-5 h-5 mr-2', isFavorited ? 'fill-red-500 text-red-500' : '')} />
                        Favorito
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={handleShare}
                        className="flex-1 border-gray-300 dark:border-neutral-border text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-dark"
                      >
                        <Share2 className="w-5 h-5 mr-2" />
                        Compartir
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-neutral-dark rounded-xl border border-gray-200 dark:border-neutral-border">
                    <Shield className="w-5 h-5 text-primary" />
                    <p className="font-semibold text-gray-900 dark:text-white">Compra protegida</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {relatedProducts && relatedProducts.length > 0 && (
          <div className="px-4 md:px-8 py-8 bg-gray-50 dark:bg-neutral-darkest mt-8 md:mt-12">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white mb-6 md:mb-8">
                Productos relacionados
              </h2>
              <div className="flex gap-4 md:gap-6 overflow-x-auto pb-4 scrollbar-hide">
                {relatedProducts.map(p => (
                  <RelatedProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* BOTÓN FIJO SOLO PARA MÓVIL */}
      <div className="fixed bottom-0 left-0 right-0 z-40 block md:hidden pointer-events-none">
         <div className="p-4 bg-gradient-to-t from-background via-background/80 to-transparent backdrop-blur-sm [mask-image:linear-gradient(to_top,black_60%,transparent_100%)]">
          <div className="pointer-events-auto">
            <Button 
              onClick={handleAddToCart}
              disabled={stockProducto === 0}
              className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-full transition-all active:scale-95 shadow-2xl shadow-primary/40 text-base h-12"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>
                {stockProducto > 0 ? 'Agregar al carrito' : 'Sin stock disponible'}
              </span>
            </Button>
          </div>
        </div>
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
