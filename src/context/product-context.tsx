
"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import {
  getFirestore,
  collectionGroup,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  getDocs,
  collection,
  documentId,
  DocumentData,
  Timestamp,
  getDoc,
  FieldPath,
  deleteDoc,
  addDoc,
  doc,
  setDoc,
} from "firebase/firestore";
import { app } from "@/lib/firebase";
import type { Product, Seller } from "@/types";

const db = getFirestore(app);

type ProductContextType = {
  products: Product[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: any;
  getProductById: (id: string) => Promise<Product | null>;
  addProduct: (productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => Promise<string | null>;
  removeProduct: (sellerId: string, productId: string) => Promise<void>;
  updateProduct: (sellerId: string, productId: string, updatedData: Partial<Product>) => Promise<void>;
};

export const ProductContext = createContext<ProductContextType | undefined>(
  undefined
);

export const useProducts = () => {
  const ctx = useContext(ProductContext);
  if (!ctx) throw new Error("useProducts must be used inside ProductProvider");
  return ctx;
};

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<any>(null);

  useEffect(() => {
    console.info("[Products] Provider mounted. Starting data fetch...");
    
    // Smoke test to a specific, known document
    (async () => {
      const pRef = doc(db, "sellers", "LVPhYqCSBxfy0909PkrU4tTEGU12".replace(/\s/g, ""), "products", "65URY0vLhLPbzfUC8HHf");
      try {
        const p = await getDoc(pRef);
        console.info("[Smoke Test] Direct getDoc exists:", p.exists(), "data:", p.data());
      } catch (e) {
        console.error("[Smoke Test] Direct getDoc error:", e);
      }
    })();

    const q = query(
      collectionGroup(db, "products"),
      where("isActive", "==", true),
      orderBy("createdAt", "desc"),
      limit(50)
    );

    const unsub = onSnapshot(q, async (snap) => {
      console.info(`[Products] onSnapshot fired. Snapshot size = ${snap.size}`);
      if (snap.empty) {
        setProducts([]);
        setSellersWithProducts([]);
        setLoadingInitial(false);
        return;
      }

      const productDataWithSellerId = snap.docs.map(d => ({
        doc: d,
        sellerId: d.ref.parent.parent?.id ?? null,
      })).filter(item => item.sellerId);

      const uniqueSellerIds = Array.from(new Set(productDataWithSellerId.map(p => p.sellerId))) as string[];
      const sellersMap = new Map<string, Seller>();

      // Fetch sellers in chunks of 10
      const sellerChunks = [];
      for (let i = 0; i < uniqueSellerIds.length; i += 10) {
        sellerChunks.push(uniqueSellerIds.slice(i, i + 10));
      }

      for (const chunk of sellerChunks) {
        const sq = query(collection(db, "sellers"), where(documentId(), "in", chunk));
        const sSnap = await getDocs(sq);
        sSnap.forEach(sDoc => {
          sellersMap.set(sDoc.id, { id: sDoc.id, ...sDoc.data() } as Seller);
        });
      }

      const enrichedProducts = productDataWithSellerId.map(({ doc, sellerId }) => {
        const seller = sellersMap.get(sellerId!);
        if (!seller) return null;
        return { ...doc.data(), id: doc.id, seller } as Product;
      }).filter((p): p is Product => !!p);

      const sellersFromProducts = Array.from(new Map(enrichedProducts.map(p => [p.seller.id, p.seller])).values());
      
      console.info(`[Products] Data processing complete. Enriched products: ${enrichedProducts.length}, Unique sellers: ${sellersFromProducts.length}`);

      setProducts(enrichedProducts);
      setSellersWithProducts(sellersFromProducts);
      setLoadingInitial(false);
      setError(null);

    }, (err) => {
      console.error("[Products] onSnapshot error:", err);
      setError(err);
      setLoadingInitial(false);
    });

    return () => {
      console.info("[Products] Provider unmounted. Unsubscribing from snapshot.");
      unsub();
    };
  }, []);
  
  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller'>, seller: Seller): Promise<string | null> => {
    try {
      const sellerRef = doc(db, 'sellers', seller.id);
      const productsCollectionRef = collection(sellerRef, 'products');
      const docRef = await addDoc(productsCollectionRef, { ...productData, createdAt: Timestamp.now() });
      return docRef.id;
    } catch (error) {
      console.error("Error adding product: ", error);
      return null;
    }
  }, []);

  const removeProduct = useCallback(async (sellerId: string, productId: string) => {
    try {
      const productRef = doc(db, 'sellers', sellerId, 'products', productId);
      await deleteDoc(productRef);
    } catch (error) {
      console.error("Error removing product: ", error);
    }
  }, []);
  
  const updateProduct = useCallback(async (sellerId: string, productId: string, updatedData: Partial<Product>) => {
    try {
      const productRef = doc(db, 'sellers', sellerId, 'products', productId);
      await setDoc(productRef, updatedData, { merge: true });
    } catch (error) {
      console.error("Error updating product: ", error);
    }
  }, []);

  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    const cachedProduct = products.find(p => p.id === id);
    if (cachedProduct) return cachedProduct;
    
    try {
        const productQuery = query(collectionGroup(db, 'products'), where(documentId(), '==', id), limit(1));
        const snapshot = await getDocs(productQuery);

        if (snapshot.empty) return null;

        const productDoc = snapshot.docs[0];
        const sellerId = productDoc.ref.parent.parent?.id;

        if (!sellerId) return null;

        const sellerRef = doc(db, 'sellers', sellerId);
        const sellerDoc = await getDoc(sellerRef);
        const sellerData = sellerDoc.exists() ? { id: sellerDoc.id, ...sellerDoc.data() } as Seller : null;

        if (!sellerData) return null;

        return { id: productDoc.id, ...productDoc.data(), seller: sellerData } as Product;
    } catch(err: any) {
        console.error(`Error in getProductById direct fetch for ID ${id}:`, err);
        return null;
    }
  }, [products]);

  const value = useMemo(() => ({
    products,
    sellersWithProducts,
    loadingInitial,
    error,
    getProductById,
    addProduct,
    removeProduct,
    updateProduct
  }), [products, sellersWithProducts, loadingInitial, error, getProductById, addProduct, removeProduct, updateProduct]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
