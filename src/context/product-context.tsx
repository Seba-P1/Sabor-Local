
"use client";

import type { ReactNode } from "react";
import { createContext, useState, useMemo, useCallback, useEffect, useContext } from "react";
import type { Product, ProductContextType, Seller } from "@/types";
import { db } from "@/lib/firebase";
import { collection, doc, addDoc, deleteDoc, updateDoc, getDoc, getDocs, onSnapshot, collectionGroup, query, where, documentId } from "firebase/firestore";
import { SellerContext } from "./seller-context";
import { useAuth } from "@/hooks/use-auth";

export const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const sellerContext = useContext(SellerContext);
  const { user } = useAuth();

  useEffect(() => {
    if (!sellerContext || !sellerContext.isLoaded) return;
  
    const q = query(collectionGroup(db, 'products'));

    const unsubscribe = onSnapshot(q, async (querySnapshot) => {
        const productsData: Product[] = [];
        
        const sellerPromises = querySnapshot.docs.map(async (doc) => {
            const sellerId = doc.ref.parent.parent?.id;
            if (sellerId) {
                const seller = await sellerContext.getSellerById(sellerId);
                if (seller) {
                    productsData.push({
                        id: doc.id,
                        ...(doc.data() as Omit<Product, 'id' | 'seller'>),
                        seller: {
                            id: seller.id,
                            name: seller.name,
                            avatar: seller.avatar
                        },
                        variants: doc.data().variants || []
                    });
                }
            }
        });

        await Promise.all(sellerPromises);
        setProducts(productsData.sort((a,b) => a.name.localeCompare(b.name)));
        setIsLoaded(true);

    }, (error) => {
        console.error("Error fetching products:", error);
        setIsLoaded(true);
    });

    return () => unsubscribe();
  }, [sellerContext]);

  const addProduct = useCallback(async (productData: Omit<Product, 'id' | 'seller'>, seller: Seller) => {
    const productsCollectionRef = collection(db, "sellers", seller.id, "products");
    await addDoc(productsCollectionRef, productData);
  }, []);

  const removeProduct = useCallback(async (sellerId: string, productId: string) => {
    const productDocRef = doc(db, "sellers", sellerId, "products", productId);
    await deleteDoc(productDocRef);
  }, []);

  const updateProduct = useCallback(async (sellerId: string, productId: string, updatedProductData: Partial<Product>) => {
    const productDocRef = doc(db, "sellers", sellerId, "products", productId);
    await updateDoc(productDocRef, updatedProductData);
  }, []);
  
  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    // First, try to find the product in the already loaded state
    const existingProduct = products.find(p => p.id === productId);
    if(existingProduct) return existingProduct;

    // If not found, fetch from Firestore (fallback)
    const q = query(collectionGroup(db, 'products'), where(documentId(), '==', productId));
    
    try {
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
            const productDoc = snapshot.docs[0];
            const productData = productDoc.data() as Omit<Product, 'id' | 'seller'>;
            const sellerId = productDoc.ref.parent.parent?.id;

            if (sellerContext && sellerId) {
                const sellerInfo = await sellerContext.getSellerById(sellerId);
                if (sellerInfo) {
                    return {
                        ...productData,
                        id: productDoc.id,
                        seller: {
                            id: sellerInfo.id,
                            name: sellerInfo.name,
                            avatar: sellerInfo.avatar
                        },
                        variants: productData.variants || [],
                    };
                }
            }
        }
    } catch(e) {
        console.error("Error fetching product by ID:", e)
    }

    return null;
  }, [products, sellerContext]);

  const value = useMemo(() => ({
    products,
    addProduct,
    removeProduct,
    updateProduct,
    getProductById,
    isLoaded
  }), [products, addProduct, removeProduct, updateProduct, getProductById, isLoaded]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};
