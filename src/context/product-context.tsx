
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

      const productsData: Product[] = [];
      const sellerIds = new Set<string>();

      snapshot.docs.forEach(doc => {
        const sellerId = doc.ref.parent.parent?.id;
        if (sellerId) {
          productsData.push({ id: doc.id, ...doc.data() } as Product);
          sellerIds.add(sellerId);
        } else {
          console.warn(`[Products] Document ${doc.id} is missing a valid seller path.`);
        }
      });
      
      console.log(`[Products] Data processed. Total products: ${productsData.length}. Unique sellers to fetch: ${sellerIds.size}`);

      const sellersMap = new Map<string, Seller>();
      if (sellerIds.size > 0) {
        const sellerIdArray = Array.from(sellerIds);
        try {
          // Firestore 'in' query supports up to 30 items, so we don't need to batch for this small size.
          // If sellerIds > 30 in the future, batching would be needed.
          const sellersQuery = query(collection(db, "sellers"), where(documentId(), "in", sellerIdArray));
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

      // Enrich products with their seller data
      const enrichedProducts = productsData
        .map(product => {
            const sellerId = product.ref?.parent?.parent?.id || (product.seller as any)?.id;
            const seller = sellersMap.get(sellerId);
            if (seller) {
                return { ...product, seller };
            }
            return null; // Return null if seller not found for a product
        })
        .filter((p): p is Product => p !== null); // Filter out any products whose seller wasn't found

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
