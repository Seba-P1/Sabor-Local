"use client";

import { useState, useEffect, useMemo } from 'react';
import { useUser } from '@/hooks/use-user';
import { useProducts } from '@/hooks/use-products';
import { useSellers } from '@/hooks/use-sellers';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Heart, Loader2, Package, Store, Trash2, X, Search, Bike, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { Product, PublicUserProfile } from '@/types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ChefHat } from 'lucide-react';

function FavoriteProductItem({ product, onRemove, closeSheet }: { product: Product, onRemove: (id: string) => void, closeSheet: () => void }) {
    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };
    const compositeId = `${product.seller.id}_${product.id}`;

    const handleRemoveClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        onRemove(compositeId);
    };

    return (
        <div className="bg-transparent border border-transparent rounded-xl p-3 hover:bg-gray-100/50 dark:hover:bg-[#1a1a1a]/50 transition-all">
            <div className="flex gap-3 h-[80px]">
                {/* IMAGEN con bordes redondeados y botón eliminar */}
                <div className="relative flex-shrink-0">
                    <Link href={`/vendedor/${product.seller.id}/producto/${product.id}`} onClick={closeSheet}>
                        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-200 dark:bg-[#0f0f0f] shadow-sm">
                            <Image
                                src={product.images[0]}
                                alt={product.name}
                                width={80}
                                height={80}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    </Link>
                    {/* BOTÓN ELIMINAR - Esquina inferior izquierda */}
                    <button
                        onClick={handleRemoveClick}
                        className="absolute -bottom-1 -left-1 p-1.5 bg-white dark:bg-[#1a1a1a] hover:bg-gray-100 dark:hover:bg-[#2a2a2a] rounded-full shadow-md transition-colors group border border-gray-200 dark:border-[#2a2a2a]"
                    >
                        <Trash2 className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 group-hover:text-red-400 transition-colors" />
                    </button>
                </div>

                {/* INFORMACIÓN - Ocupa todo el espacio disponible */}
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0 pr-0">
                    <div className="space-y-0.5 flex-1 overflow-hidden">
                        {/* Nombre del producto */}
                        <Link href={`/vendedor/${product.seller.id}/producto/${product.id}`} onClick={closeSheet}>
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight line-clamp-1 hover:underline">
                                {product.name}
                            </h3>
                        </Link>
                        
                        {/* Vendedor */}
                        <Link href={`/vendedor/${product.seller.id}`} onClick={closeSheet}>
                            <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 hover:underline leading-tight">
                                {product.seller.sellerProfile?.storeName}
                            </p>
                        </Link>

                        {/* Descripción del producto - Espaciado interlineal reducido */}
                        {product.description && (
                            <p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-2 leading-[1.3]">
                                {product.description}
                            </p>
                        )}
                    </div>

                    {/* Precio - Margen reducido */}
                    <p className="text-sm font-bold text-primary mt-0 line-clamp-1">
                        {formatPrice(product.basePrice)}
                    </p>
                </div>
            </div>
        </div>
    );
}

function FavoriteSellerItem({ seller, onRemove, closeSheet }: { seller: PublicUserProfile, onRemove: (id: string) => void, closeSheet: () => void }) {
    
    const handleRemoveClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        onRemove(seller.id);
    };
    
    return (
      <div className="bg-transparent border border-transparent rounded-xl p-3 hover:bg-gray-100/50 dark:hover:bg-[#1a1a1a]/50 transition-all">
        <Link href={`/vendedor/${seller.id}`} onClick={closeSheet} className="flex items-start gap-3 h-full">
            <div className="relative h-24 w-24 flex-shrink-0">
                <Avatar className="h-full w-full rounded-xl border-2 border-gray-200 dark:border-neutral-border">
                    <AvatarImage src={seller.sellerProfile?.avatar || undefined} alt={seller.name} className="object-cover" />
                    <AvatarFallback className="rounded-xl text-xl bg-gray-200 dark:bg-neutral-dark text-gray-900 dark:text-white"><ChefHat /></AvatarFallback>
                </Avatar>
            </div>
            <div className="flex-grow min-w-0 flex flex-col h-full">
                <p className="font-semibold text-base leading-tight truncate text-gray-900 dark:text-white mb-1">{seller.sellerProfile?.storeName || seller.name}</p>
                <div className="h-full flex flex-col justify-between">
                    <p className="text-xs text-gray-600 dark:text-neutral-text line-clamp-2 mt-1">{seller.sellerProfile?.bio || 'Vendedor local apasionado.'}</p>
                    <div className="flex items-center justify-between mt-auto pt-1">
                        <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
                            <div className="flex items-center gap-1">
                                <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                <span className="text-xs font-bold">
                                    {(seller.sellerProfile?.reputation?.count ?? 0) > 0 ? (seller.sellerProfile?.reputation?.average ?? 0).toFixed(1) : '0.0'}
                                </span>
                            </div>
                            <span className="text-gray-400 dark:text-gray-600">-</span>
                            <div className="flex items-center gap-1">
                                <Bike className="h-4 w-4 text-primary" />
                                <span className="text-xs font-bold">
                                    ${seller.sellerProfile?.shippingPrice || 0}
                                </span>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleRemoveClick}
                            className="h-7 w-7 rounded-full p-0 flex-shrink-0 hover:bg-gray-100 dark:hover:bg-neutral-dark"
                        >
                            <Heart className={'h-4 w-4 fill-red-500 text-red-500'} />
                        </Button>
                    </div>
                </div>
            </div>
        </Link>
      </div>
    );
}

function EmptyState({ title, description, icon, onActionClick }: { title: string, description: string, icon: React.ReactNode, onActionClick: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[50vh] px-5 animate-fade-in">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gray-200 to-gray-100 dark:from-[#1f1f1f] dark:to-[#0f0f0f] flex items-center justify-center mb-5 border border-gray-200 dark:border-[#2a2a2a]">
                {icon}
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2 text-center">
                {title}
            </h2>
            <p className="text-[13px] text-gray-500 dark:text-gray-400 text-center max-w-[280px] leading-relaxed mb-5">
                {description}
            </p>
            <Button onClick={onActionClick} className="flex items-center gap-1.5 bg-primary hover:bg-primary/90 text-white font-semibold px-5 py-2.5 rounded-lg transition-all active:scale-95 h-auto">
                <Search className="w-4 h-4" />
                <span className="text-[13px]">Explorar</span>
            </Button>
        </div>
    );
}

export function FavoritesSheet({ children }: { children: React.ReactNode }) {
    const { userProfile, removeFavoriteProduct, removeFavoriteSeller } = useUser();
    const { getProductById } = useProducts();
    const { getSellerById } = useSellers();
    
    const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);
    const [favoriteSellers, setFavoriteSellers] = useState<PublicUserProfile[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('products');

    // Memoizar los IDs para evitar cambios en cada render
    const productIds = useMemo(() => 
        userProfile?.buyerProfile?.favoriteProducts || [], 
        [userProfile?.buyerProfile?.favoriteProducts]
    );
    
    const sellerIds = useMemo(() => 
        userProfile?.buyerProfile?.favoriteSellers || [], 
        [userProfile?.buyerProfile?.favoriteSellers]
    );

    useEffect(() => {
        if (!isSheetOpen) {
            return;
        }

        if (productIds.length === 0 && sellerIds.length === 0) {
            setFavoriteProducts([]);
            setFavoriteSellers([]);
            setIsLoading(false);
            return;
        }

        let isMounted = true;

        const fetchFavorites = async () => {
            if (!isMounted) return;
            
            setIsLoading(true);

            try {
                const productPromises = productIds.map(id => {
                    const [sellerId, productId] = id.split('_');
                    if (sellerId && productId) {
                        return getProductById(sellerId, productId);
                    }
                    return Promise.resolve(null);
                });
                
                const sellerPromises = sellerIds.map(id => getSellerById(id));

                const [productResults, sellerResults] = await Promise.all([
                    Promise.all(productPromises),
                    Promise.all(sellerPromises),
                ]);

                if (isMounted) {
                    setFavoriteProducts(productResults.filter((p): p is Product => p !== null));
                    setFavoriteSellers(sellerResults.filter((s): s is PublicUserProfile => s !== null));
                    setIsLoading(false);
                }
            } catch (error) {
                console.error('Error fetching favorites:', error);
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        fetchFavorites();

        return () => {
            isMounted = false;
        };
    }, [isSheetOpen, productIds, sellerIds, getProductById, getSellerById]);

    const handleCloseSheet = () => setIsSheetOpen(false);

    return (
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>{children}</SheetTrigger>
            <SheetContent className="flex w-full flex-col p-0 sm:max-w-lg bg-white dark:bg-[#0a0a0a] border-l border-gray-200 dark:border-[#1f1f1f]">
                
                <SheetHeader className="sr-only">
                    <SheetTitle>Mis Favoritos</SheetTitle>
                </SheetHeader>

                {/* HEADER */}
                <header className="sticky top-0 z-50 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-[#1f1f1f]">
                    <div className="flex items-center justify-between px-3 py-3">
                        <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                            Mis Favoritos
                        </h1>
                        <SheetClose asChild>
                            <Button variant="ghost" size="icon" className="p-2 hover:bg-gray-100 dark:hover:bg-[#1f1f1f] rounded-full transition-colors">
                                <X className="w-[18px] h-[18px] text-gray-900 dark:text-white" />
                            </Button>
                        </SheetClose>
                    </div>
                    
                    {/* TABS */}
                    <div className="flex border-b border-gray-200 dark:border-[#1f1f1f]">
                        <button
                            onClick={() => setActiveTab('products')}
                            className={cn(
                                'flex-1 relative py-3 px-4 text-sm font-semibold transition-all duration-300',
                                activeTab === 'products' ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                            )}
                        >
                            Productos
                            {activeTab === 'products' && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-orange-400 animate-slide-in" />
                            )}
                        </button>
                        <button
                            onClick={() => setActiveTab('sellers')}
                            className={cn(
                                'flex-1 relative py-3 px-4 text-sm font-semibold transition-all duration-300',
                                activeTab === 'sellers' ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                            )}
                        >
                            Vendedores
                            {activeTab === 'sellers' && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-orange-400 animate-slide-in" />
                            )}
                        </button>
                    </div>
                </header>

                {/* CONTENIDO */}
                <div className="flex-1 overflow-hidden">
                    <ScrollArea className="h-full">
                        <main className="px-3 py-4">
                            {activeTab === 'products' && (
                                <>
                                    {isLoading ? (
                                        <div className="flex-1 flex items-center justify-center py-8">
                                            <Loader2 className="animate-spin h-8 w-8 text-gray-900 dark:text-white" />
                                        </div>
                                    ) : favoriteProducts.length > 0 ? (
                                        <div className="space-y-2.5 animate-fade-in">
                                            {favoriteProducts.map((product) => (
                                                <FavoriteProductItem 
                                                    key={`${product.seller.id}_${product.id}`}
                                                    product={product} 
                                                    onRemove={removeFavoriteProduct} 
                                                    closeSheet={handleCloseSheet} 
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyState 
                                            title="Sin productos favoritos" 
                                            description="Guarda productos para verlos aquí y acceder a ellos rápidamente." 
                                            icon={<Package className="w-10 h-10 text-primary" strokeWidth={1.5} />}
                                            onActionClick={handleCloseSheet}
                                        />
                                    )}
                                </>
                            )}
                            {activeTab === 'sellers' && (
                                <>
                                    {isLoading ? (
                                        <div className="flex-1 flex items-center justify-center py-8">
                                            <Loader2 className="animate-spin h-8 w-8 text-gray-900 dark:text-white" />
                                        </div>
                                    ) : favoriteSellers.length > 0 ? (
                                        <div className="space-y-2.5 animate-fade-in">
                                            {favoriteSellers.map((seller) => (
                                                <FavoriteSellerItem 
                                                    key={seller.id} 
                                                    seller={seller} 
                                                    onRemove={removeFavoriteSeller} 
                                                    closeSheet={handleCloseSheet} 
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyState 
                                            title="Sin vendedores favoritos" 
                                            description="Guarda vendedores para verlos aquí y encontrar sus productos más fácilmente." 
                                            icon={<Store className="w-10 h-10 text-primary" strokeWidth={1.5} />}
                                            onActionClick={handleCloseSheet}
                                        />
                                    )}
                                </>
                            )}
                        </main>
                    </ScrollArea>
                </div>

            </SheetContent>
        </Sheet>
    );
}
