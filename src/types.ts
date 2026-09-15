export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  costPrice?: number;
  cost_price?: number;
  category: string;
  stockQuantity: number;
  reorderThreshold?: number;
  reorder_threshold?: number;
  isAvailable: boolean;
  is_available?: boolean;
  imageUrl?: string;
  image?: string;
  preparation_time?: number;
  preparationTime?: number;
  veg_or_nonveg?: "veg" | "non-veg" | "egg";
  vegOrNonVeg?: "veg" | "non-veg" | "egg";
  is_featured?: boolean;
  isFeatured?: boolean;
  display_order?: number;
  displayOrder?: number;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id?: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  special_instruction?: string;
  created_at?: string;
}

export type OrderStatus = 
  | "PLACED" 
  | "CONFIRMED" 
  | "PREPARING" 
  | "READY" 
  | "SERVED" 
  | "COMPLETED" 
  | "CANCELLED"
  // Legacy aliases and lowercase formats for backward compatibility
  | "Being Prepared" 
  | "Prepared" 
  | "Order Ready" 
  | "Delivered"
  | "in_kitchen"
  | "preparing"
  | "ready"
  | "delivered"
  | "settled"
  | "paid"
  | "draft"
  | "created";

export interface OrderStatusHistoryItem {
  id: string;
  order_id: string;
  status: OrderStatus;
  changed_by: string;
  changed_at: string;
  notes?: string;
}

export interface RestaurantTable {
  id: string;
  table_number: string;
  capacity: number;
  area?: string;
  name?: string;
  section?: string;
  status: "AVAILABLE" | "OCCUPIED" | "RESERVED" | "CLEANING" | "available" | "occupied" | "reserved" | "cleaning";
  current_order_id?: string;
  current_order_number?: string;
  current_order_total?: number;
  created_at?: string;
  updated_at?: string;
}

export interface OrderDetails {
  serviceType: "dine-in" | "take-away" | "delivery";
  tableNumber?: string;
  table_id?: string;
  customerName?: string;
  customer_id?: string;
  contactNumber?: string;
  specialNotes?: string;
  kitchenNote?: string;
  pickupTime?: string;
  paymentMethod: "counter" | "scanner" | "cash" | "card" | "upi";
}

export interface OrderRound {
  round: number;
  timestamp: string;
  items: {
    id?: string;
    menu_item_id?: string;
    name: string;
    qty: number;
    price: number;
    originalPrice?: number;
    unit_price?: number;
    subtotal?: number;
    special_instruction?: string;
    round?: number;
    ordered_at?: string;
  }[];
}

export interface PlacedOrder {
  id: string;
  order_number?: string;
  orderNo?: string;
  timestamp: string;
  created_at?: string;
  updated_at?: string;
  completed_at?: string;
  customer_id?: string;
  customerName?: string;
  contactNumber?: string;
  customerEmail?: string;
  customerAddress?: string;
  table_id?: string;
  tableNumber?: string;
  tableId?: string;
  deliveryType?: "dine_in" | "delivery" | "take_away";
  deliveryFee?: number;
  settled?: boolean;
  items: {
    id?: string;
    menu_item_id?: string;
    name: string;
    qty: number;
    price: number;
    originalPrice?: number;
    unit_price?: number;
    subtotal?: number;
    special_instruction?: string;
    round?: number;
    ordered_at?: string;
  }[];
  rounds?: OrderRound[];
  order_items?: OrderItem[];
  subtotal?: number;
  tax?: number;
  discount?: number;
  total: number;
  serviceType: "dine-in" | "take-away" | "delivery";
  order_type?: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  paymentMethod?: "counter" | "scanner" | "cash" | "card" | "upi";
  payment_method?: "CASH" | "CARD" | "UPI" | "COUNTER" | "SCANNER";
  payment_status?: "PENDING" | "PAID";
  status: OrderStatus;
  details: OrderDetails;
  status_history?: OrderStatusHistoryItem[];
  specialNotes?: string;
  discountAmount?: number;
  is_prepaid?: boolean;
  isPrepaid?: boolean;
  isGstEnabled?: boolean;
  gstRatePercent?: number;
  cgst?: number;
  sgst?: number;
  serviceCharge?: number;
  packagingCharge?: number;
  deliveryCharge?: number;
}

export interface TableBooking {
  id: string;
  customerName: string;
  contactNumber: string;
  guests: number;
  date: string;
  timeSlot: string;
  seatingArea: string;
  specialNotes?: string;
  status: "Confirmed" | "Completed" | "Cancelled";
  createdAt: string;
}

export interface SettlementRecord {
  orderId: string;
  customerName: string;
  tableNumber?: string;
  serviceType: "dine-in" | "take-away";
  subtotal: number;
  discountType: "none" | "percent" | "flat";
  discountValue: number;
  discountAmount: number;
  taxableAmount: number;
  isGstEnabled: boolean;
  gstRatePercent: number;
  cgst: number;
  sgst: number;
  serviceCharge: number;
  packagingCharge: number;
  deliveryCharge: number;
  netPayable: number;
  paymentMethod: "cash" | "card" | "upi";
  cashTendered?: number;
  changeReturned?: number;
  cardRefNumber?: string;
  upiTxnId?: string;
  settledAt: string;
}

export interface ApiLog {
  id: string;
  timestamp: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  payload?: any;
  status: number;
  response: any;
  durationMs: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ShiftCashDrawer {
  id: string;
  shiftDate: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingFloat: number;
  cashSales: number;
  upiSales: number;
  cardSales: number;
  cashDrops: number; // expenses / payouts paid out from drawer
  expectedCashInDrawer: number;
  actualCountedCash?: number;
  cashDiscrepancy?: number;
  notes?: string;
  status: "OPEN" | "CLOSED";
}

export interface SalesVelocityItem {
  id: string;
  name: string;
  category: string;
  unitsSold: number;
  revenue: number;
  costPrice: number;
  sellingPrice: number;
  profitMarginPercent: number;
  grossProfit: number;
  currentStock: number;
  reorderThreshold: number;
  isReorderNeeded: boolean;
  status: "fast-moving" | "steady" | "slow-moving" | "critical-reorder";
}

export interface CashFlowMetrics {
  period: "today" | "week" | "month" | "all" | "custom";
  startDate: string;
  endDate: string;
  totalOrders: number;
  settledOrders: number;
  pendingSettlementOrders: number;
  grossRevenue: number;
  totalDiscounts: number;
  netRevenue: number;
  totalCgst: number;
  totalSgst: number;
  totalTax: number;
  totalServiceCharges: number;
  totalPackagingCharges: number;
  estimatedFoodCost: number;
  estimatedGrossProfit: number;
  estimatedGrossMarginPercent: number;
  cashCollected: number;
  upiCollected: number;
  cardCollected: number;
  averageOrderValue: number;
}

export interface RestaurantSettings {
  prepaid_only: boolean;
  restaurant_name?: string;
  gst_rate?: number;
}

export interface CashierProfile {
  name: string;
  stationId: string;
  role: string;
  employeeId: string;
  shift: string;
  phone: string;
  email?: string;
  assignedTables?: string;
}


