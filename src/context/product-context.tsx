
"use client";

import React from "react";

// Este archivo está obsoleto. La lógica se ha movido a /hooks/use-products.ts
// Se mantiene temporalmente para evitar errores de importación en otros archivos no migrados.
// En una limpieza futura, este archivo y sus importaciones deben ser eliminados.

export const ProductContext = React.createContext(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (process.env.NODE_ENV === 'development') {
    console.warn("DEPRECATED: ProductProvider is no longer in use. Product logic has been moved to the useProducts hook.");
  }
  return <>{children}</>;
};
