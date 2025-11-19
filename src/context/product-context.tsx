
'use client'

import { createContext, useContext } from 'react'
import { useProducts } from '@/hooks/use-products'
import type { Product } from '@/types'

// Define el tipo para el valor del contexto, que coincida con lo que retorna useProducts
interface ProductContextType {
  products: Product[];
  isLoading: boolean;
  error: Error | null;
  addProduct: (productData: Omit<Product, 'id' | 'seller' | 'createdAt' | 'sellerId' | 'isActive'>) => Promise<Product | null>;
  updateProduct: (productId: string, productData: Partial<Product>) => Promise<void>;
  removeProduct: (productId: string) => Promise<void>;
  getProductById: (productId: string) => Promise<Product | null>;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined)

/**
 * ProductProvider es un componente que utiliza el hook `useProducts` 
 * y provee su estado y funciones a través de un contexto de React.
 * Esto permite que cualquier componente hijo pueda acceder a los datos de productos
 * sin tener que llamar al hook directamente.
 */
export function ProductProvider({ children }: { children: React.ReactNode }) {
  const productsState = useProducts()
  return (
    <ProductContext.Provider value={productsState}>
      {children}
    </ProductContext.Provider>
  )
}

/**
 * Hook personalizado para consumir el ProductContext.
 * Simplifica el acceso al contexto y asegura que se use dentro de un ProductProvider.
 */
export function useProductContext() {
  const context = useContext(ProductContext)
  if (!context) {
    throw new Error('useProductContext must be used within a ProductProvider')
  }
  return context
}
