
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useProducts } from '@/hooks/use-products';
import { useCart } from '@/hooks/use-cart';
import type { Product, PublicUserProfile } from '@/types';
import { AuthLoader } from '@/components/auth-loader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { ArrowLeft, ShoppingCart, CheckCircle, XCircle, Clock, Star, Store } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProductCard } from '@/components/product-card';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

function ProductDetailPageSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6">
      <Skeleton className="h-8 w-32 mb-8" />
      <div className="flex flex-col md:flex-row md:gap-8 lg:gap-12">
        <div className="md:w-1/2 lg:w-3/5">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="flex gap-2 mt-4">
            <Skeleton className="w-20 h-20 rounded-xl" />
            <Skeleton className="w-20 h-20 rounded-xl" />
            <Skeleton className="w-20 h-20 rounded-xl" />
          </div>
        </div>
        <div className="md:w-1/2 lg:w-2/5 mt-6 md:mt-0">
          <Skeleton className="h-10 w-3/4 mb-3" />
          <Skeleton className="h-6 w-1/4 mb-6" />
          <Skeleton className="h-5 w-full mb-2" />
          <Skeleton className="h-5 w-full mb-2" />
          <Skeleton className="h-5 w-3/4 mb-8" />
          <Skeleton className="h-14 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { getProductById } = useProducts();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const vendedorId = params.vendedorId as string;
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
    return (
        <div className="bg-black text-white min-h-screen">
            <ProductDetailPageSkeleton />
        </div>
    );
  }

  if (error) {
    return (
      <div className="bg-black text-white min-h-screen flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-destructive mb-4">{error}</h2>
        <Button onClick={() => router.back()}>Volver</Button>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="bg-black text-white min-h-screen">
      <header className="fixed top-0 left-0 right-0 h-16 bg-black/50 backdrop-blur-md z-20 md:hidden">
        <div className="container h-full mx-auto px-4 flex items-center">
            <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto">
                <ArrowLeft className="w-5 h-5 mr-2" />
                Volver
            </Button>
        </div>
      </header>
      <main className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 pt-20 md:pt-8">
        <Button variant="link" onClick={() => router.back()} className="hidden md:flex items-center text-muted-foreground p-0 mb-8 h-auto hover:text-white">
          <ArrowLeft className="w-5 h-5 mr-2" />
          Volver a la tienda
        </Button>
        <div className="flex flex-col md:flex-row md:gap-8 lg:gap-16">
          {/* --- Galería de Imágenes --- */}
          <div className="md:w-1/2 lg:w-3/5">
             <Carousel className="w-full">
                <CarouselContent>
                    {product.images.map((img, index) => (
                    <CarouselItem key={index}>
                        <div className="aspect-square relative rounded-2xl overflow-hidden bg-neutral-darker">
                        <Image
                            src={img}
                            alt={`${product.name} - imagen ${index + 1}`}
                            fill
                            className="object-cover"
                            priority={index === 0}
                        />
                        </div>
                    </CarouselItem>
                    ))}
                </CarouselContent>
                <CarouselPrevious className="left-2 hidden sm:flex" />
                <CarouselNext className="right-2 hidden sm:flex" />
            </Carousel>
          </div>

          {/* --- Información de Producto --- */}
          <div className="md:w-1/2 lg:w-2/5 mt-6 md:mt-0 flex flex-col">
            <div className="flex-grow">
                <Link href={`/vendedor/${product.seller.id}`} className="text-sm font-medium text-primary hover:underline">{product.seller.sellerProfile?.storeName}</Link>
                <h1 className="text-3xl lg:text-4xl font-bold mt-1 text-white">{product.name}</h1>
                <p className="text-3xl font-bold text-primary mt-4">{formatPrice(product.basePrice)}</p>
                <div className="flex items-center gap-2 mt-4">
                    {product.isActive && product.stock > 0 ? (
                        <Badge variant="outline" className="text-green-400 border-green-400/50"><CheckCircle className="w-4 h-4 mr-2"/>Disponible</Badge>
                    ) : (
                        <Badge variant="destructive"><XCircle className="w-4 h-4 mr-2"/>No disponible</Badge>
                    )}
                    <span className="text-sm text-muted-foreground">Stock: {product.stock}</span>
                </div>
                <p className="mt-6 text-muted-foreground leading-relaxed">{product.description}</p>
            </div>
            
            <div className="mt-8">
                <Button 
                    size="lg" 
                    className="w-full rounded-full h-14 text-base font-bold"
                    onClick={handleAddToCart}
                    disabled={!product.isActive || product.stock <= 0}
                >
                    <ShoppingCart className="w-5 h-5 mr-3"/>
                    Agregar al carrito
                </Button>
            </div>
          </div>
        </div>

        {/* --- Productos Relacionados --- */}
        {relatedProducts.length > 0 && (
            <section className="mt-16 lg:mt-24 border-t border-neutral-dark pt-12">
                <h2 className="text-2xl font-bold mb-8">También te podría interesar</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {relatedProducts.map(p => (
                        <ProductCard key={p.id} product={p} />
                    ))}
                </div>
            </section>
        )}
      </main>
    </div>
  );
}
