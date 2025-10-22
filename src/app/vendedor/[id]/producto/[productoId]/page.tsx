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
import { ArrowLeft, ShoppingCart, Share2, Plus, Minus, Store, MapPin, Clock, Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { CartSheet } from '@/components/cart-sheet';
import { useUser } from '@/hooks/use-user';
import { FavoritesSheet } from '@/components/favorites-sheet';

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
  const { userProfile, addFavoriteProduct, removeFavoriteProduct } = useUser();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [showToast, setShowToast] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  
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
      
      {/* HEADER TRANSPARENTE CON BOTONES CIRCULARES - OCULTO EN MD Y SUPERIOR */}
      <header className="fixed top-0 left-0 right-0 z-50 md:hidden">
        <div className="container mx-auto flex items-center justify-between px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors backdrop-blur-sm"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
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
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#ff6b35] text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartCount}
                    </span>
                )}
                </Button>
            </CartSheet>
          </div>
        </div>
      </header>

      <main className="pt-14 md:pt-0">
        {/* LAYOUT PARA MÓVIL */}
        <div className="block md:hidden">
          <div className="relative w-full aspect-square bg-gray-100 dark:bg-[#1a1a1a]">
            <Image 
              src={imagenesProducto[selectedImageIndex]} 
              alt={nombreProducto}
              fill
              className="w-full h-full object-cover"
              priority
            />
            <Button 
              size="icon"
              variant="ghost"
              onClick={handleFavoriteToggle}
              className="absolute bottom-4 right-4 h-10 w-10 bg-black/30 backdrop-blur-sm rounded-full hover:bg-black/50"
              aria-label="Agregar a favoritos"
            >
              <Heart className={cn('w-5 h-5 transition-all', isFavorited ? 'fill-white text-white' : 'text-white/80')} />
            </Button>
          </div>

          <div className="px-4 py-5 space-y-4">
            <Link href={`/vendedor/${product.seller.id}`} className="block">
              <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-[#1f1f1f]">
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
        </div>

        {/* LAYOUT PARA TABLETS Y PC */}
        <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* COLUMNA IZQUIERDA - IMÁGENES (1/4 del ancho) */}
            <div className="lg:col-span-1 space-y-4">
              {/* IMAGEN PRINCIPAL - MÁS PEQUEÑA */}
              <div className="relative aspect-square bg-gray-100 dark:bg-[#1a1a1a] rounded-2xl overflow-hidden">
                <Image 
                  src={imagenesProducto[selectedImageIndex]} 
                  alt={nombreProducto}
                  fill
                  className="w-full h-full object-cover"
                  priority
                />
                <Button 
                  size="icon"
                  variant="ghost"
                  onClick={handleFavoriteToggle}
                  className="absolute bottom-4 right-4 h-12 w-12 bg-black/30 backdrop-blur-sm rounded-full hover:bg-black/50"
                  aria-label="Agregar a favoritos"
                >
                  <Heart className={cn('w-6 h-6 transition-all', isFavorited ? 'fill-white text-white' : 'text-white/80')} />
                </Button>
              </div>

              {/* MINIATURAS DE IMÁGENES */}
              {imagenesProducto.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {imagenesProducto.map((imagen, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={cn(
                        "flex-shrink-0 relative aspect-square w-16 h-16 bg-gray-100 dark:bg-[#1a1a1a] rounded-xl overflow-hidden border-2 transition-all",
                        selectedImageIndex === index 
                          ? "border-[#ff6b35]" 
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
            </div>

            {/* COLUMNA DERECHA - INFORMACIÓN DEL PRODUCTO (3/4 del ancho) */}
            <div className="lg:col-span-3 space-y-6">
              <Link href={`/vendedor/${product.seller.id}`} className="block">
                <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-[#1f1f1f]">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <Store className="w-4 h-4 text-[#ff6b35]" />
                            <p className="text-base font-semibold text-gray-900 dark:text-white truncate">
                                {nombreVendedor}
                            </p>
                        </div>
                    </div>
                    <button className="text-sm font-medium text-[#ff6b35] hover:text-[#ff8555] transition-colors flex-shrink-0">
                      Ver tienda
                    </button>
                </div>
              </Link>

              <div>
                <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white leading-tight mb-4">
                  {nombreProducto}
                </h1>
                
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-4xl lg:text-5xl font-bold text-[#ff6b35]">
                      {formatPrice(precioProducto)}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Precio por unidad
                    </p>
                  </div>
                  
                  <div className={cn('px-4 py-2 rounded-full flex items-center gap-2',
                    stockProducto > 10 ? 'bg-green-100 dark:bg-green-900/20' : stockProducto > 0 ? 'bg-yellow-100 dark:bg-yellow-900/20' : 'bg-red-100 dark:bg-red-900/20'
                  )}>
                    <div className={cn('w-3 h-3 rounded-full',
                      stockProducto > 10 ? 'bg-green-500' : stockProducto > 0 ? 'bg-yellow-500' : 'bg-red-500'
                    )} />
                    <span className={cn('text-sm font-semibold',
                      stockProducto > 10 ? 'text-green-700 dark:text-green-400' : stockProducto > 0 ? 'text-yellow-700 dark:text-yellow-400' : 'text-red-700 dark:text-red-400'
                    )}>
                      {stockProducto > 0 ? `${stockProducto} disponibles` : 'Sin stock'}
                    </span>
                  </div>
                </div>
              </div>

              {/* SELECTOR DE CANTIDAD Y BOTÓN PARA TABLETS/PC */}
              <div className="space-y-4 max-w-md">
                <label className="block text-lg font-semibold text-gray-900 dark:text-white">
                  Cantidad
                </label>
                <div className="flex items-center gap-6">
                  <div className="flex items-center bg-gray-100 dark:bg-[#1a1a1a] rounded-xl border border-gray-200 dark:border-[#2a2a2a]">
                    
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={decrementQuantity}
                      disabled={quantity <= 1}
                      className="p-4 hover:bg-gray-200 dark:hover:bg-[#2a2a2a] rounded-l-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Minus className="w-6 h-6 text-gray-900 dark:text-white" />
                    </Button>

                    <div className="px-8 py-4 min-w-[80px] text-center">
                      <span className="text-xl font-bold text-gray-900 dark:text-white">
                        {quantity}
                      </span>
                    </div>

                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={incrementQuantity}
                      disabled={quantity >= stockProducto}
                      className="p-4 hover:bg-gray-200 dark:hover:bg-[#2a2a2a] rounded-r-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Plus className="w-6 h-6 text-gray-900 dark:text-white" />
                    </Button>
                  </div>

                  <div className="flex-1">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Total
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {formatPrice(precioProducto * quantity)}
                    </p>
                  </div>
                </div>

                {/* BOTÓN AGREGAR AL CARRITO PARA TABLETS/PC */}
                <Button 
                  onClick={handleAddToCart}
                  disabled={stockProducto === 0}
                  className="w-full max-w-sm flex items-center justify-center gap-3 bg-[#ff6b35] hover:bg-[#ff8555] disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-bold py-5 px-6 rounded-xl transition-all active:scale-95 shadow-lg shadow-[#ff6b35]/30 text-lg"
                >
                  <ShoppingCart className="w-6 h-6" />
                  <span>
                    {stockProducto > 0 ? 'Agregar al carrito' : 'Sin stock disponible'}
                  </span>
                </Button>
              </div>

              {/* DESCRIPCIÓN PARA TABLETS/PC */}
              <div className="pt-6 border-t border-gray-200 dark:border-[#1f1f1f]">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  Descripción
                </h2>
                <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed max-w-3xl">
                  {descripcionProducto}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SECCIÓN PRODUCTOS RELACIONADOS (PARA TODOS LOS DISPOSITIVOS) */}
        {relatedProducts && relatedProducts.length > 0 && (
          <div className="px-4 md:px-6 lg:px-8 py-6 bg-gray-50 dark:bg-[#0f0f0f] mt-8">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white mb-4 md:mb-6">
                También te podría interesar
              </h2>
              <div className="flex gap-3 md:gap-4 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-hide">
                {relatedProducts.map(p => (
                  <RelatedProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* BOTÓN FIJO SOLO PARA MÓVIL - SIN MARCO NEGRO */}
      <div className="fixed bottom-0 left-0 right-0 z-40 block md:hidden">
        <div className="p-4">
          <Button 
            onClick={handleAddToCart}
            disabled={stockProducto === 0}
            className="w-full flex items-center justify-center gap-2 bg-[#ff6b35] hover:bg-[#ff8555] disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-xl transition-all active:scale-95 shadow-2xl shadow-[#ff6b35]/40"
          >
            <ShoppingCart className="w-5 h-5" />
            <span className="text-base">
              {stockProducto > 0 ? 'Agregar al carrito' : 'Sin stock disponible'}
            </span>
          </Button>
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