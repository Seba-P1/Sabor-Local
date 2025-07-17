
import type { User as FirebaseUser } from "firebase/auth";
import type { User as FirebaseAdminUser } from "firebase-admin/auth";

export type User = FirebaseUser | FirebaseAdminUser | null;

export type SellerType = 'cocinero' | 'cocinera' | 'restaurante' | 'bar' | 'local';

export interface Seller {
  id: string;
  name: string;
  sellerType: SellerType;
  avatar: string;
  address: string;
  phone: string;
  bio: string;
  shippingPrice?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  category: string;
  stock: number;
  isActive: boolean;
  dataAiHint?: string;
  seller: Seller; 
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Buyer {
    id: string;
    name: string;
    email: string;
    phone: string;
}

export type OrderStatus = 'pendiente' | 'aceptado' | 'entregado' | 'cancelado';

export interface Order {
    id: string;
    buyer: Buyer;
    sellerId: string;
    items: CartItem[];
    totalPrice: number;
    shippingOption: 'delivery' | 'pickup';
    deliveryAddress: string | null;
    createdAt: string;
    status: OrderStatus;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
}

export interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  totalPrice: number;
  decreaseStock: (productId: string, quantity: number) => void;
}

export interface ProductContextType {
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'seller'>, seller: Seller) => void;
  removeProduct: (productId: string) => void;
  updateProduct: (product: Product) => void;
  decreaseStock: (productId: string, quantity: number) => void;
  isLoaded: boolean;
}

export interface SellerContextType {
  sellers: Seller[];
  getSellerById: (id: string) => Seller | null;
  updateSeller: (seller: Seller) => void;
  isLoaded: boolean;
}

export interface OrderContextType {
    orders: Order[];
    addOrder: (order: Omit<Order, 'id' | 'createdAt' | 'status'>, showToast?: () => void) => void;
    updateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

export interface BuyerContextType {
  buyers: Buyer[];
  getBuyerById: (id: string) => Buyer | null;
  updateBuyer: (buyer: Buyer) => void;
}

// Seller form might not always include all seller fields
export type SellerFormValues = Partial<Omit<Seller, 'id'>> & {
    avatar?: FileList | string;
};
