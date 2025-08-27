
"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import {
  collection,
  collectionGroup,
  query,
  orderBy,
  where,
  limit,
  startAfter,
  getDocs,
  QueryDocumentSnapshot,
  DocumentData,
  setDoc,
  doc
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";

const PAGE_SIZE = 20;

type Product = { id: string; [k: string]: any };
type ProductContextType = {
  products: Product[];
  loadingInitial: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  lastVisible?: QueryDocumentSnapshot<DocumentData> | null;
  debugInfo: Record<string, any>;
  fetchMoreProducts: () => Promise<void>;
  fetchInitialProducts: () => Promise<void>;
  smokeTest: () => Promise<void>;
};

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};

// --- Independent Fetch Logic ---
async function fetchProductsPage(opts: {
  startAfterDoc?: QueryDocumentSnapshot<DocumentData> | null;
}) {
  console.log("[Products] fetchProductsPage starting", { startAfterId: opts.startAfterDoc?.id });
  let productsQuery;
  const topLevelCollection = collection(db, "products");
  const groupCollection = collectionGroup(db, "products");

  // 1. Probe top-level collection to decide which strategy to use
  const probeSnap = await getDocs(query(topLevelCollection, limit(1)));
  const useGroup = probeSnap.size === 0;
  console.log("[Products] Probe result", { useGroup });

  const baseCollection = useGroup ? groupCollection : topLevelCollection;
  
  // 2. Build queries with fallbacks
  const queriesToTry = [
    query(baseCollection, where("isActive", "==", true), orderBy("createdAt", "desc")),
    query(baseCollection, orderBy("createdAt", "desc")),
    query(baseCollection, where("isActive", "==", true), orderBy("__name__", "desc")),
    query(baseCollection, orderBy("__name__", "desc")),
  ];

  // 3. Execute queries until one works
  for (const q of queriesToTry) {
    try {
      console.log("[Products] Attempting query...");
      let finalQuery = query(q, limit(PAGE_SIZE));
      if(opts.startAfterDoc) {
        finalQuery = query(finalQuery, startAfter(opts.startAfterDoc));
      }

      const snapshot = await getDocs(finalQuery);
      console.log(`[Products] snapshot.size = ${snapshot.size}`);

      // Return even if empty on first page to signal the end of a query
      // For subsequent pages, only return if we found documents
      if (snapshot.size > 0 || !opts.startAfterDoc) { 
        return {
          docs: snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Product)),
          lastVisible: snapshot.docs[snapshot.docs.length - 1] ?? null,
          error: null,
          queryUsed: q,
        };
      }
    } catch (err: any) {
      console.error("[Products] Query failed", { code: err.code, message: err.message });
       if (err.code === 'failed-precondition') {
          return { docs: [], lastVisible: null, error: `Índice Faltante: ${err.message}. Por favor, crea el índice en la consola de Firebase.`, queryUsed: q };
       }
       if (err.code === 'permission-denied') {
           return { docs: [], lastVisible: null, error: `Permiso Denegado: Revisa tus reglas de Firestore.`, queryUsed: q };
       }
    }
  }

  // If no query was successful
  return { docs: [], lastVisible: null, error: "No query succeeded.", queryUsed: null };
}


export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<Record<string, any>>({});

  const fetchInitialProducts = useCallback(async () => {
    setLoadingInitial(true);
    setError(null);
    setProducts([]);
    setLastVisible(null);
    setHasMore(true);

    const { docs, lastVisible: newLastVisible, error: fetchError } = await fetchProductsPage({ startAfterDoc: null });
    
    if (fetchError) {
        setError(fetchError);
    }
    setProducts(docs);
    setLastVisible(newLastVisible);
    setHasMore(docs.length === PAGE_SIZE);
    setLoadingInitial(false);
    console.log("[Products] Initial fetch complete", { count: docs.length, hasMore: docs.length === PAGE_SIZE });
  }, []);

  useEffect(() => {
    console.log("[ProductProvider] Componente montado. Realizando carga inicial.");
    if(db) {
       setDebugInfo(prev => ({ ...prev, projectId: db.app.options.projectId }));
    }
    fetchInitialProducts();
  }, [fetchInitialProducts]);

  const fetchMoreProducts = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    setError(null);

    const { docs, lastVisible: newLastVisible, error: fetchError } = await fetchProductsPage({ startAfterDoc: lastVisible });
    if (fetchError) {
        setError(fetchError);
    }

    if(docs.length > 0) {
        setProducts((prev) => [...prev, ...docs]);
    }
    setLastVisible(newLastVisible);
    setHasMore(docs.length === PAGE_SIZE);
    setIsLoadingMore(false);
  }, [isLoadingMore, hasMore, lastVisible]);
  
  const smokeTest = useCallback(async () => {
     console.log('--- SMOKE TEST: START ---');
     setDebugInfo(prev => ({...prev, smokeTestResults: 'Running...'}));
     try {
       const topLevelQuery = query(collection(db, "products"), limit(1));
       const topLevelSnap = await getDocs(topLevelQuery);
       const topLevelRes = {
           count: topLevelSnap.size,
           firstDoc: topLevelSnap.size > 0 ? {id: topLevelSnap.docs[0].id, data: Object.keys(topLevelSnap.docs[0].data())} : null
       };

       const groupQuery = query(collectionGroup(db, "products"), limit(1));
       const groupSnap = await getDocs(groupQuery);
        const groupRes = {
           count: groupSnap.size,
           firstDoc: groupSnap.size > 0 ? {id: groupSnap.docs[0].id, data: Object.keys(groupSnap.docs[0].data())} : null
       };

       console.log('--- SMOKE TEST: RESULTS ---', { topLevel: topLevelRes, group: groupRes });
       setDebugInfo(prev => ({...prev, smokeTestResults: { topLevel: topLevelRes, group: groupRes }}));

     } catch(e: any) {
        console.error('--- SMOKE TEST: FAILED ---', e);
        setDebugInfo(prev => ({...prev, smokeTestResults: { error: e.message }}));
     }
  }, []);

  const value = useMemo(
    () => ({
      products,
      loadingInitial,
      isLoadingMore,
      hasMore,
      error,
      lastVisible,
      debugInfo,
      fetchMoreProducts,
      fetchInitialProducts,
      smokeTest
    }),
    [products, loadingInitial, isLoadingMore, hasMore, error, lastVisible, debugInfo, fetchMoreProducts, fetchInitialProducts, smokeTest]
  );

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}

export const DebugPanel = () => {
    const { products, loadingInitial, isLoadingMore, hasMore, error, debugInfo, smokeTest, lastVisible } = useProducts();

    const handleCreateTestDoc = async () => {
        try {
            const testDocRef = doc(collection(db, "sellers/test-seller/products"), `test_product_${Date.now()}`);
            await setDoc(testDocRef, {
                name: "Producto de Prueba",
                isActive: true,
                createdAt: new Date(),
                description: "Creado para depuración.",
                basePrice: 100,
                stock: 10,
                images: ["https://picsum.photos/400/400"],
                seller: {
                  id: "test-seller",
                  name: "Vendedor de Prueba",
                  avatar: "https://picsum.photos/100"
                }
            });
            alert("Documento de prueba creado en 'sellers/test-seller/products'. Refresca la página.");
        } catch (e: any) {
            console.error("Error creando documento de prueba:", e);
            alert(`Error: ${e.message}`);
        }
    };
    
    return (
        <div className="fixed bottom-0 left-0 right-0 bg-black/90 text-white text-xs p-2 z-50 font-mono border-t-2 border-yellow-400">
            <h4 className="font-bold text-yellow-400">[Debug Panel]</h4>
            <p>Project ID: <span className="text-cyan-400">{debugInfo.projectId || '...'}</span></p>
            <p>Loading Initial: <span className={loadingInitial ? 'text-yellow-400' : 'text-green-400'}>{String(loadingInitial)}</span></p>
            <p>Is Loading More: <span className={isLoadingMore ? 'text-yellow-400' : 'text-green-400'}>{String(isLoadingMore)}</span></p>
            <p>Has More: <span className={hasMore ? 'text-green-400' : 'text-red-400'}>{String(hasMore)}</span></p>
            <p>Products Loaded: <span className="text-cyan-400">{products.length}</span></p>
            <p>Last Visible ID: <span className="text-gray-400">{lastVisible?.id ?? 'null'}</span></p>
            {error && <p>ERROR: <span className="text-red-500">{error}</span></p>}
             <div className="mt-2 flex gap-2">
                <Button size="sm" variant="outline" className="h-6 text-xs" onClick={smokeTest}>Run Smoke Test</Button>
                <Button size="sm" variant="destructive" className="h-6 text-xs" onClick={handleCreateTestDoc}>Create Test Doc</Button>
            </div>
            {debugInfo.smokeTestResults && <pre className="mt-2 text-yellow-300 text-[10px] bg-gray-800 p-1 rounded">Smoke Test: {JSON.stringify(debugInfo.smokeTestResults, null, 2)}</pre>}
        </div>
    )
}
