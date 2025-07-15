import type { User as FirebaseUser } from "firebase/auth";
import type { User as FirebaseAdminUser } from "firebase-admin/auth";

export type User = FirebaseUser | FirebaseAdminUser | null;

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  dataAiHint?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
}

export interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  totalPrice: number;
}

export interface ProductContextType {
  products: Product[];
  addProduct: (product: Product) => void;
}
