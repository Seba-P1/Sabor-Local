
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useUser } from '@/hooks/use-user';
import { useProducts } from '@/hooks/use-products';
import { useSellers } from '@/hooks/use-sellers';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Heart, Loader2, Package, Store, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { Product, PublicUserProfile } from '@/types';

function FavoriteProductItem({ product, onRemove }: { product: Product, onRemove: (id: string) => void }) {
    const formatPrice = (price: number) => {
        return price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };

    return (
        <div className="flex items-start space-x-4">
            <div className="relative h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0 overflow-hidden rounded-md">
                <Image src={product.images[0]} alt={product.name} fill className="object-cover" />
            </div>
            <div className="flex flex-1 flex-col gap-1 self-start">
                <Link href={`/vendedor/${product.seller.id}/producto/${product.id}`} className="font-medium line-clamp-1 hover:underline">
                    {product.name}
                </Link>
                <p className="text-sm text-muted-foreground">{product.seller.sellerProfile?.storeName}</p>
                <div className="flex items-center justify-between mt-1">
                    <span className="font-semibold">{formatPrice(product.basePrice)}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => onRemove(product.id)}>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}

function FavoriteSellerItem({ seller, onRemove }: { seller: PublicUserProfile, onRemove: (id: string) => void }) {
    return (
        <div className="flex items-start space-x-4">
            <div className="relative h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                {seller.sellerProfile?.avatar && (
                    <Image src={seller.sellerProfile.avatar} alt={seller.sellerProfile.storeName} fill className="object-cover" />
                )}
            </div>
            <div className="flex flex-1 flex-col gap-1 self-start">
                <Link href={`/vendedor/${seller.id}`} className="font-medium line-clamp-1 hover:underline">
                    {seller.sellerProfile?.storeName}
                </Link>
                <p className="text-sm text-muted-foreground">{seller.sellerProfile?.bio}</p>
                 <div className="flex items-center justify-end mt-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => onRemove(seller.id)}>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}

function EmptyState({ title, description, icon }: { title: string, description: string, icon: React.ReactNode }) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center p-6">
            {icon}
            <h3 className="font-semibold text-lg">{title}</h3>
            <p className="text-sm text-muted-foreground">{description}</p>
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
                const [sellerId, productId] = id.split('_'); // Assuming format is 'sellerId_productId'
                if (sellerId && productId) {
                    return getProductById(sellerId, productId);
                }
                console.warn("Invalid favorite product ID format:", id);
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

        fetchFavorites();

    }, [isSheetOpen, userProfile, getProductById, getSellerById]);


    return (
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>{children}</SheetTrigger>
            <SheetContent className="flex w-full flex-col p-0 sm:max-w-lg">
                <SheetHeader className="p-4 sm:p-6 pb-0">
                    <SheetTitle>Mis Favoritos</SheetTitle>
                </SheetHeader>
                <Tabs defaultValue="products" className="flex-1 flex flex-col overflow-hidden">
                    <TabsList className="grid w-full grid-cols-2 mt-4 px-4 sm:px-6">
                        <TabsTrigger value="products">Productos</TabsTrigger>
                        <TabsTrigger value="sellers">Vendedores</TabsTrigger>
                    </TabsList>
                    <TabsContent value="products" className="flex-1 flex flex-col overflow-hidden">
                        {isLoading ? (
                            <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>
                        ) : favoriteProducts.length > 0 ? (
                            <ScrollArea className="flex-1">
                                <div className="flex flex-col gap-6 p-4 sm:p-6">
                                    {favoriteProducts.map((product) => (
                                        <FavoriteProductItem key={product.id} product={product} onRemove={removeFavoriteProduct} />
                                    ))}
                                </div>
                            </ScrollArea>
                        ) : (
                            <EmptyState title="Sin productos favoritos" description="Guarda productos para verlos aquí." icon={<Package className="h-12 w-12 text-muted-foreground" />} />
                        )}
                    </TabsContent>
                    <TabsContent value="sellers" className="flex-1 flex flex-col overflow-hidden">
                         {isLoading ? (
                            <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>
                        ) : favoriteSellers.length > 0 ? (
                            <ScrollArea className="flex-1">
                                <div className="flex flex-col gap-6 p-4 sm:p-6">
                                    {favoriteSellers.map((seller) => (
                                        <FavoriteSellerItem key={seller.id} seller={seller} onRemove={removeFavoriteSeller} />
                                    ))}
                                </div>
                            </ScrollArea>
                        ) : (
                            <EmptyState title="Sin vendedores favoritos" description="Guarda vendedores para verlos aquí." icon={<Store className="h-12 w-12 text-muted-foreground" />} />
                        )}
                    </TabsContent>
                </Tabs>
            </SheetContent>
        </Sheet>
    );
}
