"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { db } from "@/lib/firebase";
import { 
    collectionGroup, 
    query, 
    where, 
    onSnapshot,
    getDoc,
    getDocs,
    doc
} from "firebase/firestore";
import { useSellers } from "@/hooks/use-sellers";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const { sellers: allSellers, isLoaded: allSellersLoaded } = useSellers();

  useEffect(() => {
    if (!allSellersLoaded) {
      console.log("[ProductProvider] Esperando a que los vendedores se carguen...");
      return;
    }
    console.log("[ProductProvider] Vendedores cargados. Iniciando listener de productos...");

    const q = query(
      collectionGroup(db, 'products'),
      where('isActive', '==', true)
    );

    const unsubscribe = onSnapshot(q, async (querySnapshot) => {
      if (querySnapshot.empty) {
        console.warn("⚠️ No se encontraron productos activos en Firestore.");
        setProducts([]);
        setSellersWithProducts([]);
        setLoadingInitial(false);
        return;
      }
      
      console.log(`[ProductProvider] Se encontraron ${querySnapshot.size} productos activos. Procesando...`);

      const sellersMap = new Map(allSellers.map(s => [s.id, s]));

      const productsData: Product[] = [];
      const activeSellerIds = new Set<string>();

      querySnapshot.forEach(doc => {
        const sellerId = doc.ref.parent.parent?.id;
        if (sellerId) {
          const seller = sellersMap.get(sellerId);
          if (seller) {
            productsData.push({
              id: doc.id,
              ...(doc.data() as Omit<Product, 'id' | 'seller'>),
              seller: {
                id: seller.id,
                name: seller.name,
                avatar: seller.avatar,
                sellerType: seller.sellerType,
              },
              variants: doc.data().variants || []
            });
            activeSellerIds.add(sellerId);
          } else {
             console.warn(`[ProductProvider] El producto ${doc.id} pertenece al vendedor ${sellerId} pero este no fue encontrado en la lista de vendedores cargados.`);
          }
        }
      });
      
      setProducts(productsData);

      const activeSellers = Array.from(activeSellerIds)
        .map(id => sellersMap.get(id))
        .filter((s): s is Seller => !!s);
      
      setSellersWithProducts(activeSellers);
      
      console.log(`[ProductProvider] Carga completa. ${productsData.length} productos y ${activeSellers.length} vendedores con productos activos.`);
      setLoadingInitial(false);

    }, (error) => {
      console.error("[ProductProvider] Error al obtener productos:", error);
      setLoadingInitial(false);
    });

    return () => unsubscribe();
  }, [allSellers, allSellersLoaded]);
  
  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    // Check cached products first for performance
    const cachedProduct = products.find(p => p.id === productId);
    if(cachedProduct) return cachedProduct;
    
    // Fallback to direct fetch if not found (less common case)
    const q = query(collectionGroup(db, 'products'), where('__name__', '==', `products/${productId}`));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const productDoc = snapshot.docs[0];
      const sellerId = productDoc.ref.parent.parent?.id;
      if (sellerId) {
        const sellerDoc = await getDoc(doc(db, "sellers", sellerId));
        if (sellerDoc.exists()) {
          const seller = sellerDoc.data() as Seller;
           return {
            id: productDoc.id,
            ...(productDoc.data() as Omit<Product, 'id' | 'seller'>),
             seller: {
                id: seller.id,
                name: seller.name,
                avatar: seller.avatar,
                sellerType: seller.sellerType,
              },
           }
        }
      }
    }
    return null;
  }, [products]);


  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    getProductById,
    isLoaded: !loadingInitial
  }), [products, sellersWithProducts, loadingInitial, getProductById]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
