
"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { collection, query, where, getDocs, limit, orderBy, onSnapshot, documentId, collectionGroup, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product, Seller, ProductContextType } from "@/types";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    const cachedProduct = products.find(p => p.id === id);
    if (cachedProduct) return cachedProduct;
    
    console.warn(`[ProductProvider] getProductById cache miss for ID: ${id}. Falling back to direct fetch.`);
    try {
        const productQuery = query(collectionGroup(db, 'products'), where(documentId(), '==', id), limit(1));
        const snapshot = await getDocs(productQuery);

        if (snapshot.empty) {
          console.error(`[ProductProvider] Direct fetch failed for product ID: ${id}. Not found.`);
          return null;
        }

        const productDoc = snapshot.docs[0];
        const sellerId = productDoc.ref.parent.parent?.id;

        if (!sellerId) return null;

        const sellerDoc = await getDoc(doc(db, 'sellers', sellerId));
        const sellerData = sellerDoc.exists() ? { id: sellerDoc.id, ...sellerDoc.data() } as Seller : null;

        if (!sellerData) return null;

        return { id: productDoc.id, ...productDoc.data(), seller: sellerData } as Product;
    } catch(err: any) {
        console.error(`[ProductProvider] Error in getProductById direct fetch for ID ${id}:`, err);
        return null;
    }
  }, [products]);


  useEffect(() => {
    console.log("[ProductProvider] Setting up Firestore listener...");
    
    const productsQuery = query(
      collectionGroup(db, 'products'),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(productsQuery, async (snapshot) => {
      setLoadingInitial(true);
      setError(null);
      console.log(`[Products] Snapshot received. Found ${snapshot.size} active products.`);

      if (snapshot.empty) {
        setProducts([]);
        setSellersWithProducts([]);
        setLoadingInitial(false);
        return;
      }

      // Step 1: Process initial product data and collect seller IDs
      const rawProducts: Omit<Product, 'seller'>[] = [];
      const productSellerMap = new Map<string, string>();
      
      snapshot.docs.forEach(productDoc => {
        const sellerId = productDoc.ref.parent.parent?.id;
        if (sellerId) {
            rawProducts.push({ id: productDoc.id, ...productDoc.data() } as Omit<Product, 'seller'>);
            productSellerMap.set(productDoc.id, sellerId);
        } else {
            console.warn(`[Products] Document ${productDoc.id} is missing a valid seller path.`);
        }
      });
      
      const uniqueSellerIds = [...new Set(productSellerMap.values())];
      console.log(`[Products] Data processed. Total products: ${rawProducts.length}. Unique sellers to fetch: ${uniqueSellerIds.length}`);

      // Step 2: Fetch all required sellers
      const sellersMap = new Map<string, Seller>();
      if (uniqueSellerIds.length > 0) {
        try {
          const sellersQuery = query(collection(db, "sellers"), where(documentId(), "in", uniqueSellerIds));
          const sellerSnapshots = await getDocs(sellersQuery);

          sellerSnapshots.forEach(sellerDoc => {
              if (sellerDoc.exists()) {
                  sellersMap.set(sellerDoc.id, { id: sellerDoc.id, ...sellerDoc.data() } as Seller);
              }
          });
           console.log(`[Products] Seller data fetched. Loaded ${sellersMap.size} sellers.`);
        } catch (err: any) {
            console.error("[Products] Error fetching sellers:", err);
            setError(`Error cargando datos de vendedores: ${err.message}`);
            setLoadingInitial(false);
            return;
        }
      }

      // Step 3: Enrich products with seller data
      const enrichedProducts = rawProducts
        .map(product => {
            const sellerId = productSellerMap.get(product.id);
            const seller = sellerId ? sellersMap.get(sellerId) : undefined;
            if (seller) {
                return { ...product, seller };
            }
            return null;
        })
        .filter((p): p is Product => p !== null); 

      console.log(`[Products] Enrichment complete. Final product count: ${enrichedProducts.length}`);

      setProducts(enrichedProducts);
      setSellersWithProducts(Array.from(sellersMap.values()));
      setLoadingInitial(false);

    }, (err) => {
      console.error("[Products] Firestore listener failed:", { code: err.code, message: err.message });
      setError(`Error de base de datos (${err.code}). Verifica los permisos y los índices de Firestore.`);
      setLoadingInitial(false);
    });

    return () => {
      console.log("[ProductProvider] Cleaning up Firestore listener.");
      unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    error,
    getProductById,
  }), [products, sellersWithProducts, loadingInitial, error, getProductById]);

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}
