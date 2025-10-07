

import type { User as FirebaseUser } from "firebase/auth";
import type { Timestamp, DocumentReference } from "firebase/firestore";

export type UserRole = 'buyer' | 'seller' | 'delivery_person' | 'admin';

export interface Reputation {
    average: number;
    count: number;
}

export interface SellerProfileData {
    storeName: string;
    bio: string;
    address: string;
    avatar: string;
    coverImage?: string; // New field for cover image
    sellerType?: SellerType;
    shippingPrice?: number;
    reputation?: Reputation;
    mp_access_token?: string;
    mp_refresh_token?: string;
    mp_user_id?: number;
    mp_expires_in?: number;
    mp_connected_at?: string;
    manualStatus?: 'open' | 'closed';
    temporaryCloseUntil?: Timestamp | null;
    workingDays?: DayOfWeek[];
    shifts?: TimeShift[];
}

export interface DeliveryProfileData {
    isAvailable?: boolean;
    workZones?: string[];
    reputation?: Reputation;
    dni?: string;
    avatar?: string;
}


// Representa los datos privados de un usuario en la colección 'users'
export interface UserProfile {
    id: string;
    name: string;
    email: string;
    phone: string;
    avatar: string; // Global user avatar (from Google, etc.)
    roles: UserRole[];
    createdAt: any; // serverTimestamp on create
    updatedAt?: any; // serverTimestamp on update
    
    // Perfiles anidados
    sellerProfile?: SellerProfileData;
    deliveryProfile?: DeliveryProfileData;
    buyerReputation?: Reputation;
    dni?: string;
    address?: string;
    workZones?: string[];
    isAvailable?: boolean;
}

// Representa los datos públicos de un usuario en la colección 'publicUsers'
export interface PublicUserProfile {
    id: string;
    name: string;
    avatar?: string;
    roles: UserRole[];
    sellerProfile?: {
        storeName: string;
        bio: string;
        reputation?: Reputation;
        avatar: string; // Specific avatar for the seller persona
        coverImage?: string; // New field for cover image
        manualStatus?: 'open' | 'closed';
        temporaryCloseUntil?: Timestamp | null;
        workingDays?: DayOfWeek[];
        shifts?: TimeShift[];
        sellerType?: SellerType;
    };
    deliveryProfile?: {
        reputation?: Reputation;
        avatar?: string; // Specific avatar for the delivery persona
    };
    buyerReputation?: Reputation;
}


export type User = FirebaseUser;

export type SellerType = 'cocinero' | 'cocinera' | 'restaurante' | 'bar' | 'local';

export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface TimeShift {
  day: DayOfWeek;
  opening: string; // "HH:mm" format
  closing: string; // "HH:mm" format
}

// Este tipo ya no es una colección principal. Se anida en UserProfile.
export type Seller = SellerProfileData & { id: string };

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


export interface Product {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  images: string[];
  category: string;
  stock: number; // General stock, variants can override
  isActive: boolean;
  dataAiHint?: string;
  sellerId: string; // 🔑 Campo plano, ya no es un objeto anidado.
  seller: PublicUserProfile; // Opcional, para enriquecimiento en el cliente.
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
  sellerId: string;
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


export type OrderStatus = 'pendiente' | 'aceptado' | 'entregado' | 'cancelado';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface Buyer {
    id: string;
    name: string;
    email: string;
    phone?: string;
}

export interface Order {
    id: string;
    buyer: Buyer;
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

export type DeliveryPerson = UserProfile;

export type ShippingAlertStatus = 'pending' | 'accepted' | 'completed' | 'cancelled';

export interface ShippingAlert {
    id: string;
    orderId: string;
    sellerId: string;
    deliveryPersonId: string | null;
    deliveryAddress: string;
    zone?: string; // Add zone for querying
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
    roleOfRatedUser: 'seller' | 'buyer' | 'delivery_person';
    score: number;
    comment: string;
    createdAt: string;
}

export interface UserContextType {
  user: FirebaseUser | null;
  userProfile: UserProfile | null;
  isLoaded: boolean;
  isLoading: boolean;
  authError: string | null;
  setAuthError: (error: string | null) => void;
  loginWithEmail: (email: string, pass: string) => Promise<FirebaseUser | null>;
  registerWithEmail: (email: string, pass: string) => Promise<FirebaseUser | null>;
  loginWithGoogle: () => Promise<FirebaseUser | null>;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;
  addRoleToUser: (role: UserRole, profileData?: Partial<SellerProfileData> | Partial<DeliveryProfileData>) => Promise<void>;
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
  addProduct: (sellerId: string, productData: Omit<Product, 'id' | 'seller' | 'sellerId' | 'createdAt' | 'isActive'>) => Promise<void>;
  updateProduct: (sellerId: string, productId: string, productData: Partial<Product>) => Promise<void>;
  removeProduct: (sellerId: string, productId: string) => Promise<void>;
  getProductById: (sellerId: string, id: string) => Promise<Product | null>;
  isLoaded: boolean;
}

// Deprecado, la funcionalidad se movió a UserContext
export interface SellerContextType {
  sellerProfile: UserProfile | null,
  getSellerById: (id: string) => Promise<PublicUserProfile | null>;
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

export interface DeliveryPersonContextType {
    loadDeliveryPersonProfile: (uid: string) => Promise<void>;
    createDeliveryPersonProfile: (uid: string, email: string, data: Partial<DeliveryPerson>) => Promise<void>;
    updateDeliveryPersonProfile: (personId: string, data: Partial<DeliveryPerson>) => Promise<void>;
    setAvailability: (id: string, isAvailable: boolean) => void;
addRating: (id: string, newRating: number) => void;
    isLoaded: boolean;
    deliveryPersonProfile: DeliveryPerson | null;
}

export interface ShippingAlertContextType {
    createShippingAlert: (data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId'>) => void;
    acceptShippingAlert: (alertId: string, deliveryPersonId: string) => Promise<void>;
    updateShippingAlertStatus: (alertId: string, status: ShippingAlertStatus) => void;
    isLoaded: boolean;
}

export interface RatingContextType {
    addRating: (ratingData: Omit<Rating, 'id' | 'createdAt'>) => Promise<void>;
    getRatingsForUser: (userId: string) => Promise<Rating[]>;
    isLoaded: boolean;
}

export type SellerFormValues = Partial<Omit<Seller, 'id' | 'avatar'>> & {
    avatar?: FileList | string | null;
    sellerType?: SellerType;
};
