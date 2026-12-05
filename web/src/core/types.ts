export type OrderStatus =
  | 'Confirmed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Arriving'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethodType = 'UPI' | 'Card' | 'Ember Wallet' | 'Cash on Delivery';

export type ImageKey =
  | 'hero'
  | 'charcoal'
  | 'saffron'
  | 'kuro'
  | 'forno'
  | 'cacao'
  | 'biryani'
  | 'gnocchi'
  | 'burger'
  | 'elixir';

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  note: string;
  price: number;
  vegetarian: boolean;
  available: boolean;
  imageKey: ImageKey;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  area: string;
  rating: number;
  etaMinutes: number;
  deliveryFee: number;
  imageKey: ImageKey;
  menu: MenuItem[];
}

export interface CartItem {
  restaurantId: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  vegetarian: boolean;
  imageKey: ImageKey;
}

export type CouponType = 'percentage' | 'flat' | 'free_delivery';

export interface Coupon {
  code: string;
  type: CouponType;
  value: number;
  minOrder: number;
  maxDiscount?: number;
  label: string;
}

export interface BillBreakdown {
  subtotal: number;
  discount: number;
  gstRate: number;
  gstAmount: number;
  deliveryFee: number;
  platformFee: number;
  grandTotal: number;
  couponCode: string | null;
  couponError: string | null;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  customerName: string;
  deliveryAddress: string;
  notes?: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderItem[];
  bill: BillBreakdown;
  status: OrderStatus;
  paymentMethod: PaymentMethodType;
  transactionId: string;
  courierName: string;
  courierRating: number;
  etaMinutes: number;
}

export interface PriceUndoEntry {
  restaurantId: string;
  menuItemId: string;
  previousPrice: number;
}

export interface SalesReport {
  totalOrders: number;
  completedOrders: number;
  activeOrders: number;
  cancelledOrders: number;
  grossSales: number;
  totalDiscounts: number;
  totalGst: number;
  netRevenue: number;
  averageOrderValue: number;
  dailySeries: { label: string; revenue: number; orders: number }[];
}

export interface RestaurantRevenueRow {
  restaurantId: string;
  restaurantName: string;
  cuisine: string;
  orderCount: number;
  totalRevenue: number;
  revenueSharePercent: number;
}

export interface TopDishRow {
  name: string;
  restaurantName: string;
  unitsSold: number;
  revenue: number;
}

export const ORDER_STAGES: OrderStatus[] = [
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Arriving',
  'Delivered',
];
