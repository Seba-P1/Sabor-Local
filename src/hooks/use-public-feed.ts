
"use client";

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, collectionGroup, query, where, orderBy, limit, getDocs, documentId, Timestamp } from 'firebase/firestore';
import type { Product, PublicUserProfile } from '@/types';

// El producto "enriquecido" ahora incluye el perfil público del usuario/vendedor.
export type EnrichedProduct = Omit<Product, 'seller'> & { seller: PublicUserProfile };

// El estado que expondrá nuestro hook.
interface PublicFeedState {
  products: EnrichedProduct[];
  sellers: PublicUserProfile[];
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
        // La consulta busca en TODAS las subcolecciones "products" de la base de datos.
        const productsQuery = query(
          collectionGroup(db, "products"),
          where("isActive", "==", true),
          orderBy("createdAt", "desc"),
          limit(50)
        );
        const productSnapshots = await getDocs(productsQuery);
        console.log(`[usePublicFeed] Snapshot de productos recibido, tamaño: ${productSnapshots.size}`);

        // 2. Robustecimiento de datos: filtramos productos que no tengan sellerId o createdAt.
        const validProductDocs = productSnapshots.docs
          .map(doc => {
            const data = doc.data();
            // El ID del vendedor está almacenado directamente en el documento del producto.
            return {
              id: doc.id,
              ...data,
              sellerId: data.sellerId, // Aseguramos que sellerId se extraiga del documento
            }
          })
          .filter(product => {
            const hasSellerId = !!product.sellerId;
            const hasCreatedAt = !!product.createdAt && product.createdAt instanceof Timestamp;
            if (!hasSellerId) console.warn(`[usePublicFeed] Producto descartado por falta de sellerId: ${product.id}`);
            if (!hasCreatedAt) console.warn(`[usePublicFeed] Producto descartado por falta de createdAt: ${product.id}`);
            return hasSellerId && hasCreatedAt;
          }) as (Omit<Product, 'seller'|'createdAt'> & { sellerId: string, createdAt: Timestamp })[];
        
        console.log(`[usePublicFeed] Productos válidos tras filtro inicial: ${validProductDocs.length}`);


        if (validProductDocs.length === 0) {
            setData({ products: [], sellers: [] });
            setIsLoading(false);
            return;
        }

        // 3. Extraer IDs de vendedores únicos y dividirlos en chunks de 10.
        // Firestore limita las consultas con el operador 'in' a un máximo de 10 elementos.
        const uniqueSellerIds = [...new Set(validProductDocs.map(p => p.sellerId))];
        const CHUNK_SIZE = 10;
        const sellerIdChunks: string[][] = [];
        for (let i = 0; i < uniqueSellerIds.length; i += CHUNK_SIZE) {
            sellerIdChunks.push(uniqueSellerIds.slice(i, i + CHUNK_SIZE));
        }

        // 4. Ejecutar todas las consultas de perfiles públicos en paralelo.
        // La consulta ahora se dirige a 'publicUsers' que es la fuente de verdad para datos públicos.
        const sellerPromises = sellerIdChunks.map(chunk => {
            const sellersQuery = query(collection(db, "publicUsers"), where(documentId(), "in", chunk));
            return getDocs(sellersQuery);
        });

        const sellerResults = await Promise.allSettled(sellerPromises);
        
        const sellersMap = new Map<string, PublicUserProfile>();
        sellerResults.forEach(result => {
            if (result.status === 'fulfilled') {
                result.value.forEach(doc => {
                    if (doc.data().roles.includes('seller')) {
                      sellersMap.set(doc.id, { id: doc.id, ...doc.data() } as PublicUserProfile);
                    }
                });
            } else {
                console.error("[usePublicFeed] Falló un chunk de consulta de perfiles públicos:", result.reason);
            }
        });

        // 5. Enriquecer productos con los datos de los perfiles públicos en memoria.
        // Descartamos productos cuyo vendedor no fue encontrado en publicUsers para mantener la consistencia.
        const enrichedProducts: EnrichedProduct[] = validProductDocs
          .map(productData => {
            const seller = sellersMap.get(productData.sellerId);
            console.log('[FEED] Enriqueciendo producto:', productData.id);
            console.log('[FEED] Seller encontrado:', seller?.id);
            console.log('[FEED] Seller.sellerProfile:', JSON.stringify(seller?.sellerProfile, null, 2));
            if (seller) {
              return { ...productData, seller: seller } as EnrichedProduct;
            }
            console.warn(`[usePublicFeed] Producto descartado porque no se encontró el perfil público del vendedor: ${productData.sellerId}`);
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
