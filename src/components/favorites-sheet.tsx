
"use client";

import { useState, useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { useProducts } from '@/hooks/use-products';
import { useSellers } from '@/hooks/use-sellers';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Heart, Loader2, Package, Store, Trash2, X, Search } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { Product, PublicUserProfile } from '@/types';
import { cn } from '@/lib/utils';

function FavoriteProductItem({ product, onRemove, closeSheet }: { product: Product, onRemove: (id: string) => void, closeSheet: () => void }) {
    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };
    const compositeId = `${product.seller.id}_${product.id}`;


    return (
        <div className="bg-gray-100 dark:bg-[#1a1a1a] border border-gray-200 dark:border-[#2a2a2a] rounded-xl p-3 hover:border-primary/30 transition-all">
            <div className="flex gap-3">
                <Link href={`/vendedor/${product.seller.id}/producto/${product.id}`} onClick={closeSheet} className="relative flex-shrink-0">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-200 dark:bg-[#0f0f0f]">
                        <Image
                            src={product.images[0]}
                            alt={product.name}
                            fill
                            className="w-full h-full object-cover"
                        />
                    </div>
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                    <div>
                        <Link href={`/vendedor/${product.seller.id}/producto/${product.id}`} onClick={closeSheet}>
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight line-clamp-2 mb-1 hover:underline">
                                {product.name}
                            </h3>
                        </Link>
                        <Link href={`/vendedor/${product.seller.id}`} onClick={closeSheet}>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate hover:underline">
                                {product.seller.sellerProfile?.storeName}
                            </p>
                        </Link>
                    </div>
                    <p className="text-base font-bold text-primary mt-1">
                        {formatPrice(product.basePrice)}
                    </p>
                </div>
                <button
                    onClick={() => onRemove(compositeId)}
                    className="flex-shrink-0 self-start p-2 hover:bg-gray-200 dark:hover:bg-[#2a2a2a] rounded-lg transition-colors group"
                >
                    <Trash2 className="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-red-400 transition-colors" />
                </button>
            </div>
        </div>
    );
}


function FavoriteSellerItem({ seller, onRemove, closeSheet }: { seller: PublicUserProfile, onRemove: (id: string) => void, closeSheet: () => void }) {
    return (
        <div className="bg-gray-100 dark:bg-[#1a1a1a] border border-gray-200 dark:border-[#2a2a2a] rounded-xl p-3 hover:border-primary/30 transition-all">
            <div className="flex items-center gap-3">
                <Link href={`/vendedor/${seller.id}`} onClick={closeSheet} className="relative flex-shrink-0">
                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white font-bold text-lg overflow-hidden">
                        {seller.sellerProfile?.avatar ? (
                            <Image
                                src={seller.sellerProfile.avatar}
                                alt={seller.sellerProfile.storeName}
                                fill
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            seller.sellerProfile?.storeName.charAt(0).toUpperCase()
                        )}
                    </div>
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <Link href={`/vendedor/${seller.id}`} onClick={closeSheet}>
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight mb-1 truncate hover:underline">
                            {seller.sellerProfile?.storeName}
                        </h3>
                    </Link>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate line-clamp-2">{seller.sellerProfile?.bio || 'Sin descripción'}</p>
                </div>
                <button
                    onClick={() => onRemove(seller.id)}
                    className="flex-shrink-0 self-start p-2 hover:bg-gray-200 dark:hover:bg-[#2a2a2a] rounded-lg transition-colors group"
                >
                    <Trash2 className="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-red-400 transition-colors" />
                </button>
            </div>
        </div>
    );
}

function EmptyState({ title, description, icon, onActionClick }: { title: string, description: string, icon: React.ReactNode, onActionClick: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 animate-fade-in">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-gray-200 to-gray-100 dark:from-[#1f1f1f] dark:to-[#0f0f0f] flex items-center justify-center mb-6 border border-gray-200 dark:border-[#2a2a2a]">
                {icon}
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 text-center">
                {title}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-xs leading-relaxed mb-6">
                {description}
            </p>
             <Button onClick={onActionClick} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold px-6 py-3 rounded-xl transition-all active:scale-95 h-auto">
                <Search className="w-4 h-4" />
                <span className="text-sm">Explorar</span>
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

    const productIds = userProfile?.buyerProfile?.favoriteProducts || [];
    const sellerIds = userProfile?.buyerProfile?.favoriteSellers || [];

    useEffect(() => {
        if (!isSheetOpen || (!productIds.length && !sellerIds.length)) {
            setFavoriteProducts([]);
            setFavoriteSellers([]);
            return;
        }

        const fetchFavorites = async () => {
            setIsLoading(true);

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

            setFavoriteProducts(productResults.filter((p): p is Product => p !== null));
            setFavoriteSellers(sellerResults.filter((s): s is PublicUserProfile => s !== null));
            
            setIsLoading(false);
        };

        if (isSheetOpen) {
          fetchFavorites();
        }

    }, [isSheetOpen, userProfile, getProductById, getSellerById]);

    const handleCloseSheet = () => setIsSheetOpen(false);

    return (
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>{children}</SheetTrigger>
            <SheetContent className="flex w-full flex-col p-0 sm:max-w-lg bg-white dark:bg-[#0a0a0a] border-l border-gray-200 dark:border-[#1f1f1f]">
                
                 <SheetHeader className="sr-only">
                    <SheetTitle>Mis Favoritos</SheetTitle>
                </SheetHeader>

                <header className="sticky top-0 z-10 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-lg">
                    <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-[#1f1f1f]">
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                            Mis Favoritos
                        </h1>
                        <SheetClose asChild>
                            <Button variant="ghost" size="icon" className="p-2 hover:bg-gray-100 dark:hover:bg-[#1f1f1f] rounded-full transition-colors">
                                <X className="w-5 h-5 text-gray-900 dark:text-white" />
                            </Button>
                        </SheetClose>
                    </div>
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

                <div className="flex-1 overflow-hidden">
                    <ScrollArea className="h-full">
                       <main className="px-4 py-6">
                         {activeTab === 'products' && (
                            <>
                                {isLoading ? (
                                    <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-gray-900 dark:text-white" /></div>
                                ) : favoriteProducts.length > 0 ? (
                                    <div className="space-y-3 animate-fade-in">
                                        {favoriteProducts.map((product) => (
                                            <FavoriteProductItem key={product.id} product={product} onRemove={removeFavoriteProduct} closeSheet={handleCloseSheet} />
                                        ))}
                                    </div>
                                ) : (
                                    <EmptyState 
                                        title="Sin productos favoritos" 
                                        description="Guarda productos para verlos aquí y acceder a ellos rápidamente." 
                                        icon={<Package className="w-12 h-12 text-primary" strokeWidth={1.5} />}
                                        onActionClick={handleCloseSheet}
                                    />
                                )}
                            </>
                        )}
                        {activeTab === 'sellers' && (
                           <>
                                {isLoading ? (
                                    <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-gray-900 dark:text-white" /></div>
                                ) : favoriteSellers.length > 0 ? (
                                    <div className="space-y-3 animate-fade-in">
                                        {favoriteSellers.map((seller) => (
                                            <FavoriteSellerItem key={seller.id} seller={seller} onRemove={removeFavoriteSeller} closeSheet={handleCloseSheet} />
                                        ))}
                                    </div>
                                ) : (
                                    <EmptyState 
                                        title="Sin vendedores favoritos" 
                                        description="Guarda vendedores para verlos aquí y encontrar sus productos más fácilmente." 
                                        icon={<Store className="w-12 h-12 text-primary" strokeWidth={1.5} />}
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
    
