
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { db } from "@/lib/firebase";
import { 
    collectionGroup, 
    query, 
    where, 
    getDocs,
    getDoc,
    doc,
    orderBy,
    limit,
    startAfter,
    Query,
    DocumentData,
    QueryDocumentSnapshot,
    Timestamp,
} from "firebase/firestore";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

const PRODUCTS_PER_PAGE = 20;

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);

  // Verificación de colección/subcolección
  // Usamos collectionGroup('products') que es correcto para la estructura sellers/{sellerId}/products
  const productsCollection = collectionGroup(db, 'products');

  const fetchProductsPage = useCallback(async (
    searchQuery: string | null = null,
    category: string | null = null,
    startAfterDoc: QueryDocumentSnapshot<DocumentData> | null = null
  ) => {
    // Logging detallado de la consulta
    console.log(`[fetchProductsPage] Iniciando fetch. Filtros:`, { searchQuery, category, startAfter: startAfterDoc?.id });

    try {
        let q: Query<DocumentData> = productsCollection;
        
        // Construcción de la query
        const queryConstraints = [
            where('isActive', '==', true),
            orderBy('createdAt', 'desc'),
            limit(PRODUCTS_PER_PAGE)
        ];

        // NOTA: Firestore requiere que los filtros de desigualdad (como la búsqueda por rango) vayan antes que los `orderBy`.
        // Para una búsqueda de texto simple, se necesita un servicio como Algolia o se puede hacer un filtrado básico.
        // Aquí simplificamos para la estabilidad.
        if (category) {
            queryConstraints.unshift(where('category', '==', category));
        }

        if (startAfterDoc) {
            queryConstraints.push(startAfter(startAfterDoc));
        }
        
        // @ts-ignore
        q = query(productsCollection, ...queryConstraints);
        console.log(`[fetchProductsPage] Query construida.`);

        const documentSnapshots = await getDocs(q);
        console.log(`[fetchProductsPage] Firestore devolvió ${documentSnapshots.docs.length} documentos.`);
        console.log(`[fetchProductsPage] IDs:`, documentSnapshots.docs.map(d => d.id));


        const lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - 1] || null;
        const newHasMore = documentSnapshots.docs.length === PRODUCTS_PER_PAGE;
        
        const newProductsPromises = documentSnapshots.docs.map(async (productDoc) => {
            const sellerId = productDoc.ref.parent.parent?.id;
            if (!sellerId) return null;

            const sellerRef = doc(db, 'sellers', sellerId);
            const sellerSnap = await getDoc(sellerRef);

            if (sellerSnap.exists()) {
                const sellerData = sellerSnap.data() as Omit<Seller, 'id'>;
                return {
                    id: productDoc.id,
                    ...(productDoc.data() as Omit<Product, 'id' | 'seller'>),
                    seller: { id: sellerId, ...sellerData },
                    createdAt: productDoc.data().createdAt || Timestamp.now(), // Fallback por si acaso
                } as Product;
            }
            return null;
        });

        const newProducts = (await Promise.all(newProductsPromises)).filter((p): p is Product => p !== null);

        return { newProducts, lastDoc, newHasMore };

    } catch (error: any) {
        console.error("[fetchProductsPage] ERROR:", error);
        // Si el error es por un índice faltante, Firestore provee una URL en el mensaje de error.
        if (error.code === 'failed-precondition') {
            console.error("ÍNDICE FALTANTE: Firestore requiere un índice compuesto para esta consulta. Por favor, crea el índice usando la URL que aparece en este mensaje de error.");
        }
        return { newProducts: [], lastDoc: null, newHasMore: false };
    }
  }, [productsCollection]);

  const fetchInitialProducts = useCallback(async (searchQuery: string | null = null, category: string | null = null) => {
    setLoadingInitial(true);
    setHasMore(true);
    setLastVisible(null);

    const { newProducts, lastDoc, newHasMore } = await fetchProductsPage(searchQuery, category, null);
    
    setProducts(newProducts);
    setLastVisible(lastDoc);
    setHasMore(newHasMore);
    setLoadingInitial(false);
  }, [fetchProductsPage]);
  
  // Carga inicial aislada y automática al montar el componente.
  useEffect(() => {
    console.log("[ProductProvider] Montado. Lanzando carga inicial.");
    fetchInitialProducts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // El array de dependencias vacío es intencional para que se ejecute una sola vez.


  const fetchMoreProducts = useCallback(async () => {
    if (!lastVisible || !hasMore || isLoadingMore) {
        console.log(`[fetchMoreProducts] Petición bloqueada:`, { lastVisible: !!lastVisible, hasMore, isLoadingMore });
        return;
    };

    setIsLoadingMore(true);
    // NOTA: Deberíamos pasar los filtros actuales a fetchMoreProducts también.
    const { newProducts, lastDoc, newHasMore } = await fetchProductsPage(null, null, lastVisible);
    
    setProducts(prevProducts => {
      const existingIds = new Set(prevProducts.map(p => p.id));
      const filteredNewProducts = newProducts.filter(p => !existingIds.has(p.id));
      return [...prevProducts, ...filteredNewProducts];
    });
    setLastVisible(lastDoc);
    setHasMore(newHasMore);
    setIsLoadingMore(false);
  }, [lastVisible, hasMore, isLoadingMore, fetchProductsPage]);
  
  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    const cachedProduct = products.find(p => p.id === productId);
    if(cachedProduct) return cachedProduct;
    
    const q = query(collectionGroup(db, 'products'), where('__name__', '==', `products/${productId}`));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const productDoc = snapshot.docs[0];
      const sellerId = productDoc.ref.parent.parent?.id;
      if (sellerId) {
        const sellerDocRef = doc(db, "sellers", sellerId);
        const sellerDoc = await getDoc(sellerDocRef);
        if (sellerDoc.exists()) {
           const seller = { id: sellerDoc.id, ...sellerDoc.data() } as Seller;
           return {
            id: productDoc.id,
            ...(productDoc.data() as Omit<Product, 'id' | 'seller'>),
             seller: seller,
             createdAt: productDoc.data().createdAt || Timestamp.now(),
           }
        }
      }
    }
    return null;
  }, [products]);

  useEffect(() => {
    const sellersMap = new Map<string, Seller>();
    products.forEach(p => {
        if (!sellersMap.has(p.seller.id)) {
            sellersMap.set(p.seller.id, p.seller);
        }
    });
    setSellersWithProducts(Array.from(sellersMap.values()));
  }, [products]);


  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    isLoadingMore,
    hasMore,
    fetchInitialProducts,
    fetchMoreProducts,
    getProductById,
    isLoaded: !loadingInitial,
  }), [
    products, 
    sellersWithProducts, 
    loadingInitial, 
    isLoadingMore, 
    hasMore, 
    fetchInitialProducts,
    fetchMoreProducts,
    getProductById
  ]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
