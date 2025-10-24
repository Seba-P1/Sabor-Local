// src/components/FavoritesSheet.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUser } from "@/hooks/use-user";
import { useProducts } from "@/hooks/use-products";
import { useSellers } from "@/hooks/use-sellers";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, Loader2, Package, Store, Trash2, X, Search, Star, Bike, ChefHat } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Product, PublicUserProfile } from "@/types";
import { cn } from "@/lib/utils";

/**
 * Estrategia clave:
 *  - Cuando se abre el sheet hacemos un "snapshot" local de los favoriteIds del userProfile.
 *  - Renderizamos a partir del snapshot local y actualizamos localmente al eliminar (optimistic UI).
 *  - Invocamos las funciones del provider para persistir (removeFavoriteProduct/removeFavoriteSeller).
 *  - Evitamos que cambios externos en userProfile cierren el sheet: aquí controlamos la apertura/cierre.
 */

type OnRemoveFn = (id: string) => Promise<void> | void;

function FavoriteProductItem({
  product,
  onRemove,
}: {
  product: Product;
  onRemove: OnRemoveFn;
}) {
  const [isRemoving, setIsRemoving] = useState(false);

  const compositeId = `${product.seller.id}_${product.id}`;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    // interceptamos en pointerdown (antes del click) para evitar cierres por overlay
    e.stopPropagation();
  };

  const handleRemove = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    setIsRemoving(true);
    try {
      await Promise.resolve(onRemove(compositeId));
    } catch (err) {
      // log y dejamos que el caller maneje errors (puedes mostrar toast)
      console.error("remove product error:", err);
    } finally {
      // pequeña espera para animación, si quieres
      setTimeout(() => setIsRemoving(false), 180);
    }
  };

  const formatPrice = (price: number) =>
    price.toLocaleString("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0 });

  return (
    <div
      className={cn(
        "relative rounded-xl p-3 hover:bg-gray-100/50 dark:hover:bg-[#1a1a1a]/50 transition-all duration-200",
        isRemoving && "opacity-0 scale-95 -translate-x-3"
      )}
    >
      <div className="flex gap-3 h-[80px]">
        <Link href={`/vendedor/${product.seller.id}/producto/${product.id}`} className="relative flex-shrink-0">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-200 dark:bg-[#0f0f0f] shadow-sm">
            <Image src={product.images[0]} alt={product.name} width={80} height={80} className="w-full h-full object-cover" />
          </div>
        </Link>

        <Link href={`/vendedor/${product.seller.id}/producto/${product.id}`} className="flex-1 min-w-0 flex flex-col justify-between py-0 pr-8">
          <div className="space-y-0.5 flex-1 overflow-hidden">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight line-clamp-1 hover:underline">{product.name}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 hover:underline leading-tight">{product.seller.sellerProfile?.storeName}</p>
            {product.description && <p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-2 leading-[1.3]">{product.description}</p>}
          </div>
          <p className="text-sm font-bold text-primary mt-0 line-clamp-1">{formatPrice(product.basePrice)}</p>
        </Link>
      </div>

      <button
        onPointerDown={handlePointerDown}
        onClick={handleRemove}
        data-stop-sheet-close
        aria-label="Remove favorite"
        className="absolute bottom-2 right-2 p-1.5 bg-white dark:bg-[#1a1a1a] rounded-full shadow-md transition-colors group border border-gray-200 dark:border-[#2a2a2a] z-20"
      >
        <Trash2 className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 group-hover:text-red-400 transition-colors" />
      </button>
    </div>
  );
}

function FavoriteSellerItem({
  seller,
  onRemove,
}: {
  seller: PublicUserProfile;
  onRemove: OnRemoveFn;
}) {
  const [isRemoving, setIsRemoving] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  };

  const handleRemove = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    setIsRemoving(true);
    try {
      await Promise.resolve(onRemove(seller.id));
    } catch (err) {
      console.error("remove seller error:", err);
    } finally {
      setTimeout(() => setIsRemoving(false), 180);
    }
  };

  return (
    <div className={cn("relative rounded-xl p-3 hover:bg-gray-100/50 dark:hover:bg-[#1a1a1a]/50 transition-all duration-200", isRemoving && "opacity-0 scale-95 -translate-x-3")}>
      <div className="flex gap-3 h-[80px]">
        <Link href={`/vendedor/${seller.id}`} className="relative flex-shrink-0">
          <Avatar className="h-20 w-20 rounded-2xl border-2 border-gray-200 dark:border-neutral-border">
            <AvatarImage src={seller.sellerProfile?.avatar || undefined} alt={seller.name} className="object-cover" />
            <AvatarFallback className="rounded-2xl text-xl bg-gray-200 dark:bg-neutral-dark text-gray-900 dark:text-white"><ChefHat /></AvatarFallback>
          </Avatar>
        </Link>

        <Link href={`/vendedor/${seller.id}`} className="flex-1 min-w-0 flex flex-col justify-between py-0 pr-8">
          <div className="space-y-0.5 flex-1 overflow-hidden">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight line-clamp-1 hover:underline">{seller.sellerProfile?.storeName || seller.name}</h3>
            <p className="text-xs text-gray-600 dark:text-neutral-text line-clamp-2 leading-[1.3]">{seller.sellerProfile?.bio || "Vendedor local apasionado."}</p>
          </div>
          <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200 mt-1">
            <div className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
              <span className="text-xs font-bold">{(seller.sellerProfile?.reputation?.count ?? 0) > 0 ? (seller.sellerProfile?.reputation?.average ?? 0).toFixed(1) : "0.0"}</span>
            </div>
            <span className="text-gray-400 dark:text-gray-600">-</span>
            <div className="flex items-center gap-1">
              <Bike className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-bold">${seller.sellerProfile?.shippingPrice || 0}</span>
            </div>
          </div>
        </Link>
      </div>

      <button
        onPointerDown={handlePointerDown}
        onClick={handleRemove}
        data-stop-sheet-close
        aria-label="Remove favorite"
        className="absolute bottom-2 right-2 p-1.5 bg-white dark:bg-[#1a1a1a] rounded-full shadow-md transition-colors group border border-gray-200 dark:border-[#2a2a2a] z-20"
      >
        <Heart className="h-3.5 w-3.5 fill-red-500 text-red-500" />
      </button>
    </div>
  );
}

function EmptyState({ title, description, icon, onActionClick }: { title: string; description: string; icon: React.ReactNode; onActionClick: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] px-5 animate-fade-in">
      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gray-200 to-gray-100 dark:from-[#1f1f1f] dark:to-[#0f0f0f] flex items-center justify-center mb-5 border border-gray-200 dark:border-[#2a2a2a]">
        {icon}
      </div>
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2 text-center">{title}</h2>
      <p className="text-[13px] text-gray-500 dark:text-gray-400 text-center max-w-[360px] leading-relaxed mb-5">{description}</p>
      <Button onClick={onActionClick} className="flex items-center gap-1.5 bg-primary hover:bg-primary/90 text-white font-semibold px-5 py-2.5 rounded-lg transition-all active:scale-95 h-auto">
        <Search className="w-4 h-4" />
        <span className="text-[13px]">Explorar</span>
      </Button>
    </div>
  );
}

export function FavoritesSheet({ children }: { children: React.ReactNode }) {
  const { userProfile, addFavoriteProduct, removeFavoriteProduct, addFavoriteSeller, removeFavoriteSeller } = useUser();
  const { getProductById } = useProducts();
  const { getSellerById } = useSellers();

  // estado controlado del sheet (solo cambia por acciones del usuario)
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  // snapshot local de IDs -> evitamos depender directamente de userProfile en render
  const [localProductIds, setLocalProductIds] = useState<string[]>([]);
  const [localSellerIds, setLocalSellerIds] = useState<string[]>([]);

  // datos resueltos a partir de los ids locales
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);
  const [favoriteSellers, setFavoriteSellers] = useState<PublicUserProfile[]>([]);

  const [isLoading, setIsLoading] = useState(false);

  // ref para bloquear cierres durante una operación si lo necesitás (opcional)
  const isRemovingRef = useRef(false);

  // Al abrir el sheet tomamos snapshot local de userProfile
  useEffect(() => {
    if (!isSheetOpen) return;
    const productIds = userProfile?.buyerProfile?.favoriteProducts ?? [];
    const sellerIds = userProfile?.buyerProfile?.favoriteSellers ?? [];
    setLocalProductIds(productIds.slice()); // copia defensiva
    setLocalSellerIds(sellerIds.slice());
  }, [isSheetOpen, userProfile]);

  // Cuando los ids locales cambian, resolvemos los items (fetch)
  useEffect(() => {
    let cancelled = false;
    const fetch = async () => {
      setIsLoading(true);
      try {
        const productPromises = localProductIds.map((composite) => {
          const [sellerId, productId] = composite.split("_");
          if (sellerId && productId) return getProductById(sellerId, productId);
          return Promise.resolve(null);
        });
        const sellerPromises = localSellerIds.map((id) => getSellerById(id));

        const [productResults, sellerResults] = await Promise.all([Promise.all(productPromises), Promise.all(sellerPromises)]);
        if (cancelled) return;

        setFavoriteProducts(productResults.filter((p): p is Product => p !== null));
        setFavoriteSellers(sellerResults.filter((s): s is PublicUserProfile => s !== null));
      } catch (err) {
        console.error("fetch favorites error:", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    // Solo fetch si sheet está abierto
    if (isSheetOpen) fetch();

    return () => {
      cancelled = true;
    };
  }, [localProductIds, localSellerIds, getProductById, getSellerById, isSheetOpen]);

  // Handlers para eliminar: actualizan snapshot local inmediatamente (optimistic UI),
  // llaman al provider y NO cierran el sheet.
  const handleRemoveProduct = useCallback(
    async (compositeId: string) => {
      // bloqueo opcional para evitar race conditions con re-click
      if (isRemovingRef.current) return;
      isRemovingRef.current = true;

      // Optimistic: quitamos del snapshot y de la UI local
      setLocalProductIds((prev) => prev.filter((id) => id !== compositeId));
      setFavoriteProducts((prev) => prev.filter((p) => `${p.seller.id}_${p.id}` !== compositeId));

      try {
        await Promise.resolve(removeFavoriteProduct(compositeId));
      } catch (err) {
        // rollback local en caso de fallo: reinsertamos si es necesario
        console.error("removeFavoriteProduct failed:", err);
        // Si querés, podés mostrar un toast de error y re-fetch. Aquí hacemos rollback simple:
        setLocalProductIds((prev) => {
          if (!prev.includes(compositeId)) return [...prev, compositeId];
          return prev;
        });
      } finally {
        isRemovingRef.current = false;
      }
    },
    [removeFavoriteProduct]
  );

  const handleRemoveSeller = useCallback(
    async (sellerId: string) => {
      if (isRemovingRef.current) return;
      isRemovingRef.current = true;

      setLocalSellerIds((prev) => prev.filter((id) => id !== sellerId));
      setFavoriteSellers((prev) => prev.filter((s) => s.id !== sellerId));

      try {
        await Promise.resolve(removeFavoriteSeller(sellerId));
      } catch (err) {
        console.error("removeFavoriteSeller failed:", err);
        setLocalSellerIds((prev) => (prev.includes(sellerId) ? prev : [...prev, sellerId]));
      } finally {
        isRemovingRef.current = false;
      }
    },
    [removeFavoriteSeller]
  );

  // interceptamos pointerdown en fase captura para evitar cierres por overlay/clicks fuera
  const handlePointerDownCapture = useCallback((e: React.PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (target.closest("[data-stop-sheet-close]")) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (isRemovingRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
  }, []);

  const openSheet = useCallback(() => setIsSheetOpen(true), []);
  const closeSheet = useCallback(() => setIsSheetOpen(false), []);

  return (
    <Sheet open={isSheetOpen} onOpenChange={(open) => setIsSheetOpen(open)}>
      <SheetTrigger asChild>{children}</SheetTrigger>

      <SheetContent className="flex w-full flex-col p-0 sm:max-w-lg bg-white dark:bg-[#0a0a0a] border-l border-gray-200 dark:border-[#1f1f1f]" onPointerDownCapture={handlePointerDownCapture}>
        <SheetHeader className="sr-only">
          <SheetTitle>Mis Favoritos</SheetTitle>
        </SheetHeader>

        <header className="sticky top-0 z-50 bg-white dark:bg-[#0a0a0a] border-b border-gray-200 dark:border-[#1f1f1f]">
          <div className="flex items-center justify-between px-3 py-3">
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">Mis Favoritos</h1>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="p-2 hover:bg-gray-100 dark:hover:bg-[#1f1f1f] rounded-full transition-colors">
                <X className="w-[18px] h-[18px] text-gray-900 dark:text-white" />
              </Button>
            </SheetClose>
          </div>

          <div className="flex border-b border-gray-200 dark:border-[#1f1f1f]">
            <button onClick={() => setLocalProductIds((ids) => ids)} className={cn("flex-1 relative py-3 px-4 text-sm font-semibold transition-all duration-300 text-gray-900 dark:text-white")}>
              Productos
            </button>
            <button onClick={() => setLocalSellerIds((ids) => ids)} className={cn("flex-1 relative py-3 px-4 text-sm font-semibold transition-all duration-300 text-gray-900 dark:text-white")}>
              Vendedores
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <main className="px-3 py-4">
              {isLoading ? (
                <div className="flex-1 flex items-center justify-center py-8">
                  <Loader2 className="animate-spin h-8 w-8 text-gray-900 dark:text-white" />
                </div>
              ) : (
                <>
                  {favoriteProducts.length === 0 && favoriteSellers.length === 0 ? (
                    <EmptyState
                      title="Sin favoritos aún"
                      description="Agrega productos o vendedores a favoritos y los verás aquí."
                      icon={<Package className="w-10 h-10 text-primary" strokeWidth={1.5} />}
                      onActionClick={closeSheet}
                    />
                  ) : (
                    <div className="space-y-2.5 animate-fade-in">
                      {favoriteProducts.map((product) => (
                        <FavoriteProductItem key={`${product.seller.id}_${product.id}`} product={product} onRemove={handleRemoveProduct} />
                      ))}

                      {favoriteSellers.map((seller) => (
                        <FavoriteSellerItem key={seller.id} seller={seller} onRemove={handleRemoveSeller} />
                      ))}
                    </div>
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
