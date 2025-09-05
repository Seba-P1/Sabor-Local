

import type { User as FirebaseUser, UserCredential } from "firebase/auth";
import type { User as FirebaseAdminUser } from "firebase-admin/auth";
import type { Timestamp, QueryDocumentSnapshot, DocumentData, DocumentReference } from "firebase/firestore";

export type UserRole = 'buyer' | 'seller' | 'delivery' | 'admin';

export interface UserProfile {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    sellerId?: string; // Present if role is 'seller'
}


export type User = FirebaseUser | null;

export type SellerType = 'cocinero' | 'cocinera' | 'restaurante' | 'bar' | 'local';

export interface Reputation {
    average: number;
    count: number;
}

export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface TimeShift {
  day: DayOfWeek;
  opening: string; // "HH:mm" format
  closing: string; // "HH:mm" format
}


export interface Seller {
  id: string;
  name: string;
  sellerType: SellerType;
  avatar: string;
  address: string;
  phone: string;
  bio: string;
  shippingPrice?: number;
  reputation?: Reputation;
  mp_access_token?: string;
  mp_refresh_token?: string;
  mp_user_id?: number;
  mp_expires_in?: number;
  mp_connected_at?: string;
  
  // Advanced schedule fields
  manualStatus?: 'open' | 'closed';
  temporaryCloseUntil?: Timestamp | null;
  workingDays?: DayOfWeek[];
  shifts?: TimeShift[];

  // Deprecated fields
  openingTime?: string; 
  closingTime?: string;
}

export interface VariantOption {
    id: string; // e.g., 'carne_suave'
    label: string; // e.g., 'Carne Suave'
    stock: number;
    extraUnitPrice?: number; // Precio por unidad extra
}

export interface VariantGroup {
    variantGroup: string; // e.g., 'Sabores' or 'Tamaño'
    type: 'single' | 'multi'; // 'single' for radio buttons, 'multi' for checkboxes/counters
    selectionCount: number; // e.g., 1 for size, or 12 for a dozen empanadas
    options: VariantOption[];
}


export interface Product extends DocumentData {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  images: string[];
  category: string;
  stock: number; // General stock, variants can override
  isActive: boolean;
  dataAiHint?: string;
  seller: Seller;
  variants: VariantGroup[];
  createdAt: Timestamp;
  ref?: DocumentReference;
}

export interface SelectedVariant {
  variantGroup: string;
  selectedOptions: {
      id: string;
      label: string;
      quantity: number; // Cantidad base (incluida en el precio)
      extraQuantity?: number; // Unidades extra (con costo adicional)
  }[];
}


export interface CartItem {
  productId: string;
  productName: string;
  sellerId?: string;
  quantity: number; // This represents the number of "main products", e.g., 2 dozens
  basePrice: number;
  selected_variants: SelectedVariant[];
  totalPrice: number;
}

// This type is used for displaying items in the UI (e.g., order history)
export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number; // The price at the time of purchase
  variants: SelectedVariant[];
}

// This type is sent to the backend to create a preference. It's minimal and secure.
export interface OrderItemForApi {
    id: string;
    quantity: number;
    name: string; // Name is for display purposes on Mercado Pago's checkout
    price: number;
    variants?: SelectedVariant[];
}


export interface Buyer {
    id: string;
    name: string;
    email: string;
    phone: string;
    reputation?: Reputation;
    role: 'buyer';
}

export type OrderStatus = 'pendiente' | 'aceptado' | 'entregado' | 'cancelado';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface Order {
    id: string;
    buyer: { id: string; name: string; email: string; phone: string };
    sellerId: string;
    items: OrderItem[];
    totalPrice: number;
    shippingOption: 'delivery' | 'pickup';
    deliveryAddress: string | null;
    createdAt: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    deliveryPersonId?: string | null;
    isDeliveryRated?: boolean;
    isSellerRated?: boolean;
    isBuyerRated?: boolean;
}

export interface DeliveryPerson {
    id: string;
    name: string;
    phone: string;
    email: string;
    avatar: string;
    isAvailable: boolean;
    rating?: Reputation;
    dni?: string;
    workZones?: string[];
}

export type ShippingAlertStatus = 'pending' | 'accepted' | 'completed' | 'cancelled';

export interface ShippingAlert {
    id: string;
    orderId: string;
    seller: { id: string, name: string, address: string, phone: string };
    deliveryPersonId: string | null;
    deliveryAddress: string;
    items: OrderItem[];
    total: number;
    status: ShippingAlertStatus;
    createdAt: string;
}

export interface Rating {
    id: string;
    orderId: string;
    ratedByUserId: string;
    ratedUserId: string;
    roleOfRatedUser: 'seller' | 'buyer' | 'delivery';
    score: number;
    comment: string;
    createdAt: string;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  isLoading: boolean;
  authError: string | null;
  setAuthError: (error: string | null) => void;
  loginWithEmail: (email: string, pass: string) => Promise<UserCredential | null>;
  registerWithEmail: (email: string, pass: string) => Promise<UserCredential | null>;
  loginWithGoogle: () => Promise<UserCredential | null>;
}

export interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (itemIdentifier: string) => void;
  updateQuantity: (itemIdentifier: string, newQuantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  totalPrice: number;
}

export interface ProductContextType {
  products: Product[];
  addProduct: (sellerId: string, productData: Omit<Product, 'id' | 'seller'>) => Promise<void>;
  updateProduct: (sellerId: string, productId: string, productData: Partial<Product>) => Promise<void>;
  removeProduct: (sellerId: string, productId: string) => Promise<void>;
  getProductById: (sellerId: string, id: string) => Promise<Product | null>;
  isLoaded: boolean;
}

export interface SellerContextType {
  sellerProfile: Seller | null,
  getSellerById: (id: string) => Promise<Seller | null>;
  createSellerProfile: (sellerId: string, initialData: Omit<Seller, 'id'>) => Promise<void>;
  updateSeller: (sellerId: string, sellerData: Partial<Omit<Seller, 'id'>>) => Promise<void>;
  addSellerRating: (sellerId: string, newRating: number) => Promise<void>;
  isLoaded: boolean;
}

export interface OrderContextType {
    orders: Order[];
    loadUserOrders: (uid: string) => Promise<void>;
    addOrder: (order: Omit<Order, 'createdAt' | 'id'> & { id: string }) => Promise<void>;
    updateOrderStatus: (orderId: string, status: OrderStatus, deliveryPersonId?: string | null) => Promise<void>;
    updateOrderPaymentStatus: (orderId: string, paymentStatus: PaymentStatus) => Promise<void>;
    getOrderById: (id: string) => Order | null;
    setDeliveryAsRated: (orderId: string) => Promise<void>;
    setSellerAsRated: (orderId: string) => Promise<void>;
    setBuyerAsRated: (orderId: string) => Promise<void>;
    isLoaded: boolean;
}

export interface BuyerContextType {
  getBuyerById: (userId: string) => Promise<Buyer | null>;
  updateBuyer: (buyerId: string, buyerData: Partial<Omit<Buyer, 'id'>>) => Promise<void>;
  addBuyerRating: (buyerId: string, newRating: number) => Promise<void>;
  isLoaded: boolean;
  buyerProfile: Buyer | null;
}

export interface DeliveryPersonContextType {
    loadDeliveryPersonProfile: (uid: string) => Promise<void>;
    getDeliveryPersonById: (userId: string) => Promise<DeliveryPerson | null>;
    createDeliveryPersonProfile: (personId: string, data: Omit<DeliveryPerson, 'id'>) => Promise<void>;
    updateDeliveryPerson: (personId: string, data: Partial<DeliveryPerson>) => Promise<void>;
    setAvailability: (id: string, isAvailable: boolean) => void;
    addRating: (id: string, newRating: number) => void;
    isLoaded: boolean;
    deliveryPersonProfile: DeliveryPerson | null;
}

export interface ShippingAlertContextType {
    createShippingAlert: (data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId'>) => void;
    acceptShippingAlert: (alertId: string, deliveryPersonId: string) => void;
    updateShippingAlertStatus: (alertId: string, status: ShippingAlertStatus) => void;
    getAlertsBySeller: (sellerId: string) => Promise<ShippingAlert[]>;
    getAlertsByDeliveryPerson: (personId: string) => Promise<ShippingAlert[]>;
    getAvailableAlerts: () => Promise<ShippingAlert[]>;
    isLoaded: boolean;
}

export interface RatingContextType {
    addRating: (ratingData: Omit<Rating, 'id' | 'createdAt'>) => Promise<void>;
    getRatingsForUser: (userId: string) => Promise<Rating[]>;
    isLoaded: boolean;
}

export type SellerFormValues = Partial<Omit<Seller, 'id' | 'avatar'>> & {
    avatar?: FileList | string | null;
};
