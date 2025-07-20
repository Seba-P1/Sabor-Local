

import type { User as FirebaseUser } from "firebase/auth";
import type { User as FirebaseAdminUser } from "firebase-admin/auth";

export type User = FirebaseUser | FirebaseAdminUser | null;

export type SellerType = 'cocinero' | 'cocinera' | 'restaurante' | 'bar' | 'local';

export interface Reputation {
    average: number;
    count: number;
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
  // Campos para la integración con Mercado Pago OAuth
  mp_access_token?: string;
  mp_refresh_token?: string;
  mp_user_id?: number;
  mp_expires_in?: number;
  mp_connected_at?: string;
}

export interface ProductPresentationOption {
  id?: string;
  label: string; // e.g., "Unidad", "Media Docena"
  quantity: number; // e.g., 1, 6
  extra_price: number; // Can be 0
}

export interface Product {
  id: string;
  name: string;
  description: string;
  basePrice: number; // Price for a single unit
  images: string[];
  category: string;
  stock: number; // Total stock in units
  isActive: boolean;
  dataAiHint?: string;
  seller: Seller; 
  presentation_options?: ProductPresentationOption[]; // e.g., "Unidad", "Media Docena"
  flavors?: string[]; // e.g., "Carne", "Pollo"
}

export interface SelectedFlavor {
  name: string;
  quantity: number;
}

export interface SelectedPresentation {
    label: string;
    quantity: number; // How many of this presentation were selected (e.g. 2 dozens)
    unit_quantity: number; // How many single units per presentation (e.g. 12 for a dozen)
    price_per_presentation: number;
}

export interface CartItem {
  productId: string;
  productName: string;
  quantity: number; // Total number of presentations (e.g., if you add 1 dozen and 2 units, this is 2)
  basePrice: number;
  selected_presentations: SelectedPresentation[];
  selected_flavors: SelectedFlavor[];
  totalPrice: number; // Final price for the entire cart item
}

export interface OrderItem {
  id: string;
  name: string; // Product name at time of order
  quantity: number; // How many sets (e.g., 2 for two dozens)
  price: number; // Storing price at time of order for one SET
  presentation_label: string; // "Docena"
  flavors?: SelectedFlavor[];
}


export interface Buyer {
    id: string;
    name: string;
    email: string;
    phone: string;
    reputation?: Reputation;
}

export type OrderStatus = 'pendiente' | 'aceptado' | 'entregado' | 'cancelado';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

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

export interface DeliveryPerson {
    id: string;
    name: string;
    phone: string;
    email: string;
    avatar: string;
    isAvailable: boolean;
    rating?: Reputation;
}

export type ShippingAlertStatus = 'pending' | 'accepted' | 'completed' | 'cancelled';

export interface ShippingAlert {
    id: string;
    orderId: string;
    seller: Seller;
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
    roleOfRatedUser: 'seller' | 'buyer';
    score: number;
    comment: string;
    createdAt: string;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
}

export interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (itemIdentifier: string) => void;
  updateQuantity: (itemIdentifier: string, newQuantity: number) => void;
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
  getProductById: (id: string) => Product | null;
  isLoaded: boolean;
}

export interface SellerContextType {
  sellers: Seller[];
  getSellerById: (id: string) => Seller | null;
  updateSeller: (seller: Seller) => void;
  addSellerRating: (sellerId: string, newRating: number) => void;
  isLoaded: boolean;
}

export interface OrderContextType {
    orders: Order[];
    addOrder: (order: Omit<Order, 'createdAt' | 'items'> & { items: OrderItem[] }) => void;
    updateOrderStatus: (orderId: string, status: OrderStatus, deliveryPersonId?: string | null) => void;
    updateOrderPaymentStatus: (orderId: string, paymentStatus: PaymentStatus, showToast?: () => void) => void;
    getOrderById: (id: string) => Order | null;
    setDeliveryAsRated: (orderId: string) => void;
    setSellerAsRated: (orderId: string) => void;
    setBuyerAsRated: (orderId: string) => void;
    isLoaded: boolean;
}

export interface BuyerContextType {
  buyers: Buyer[];
  getBuyerById: (id: string) => Buyer | null;
  updateBuyer: (buyer: Buyer) => void;
  addBuyerRating: (buyerId: string, newRating: number) => void;
}

export interface DeliveryPersonContextType {
    deliveryPersons: DeliveryPerson[];
    getDeliveryPersonById: (id: string) => DeliveryPerson | null;
    updateDeliveryPerson: (person: DeliveryPerson) => void;
    setAvailability: (id: string, isAvailable: boolean) => void;
    addRating: (id: string, newRating: number) => void;
    isLoaded: boolean;
}

export interface ShippingAlertContextType {
    shippingAlerts: ShippingAlert[];
    createShippingAlert: (data: Omit<ShippingAlert, 'id' | 'status' | 'createdAt' | 'deliveryPersonId'>) => void;
    acceptShippingAlert: (alertId: string, deliveryPersonId: string) => void;
    updateShippingAlertStatus: (alertId: string, status: ShippingAlertStatus) => void;
    isLoaded: boolean;
}

export interface RatingContextType {
    ratings: Rating[];
    addRating: (ratingData: Omit<Rating, 'id' | 'createdAt'>) => void;
    getRatingsForUser: (userId: string) => Rating[];
}


// Seller form might not always include all seller fields
export type SellerFormValues = Partial<Omit<Seller, 'id'>> & {
    avatar?: FileList | string;
};
