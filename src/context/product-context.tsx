
// src/context/product-context.tsx
"use client";
import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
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
  doc,
  documentId,
  DocumentData,
  Timestamp,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
  FieldPath,
} from "firebase/firestore";
import { app } from "@/lib/firebase"; 
import type { Product, Seller } from "@/types";


const db = getFirestore(app);

type ProductContextType = {
  products: DocumentData[];
  sellersWithProducts: Seller[];
  loadingInitial: boolean;
  error: any;
  getProductById: (id: string) => Promise<Product | null>;
  addProduct: (productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => Promise<string | null>;
  removeProduct: (sellerId: string, productId: string) => Promise<void>;
  updateProduct: (sellerId: string, productId: string, updatedData: Partial<Product>) => Promise<void>;
};

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const useProducts = () => {
  const ctx = useContext(ProductContext);
  if (!ctx) throw new Error("useProducts must be used inside ProductProvider");
  return ctx;
};

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<DocumentData[]>([]);
  const [sellersWithProducts, setSellersWithProducts] = useState<Seller[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<any>(null);

  useEffect(() => {
    console.info("[Products] Provider mounted");
    
    // Smoke test
    (async () => {
      const pRef = doc(db, "sellers", "LVPhYqCSBxfy0909PkrU4tTEGU12".replace(/\s/g,""), "products", "65URY0vLhLPbzfUC8HHf");
      try {
        const p = await getDoc(pRef);
        console.info("[Smoke] Direct getDoc exists:", p.exists(), "data:", p.data());
      } catch (e) {
        console.error("[Smoke] Direct getDoc error:", e);
      }
    })();

    console.info("[Products] Starting collectionGroup stream...");
    const q = query(
      collectionGroup(db, "products"),
      where("isActive", "==", true),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const unsub = onSnapshot(q, async (snap) => {
      console.info("[Products] Snapshot size =", snap.size);
      if (snap.empty) {
        setProducts([]);
        setSellersWithProducts([]);
        setLoadingInitial(false);
        setError(null);
        return;
      }
      
      const rows = snap.docs.map(d => {
        const sellerId = d.ref.parent.parent?.id ?? d.get("sellerId") ?? null;
        return { id: d.id, sellerId, ...d.data() };
      }).filter(r => !!r.sellerId);

      const uniqueSellerIds = Array.from(new Set(rows.map(r => r.sellerId)));
      
      const chunk = (arr: string[], size=10) => arr.reduce((acc,_,i)=> i%size? acc : [...acc, arr.slice(i,i+size)], [] as string[][]);
      const sellerChunks = chunk(uniqueSellerIds);

      const sellersMap = new Map<string, any>();
      for (const ids of sellerChunks) {
        if(ids.length > 0) {
            const sq = query(collection(db, "sellers"), where(documentId(), "in", ids));
            const sSnap = await getDocs(sq);
            sSnap.forEach(s => sellersMap.set(s.id, { id: s.id, ...s.data() }));
        }
      }

      const enriched = rows.map(p => ({ ...p, seller: sellersMap.get(p.sellerId!) })).filter(p => !!p.seller);
      const sellersData = Array.from(new Map(enriched.map(p => [p.seller.id, p.seller])).values());
      
      console.info("[Products] Enriched products =", enriched.length);
      
      setProducts(enriched);
      setSellersWithProducts(sellersData);
      setLoadingInitial(false);
      setError(null);

    }, (err) => {
      console.error("[Products] onSnapshot error", err);
      if (err.code === 'permission-denied') {
        console.error(">>> Firestore Permission Denied! Check your `firestore.rules` to ensure the collectionGroup query is allowed. It might require an authenticated user (`request.auth != null`) or specific public access rules like `allow read: if resource.data.isActive == true;`");
      }
      setLoadingInitial(false);
      setError(err);
    });

    return () => unsub();
  }, []);
  
  const addProduct = async (productData: Omit<Product, 'id' | 'seller'>, seller: Seller): Promise<string | null> => {
    try {
      const sellerRef = doc(db, 'sellers', seller.id);
      const productsCollectionRef = collection(sellerRef, 'products');
      const docRef = await addDoc(productsCollectionRef, { ...productData, createdAt: Timestamp.now() });
      return docRef.id;
    } catch (error) {
      console.error("Error adding product: ", error);
      return null;
    }
  };

  const removeProduct = async (sellerId: string, productId: string) => {
    try {
      const productRef = doc(db, 'sellers', sellerId, 'products', productId);
      await deleteDoc(productRef);
    } catch (error) {
      console.error("Error removing product: ", error);
    }
  };
  
   const updateProduct = async (sellerId: string, productId: string, updatedData: Partial<Product>) => {
    try {
      const productRef = doc(db, 'sellers', sellerId, 'products', productId);
      await setDoc(productRef, updatedData, { merge: true });
    } catch (error) {
      console.error("Error updating product: ", error);
    }
  };

  const getProductById = useCallback(async (id: string): Promise<Product | null> => {
    const cachedProduct = products.find(p => p.id === id);
    if (cachedProduct) return cachedProduct as Product;
    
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
