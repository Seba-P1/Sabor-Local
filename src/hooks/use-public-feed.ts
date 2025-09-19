
"use client";

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, collectionGroup, query, where, orderBy, limit, getDocs, documentId, Timestamp } from 'firebase/firestore';
import type { Product, Seller } from '@/types';

// El producto "enriquecido" incluye los datos del vendedor.
export type EnrichedProduct = Product & { seller: Seller };

// El estado que expondrá nuestro hook.
interface PublicFeedState {
  products: EnrichedProduct[];
  sellers: Seller[];
}

export function usePublicFeed() {
  const [data, setData] = useState<PublicFeedState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchPublicFeed = async () => {
      setIsLoading(true);
      setError(null);
      console.log("[usePublicFeed] Iniciando la carga de datos públicos...");

      try {
        // 1. Consulta principal a todos los productos activos usando collectionGroup.
        // Esta consulta está optimizada por el índice `products: (isActive, createdAt desc)`.
        const productsQuery = query(
          collectionGroup(db, "products"),
          where("isActive", "==", true),
          orderBy("createdAt", "desc"),
          limit(50)
        );
        const productSnapshots = await getDocs(productsQuery);
        console.log(`[usePublicFeed] Snapshot de productos recibido, tamaño: ${productSnapshots.size}`);

        // 2. Robustecimiento de datos: filtramos productos que no tengan sellerId o createdAt.
        // Esto previene errores en los pasos siguientes si hay datos inconsistentes.
        const validProductDocs = productSnapshots.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data(),
            sellerId: doc.ref.parent.parent?.id,
          }))
          .filter(product => {
            const hasSellerId = !!product.sellerId;
            const hasCreatedAt = !!product.createdAt;
            return hasSellerId && hasCreatedAt;
          }) as (Omit<Product, 'seller'> & { sellerId: string })[];

        const discardedCount = productSnapshots.size - validProductDocs.length;
        if (discardedCount > 0) {
            console.warn(`[usePublicFeed] Descartados ${discardedCount} productos por no tener sellerId o createdAt.`);
        }

        if (validProductDocs.length === 0) {
            setData({ products: [], sellers: [] });
            setIsLoading(false);
            return;
        }

        // 3. Extraer IDs de vendedores únicos y dividirlos en chunks.
        // Firestore limita las consultas con el operador 'in' a un máximo de 10 elementos.
        const uniqueSellerIds = [...new Set(validProductDocs.map(p => p.sellerId))];
        const CHUNK_SIZE = 10;
        const sellerIdChunks: string[][] = [];
        for (let i = 0; i < uniqueSellerIds.length; i += CHUNK_SIZE) {
            sellerIdChunks.push(uniqueSellerIds.slice(i, i + CHUNK_SIZE));
        }

        // 4. Ejecutar todas las consultas de chunks de vendedores en paralelo para máxima eficiencia.
        // Usamos Promise.allSettled para que un chunk fallido no detenga toda la operación.
        const sellerPromises = sellerIdChunks.map(chunk => {
            const sellersQuery = query(collection(db, "sellers"), where(documentId(), "in", chunk));
            return getDocs(sellersQuery);
        });

        const sellerResults = await Promise.allSettled(sellerPromises);
        
        const sellersMap = new Map<string, Seller>();
        sellerResults.forEach(result => {
            if (result.status === 'fulfilled') {
                result.value.forEach(doc => {
                    sellersMap.set(doc.id, { id: doc.id, ...doc.data() } as Seller);
                });
            } else {
                console.error("[usePublicFeed] Falló un chunk de consulta de vendedores:", result.reason);
            }
        });

        // 5. Enriquecer productos con los datos de los vendedores en memoria.
        // Descartamos productos cuyo vendedor no fue encontrado para mantener la consistencia.
        const enrichedProducts: EnrichedProduct[] = validProductDocs
          .map(productData => {
            const seller = sellersMap.get(productData.sellerId);
            if (seller) {
              return { ...productData, seller } as EnrichedProduct;
            }
            return null;
          })
          .filter((p): p is EnrichedProduct => p !== null);

        const activeSellers = Array.from(sellersMap.values());
        
        console.log(`[usePublicFeed] Carga completa. Productos enriquecidos: ${enrichedProducts.length}, Vendedores activos: ${activeSellers.length}`);
        setData({ products: enrichedProducts, sellers: activeSellers });
        
      } catch (err: any) {
        console.error("[usePublicFeed] Falló la carga de datos públicos:", err);
        setError(err);
        setData(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPublicFeed();
  }, []); // El array de dependencias vacío asegura que se ejecute solo una vez.

  return { data, isLoading, error };
}
