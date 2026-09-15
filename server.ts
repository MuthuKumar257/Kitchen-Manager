import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import crypto from "crypto";

// Initialize express app
const app = express();
const PORT = 3000;

// Middleware for parsing JSON requests
app.use(express.json());

// ============================================================================
// DATA MODELS & INTERFACES
// ============================================================================

export interface DbMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stockQuantity: number;
  isAvailable: boolean;
  is_available: boolean;
  imageUrl: string;
  image: string;
  preparation_time: number;
  veg_or_nonveg: "veg" | "non-veg" | "egg";
  is_featured: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface DbOrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  special_instruction?: string;
  created_at: string;
}

export interface DbOrderStatusHistory {
  id: string;
  order_id: string;
  status: string;
  changed_by: string;
  changed_at: string;
  notes?: string;
}

export interface DbRestaurantTable {
  id: string;
  table_number: string;
  capacity: number;
  area: string;
  status: "AVAILABLE" | "OCCUPIED" | "RESERVED" | "CLEANING";
  current_order_id?: string;
  current_order_number?: string;
  current_order_total?: number;
  created_at: string;
  updated_at: string;
}

export interface DbOrder {
  id: string;
  order_number: string;
  customer_id: string;
  customerName: string;
  contactNumber?: string;
  table_id?: string;
  tableNumber?: string;
  order_type: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  serviceType: "dine-in" | "take-away" | "delivery";
  status: "PLACED" | "CONFIRMED" | "PREPARING" | "READY" | "SERVED" | "COMPLETED" | "CANCELLED" | "Being Prepared" | "Prepared" | "Order Ready" | "Delivered";
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  payment_status: "PENDING" | "PAID";
  payment_method?: "CASH" | "CARD" | "UPI" | "COUNTER" | "SCANNER";
  paymentMethod?: "counter" | "scanner" | "cash" | "card" | "upi";
  special_notes?: string;
  specialNotes?: string;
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
  }[];
  details: {
    serviceType: "dine-in" | "take-away" | "delivery";
    paymentMethod: "counter" | "scanner" | "cash" | "card" | "upi";
    tableNumber?: string;
    table_id?: string;
    customerName?: string;
    customer_id?: string;
    contactNumber?: string;
    specialNotes?: string;
    pickupTime?: string;
  };
  discountAmount?: number;
  isGstEnabled?: boolean;
  gstRatePercent?: number;
  cgst?: number;
  sgst?: number;
  serviceCharge?: number;
  packagingCharge?: number;
  deliveryCharge?: number;
  timestamp: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface DbTableBooking {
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

export interface DbSettlementRecord {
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

// ============================================================================
// DATABASE STORE INITIALIZATION & SEED DATA
// ============================================================================

let nextOrderSeq = 1024;

export const INITIAL_MENU_SEED: DbMenuItem[] = [
  {
    id: "dish-1",
    name: "Hyderabadi Chicken Dum Biryani",
    description: "Fragrant aged basmati rice layered with slow-cooked marinated chicken, saffron milk, fried onions, and fresh mint.",
    price: 320,
    category: "Biryani",
    stockQuantity: 40,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80",
    preparation_time: 25,
    veg_or_nonveg: "non-veg",
    is_featured: true,
    display_order: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-2",
    name: "Paneer Tikka Dum Biryani",
    description: "Tandoor-charred paneer cubes cooked in dum pot with aromatic basmati rice, caramelized onions, and royal spices.",
    price: 280,
    category: "Biryani",
    stockQuantity: 35,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=600&auto=format&fit=crop&q=80",
    preparation_time: 20,
    veg_or_nonveg: "veg",
    is_featured: true,
    display_order: 2,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-3",
    name: "Special Mutton Dum Biryani",
    description: "Succulent cuts of baby goat slow-cooked with basmati rice, saffron, kewra water, and authentic spices.",
    price: 420,
    category: "Biryani",
    stockQuantity: 25,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600&auto=format&fit=crop&q=80",
    preparation_time: 30,
    veg_or_nonveg: "non-veg",
    is_featured: true,
    display_order: 3,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-4",
    name: "Tandoori Chicken Tikka",
    description: "Tender chicken pieces marinated in spiced yogurt, smoked garlic, and Kashmiri chili, roasted in clay oven.",
    price: 290,
    category: "Starters",
    stockQuantity: 30,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80",
    preparation_time: 18,
    veg_or_nonveg: "non-veg",
    is_featured: false,
    display_order: 4,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-5",
    name: "Crispy Spring Rolls",
    description: "Crisp fried golden parcels stuffed with seasoned garden vegetables, glass noodles, and fresh scallions.",
    price: 180,
    category: "Starters",
    stockQuantity: 45,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80",
    preparation_time: 12,
    veg_or_nonveg: "veg",
    is_featured: false,
    display_order: 5,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-6",
    name: "Chilli Garlic Crispy Prawns",
    description: "Crisp jumbo prawns tossed in a wok with roasted garlic cloves, cracked pepper, and fiery red chili glaze.",
    price: 380,
    category: "Starters",
    stockQuantity: 20,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1559742811-822873691df8?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1559742811-822873691df8?w=600&auto=format&fit=crop&q=80",
    preparation_time: 15,
    veg_or_nonveg: "non-veg",
    is_featured: true,
    display_order: 6,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-7",
    name: "Murgh Makhani (Butter Chicken)",
    description: "Charcoal-grilled chicken morsels cooked in a velvety tomato, honey, and churned butter cream gravy.",
    price: 340,
    category: "Curries",
    stockQuantity: 35,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&auto=format&fit=crop&q=80",
    preparation_time: 20,
    veg_or_nonveg: "non-veg",
    is_featured: true,
    display_order: 7,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-8",
    name: "Shahi Paneer Butter Masala",
    description: "Fresh cottage cheese cubes simmered in a rich, mild cashew nut and butter tomato sauce with kasoori methi.",
    price: 270,
    category: "Curries",
    stockQuantity: 40,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80",
    preparation_time: 15,
    veg_or_nonveg: "veg",
    is_featured: true,
    display_order: 8,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-9",
    name: "Dal Makhani Royale",
    description: "Whole black urad lentils slow-simmered overnight over charcoal with churned butter and clotted cream.",
    price: 230,
    category: "Curries",
    stockQuantity: 50,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80",
    preparation_time: 15,
    veg_or_nonveg: "veg",
    is_featured: false,
    display_order: 9,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-10",
    name: "Kashmiri Mutton Rogan Josh",
    description: "Traditional slow-braised mutton stew cooked with aromatic Kashmiri spices, fennel seeds, and ratan jot.",
    price: 390,
    category: "Mains",
    stockQuantity: 20,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1545247181-516773ca838b?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1545247181-516773ca838b?w=600&auto=format&fit=crop&q=80",
    preparation_time: 25,
    veg_or_nonveg: "non-veg",
    is_featured: true,
    display_order: 10,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-11",
    name: "Garlic Butter Naan",
    description: "Fluffy artisan clay-oven bread topped with roasted minced garlic, fresh cilantro, and creamy butter glaze.",
    price: 65,
    category: "Breads",
    stockQuantity: 80,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80",
    preparation_time: 8,
    veg_or_nonveg: "veg",
    is_featured: false,
    display_order: 11,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-12",
    name: "Cheese Chilli Stuffed Kulcha",
    description: "Crispy tandoori leavened flatbread stuffed with spiced melted cheddar, mozzarella, and green chilies.",
    price: 95,
    category: "Breads",
    stockQuantity: 50,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&auto=format&fit=crop&q=80",
    preparation_time: 10,
    veg_or_nonveg: "veg",
    is_featured: false,
    display_order: 12,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-13",
    name: "Schezwan Chicken Fried Rice",
    description: "Wok-fried long-grain rice tossed with diced chicken, egg, scallions, and signature spicy Schezwan chili paste.",
    price: 250,
    category: "Fried Rice",
    stockQuantity: 30,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&auto=format&fit=crop&q=80",
    preparation_time: 15,
    veg_or_nonveg: "non-veg",
    is_featured: false,
    display_order: 13,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-14",
    name: "Wok Tossed Hakka Noodles",
    description: "Classic stir-fried noodles tossed on high flame with crisp cabbage, julienned carrots, bell peppers, and garlic.",
    price: 200,
    category: "Noodles",
    stockQuantity: 40,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&auto=format&fit=crop&q=80",
    preparation_time: 12,
    veg_or_nonveg: "veg",
    is_featured: false,
    display_order: 14,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-15",
    name: "Gulab Jamun with Kesar Rabdi",
    description: "Pair of warm khoya dumplings dunked in cardamom sugar syrup, paired with chilled saffron-infused rabdi.",
    price: 130,
    category: "Desserts",
    stockQuantity: 40,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1589119908995-c6837fa14d48?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1589119908995-c6837fa14d48?w=600&auto=format&fit=crop&q=80",
    preparation_time: 5,
    veg_or_nonveg: "veg",
    is_featured: true,
    display_order: 15,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-16",
    name: "Sizzling Brownie & Gelato",
    description: "Warm fudgy walnut brownie served on a smoking sizzler platter with vanilla ice cream and hot chocolate drizzle.",
    price: 170,
    category: "Desserts",
    stockQuantity: 35,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80",
    preparation_time: 8,
    veg_or_nonveg: "veg",
    is_featured: true,
    display_order: 16,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-17",
    name: "Royal Mango Lassi",
    description: "Thick creamy churned organic yogurt blended with sweet Ratnagiri Alphonso mango pulp and sliced pistachios.",
    price: 110,
    category: "Beverages",
    stockQuantity: 60,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=600&auto=format&fit=crop&q=80",
    preparation_time: 5,
    veg_or_nonveg: "veg",
    is_featured: false,
    display_order: 17,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "dish-18",
    name: "Fresh Lime Mint Soda",
    description: "Crisp sparkling soda with freshly muddled garden mint leaves, fresh lime extract, rock salt, and sugar.",
    price: 70,
    category: "Beverages",
    stockQuantity: 80,
    isAvailable: true,
    is_available: true,
    imageUrl: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80",
    preparation_time: 5,
    veg_or_nonveg: "veg",
    is_featured: false,
    display_order: 18,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

export const INITIAL_TABLES_SEED: DbRestaurantTable[] = Array.from({ length: 20 }, (_, i) => {
  const num = i + 1;
  let area = "Main Hall";
  let capacity = 4;
  if (num <= 4) {
    area = num % 2 === 0 ? "Window Booth" : "Main Hall";
    capacity = num === 1 ? 2 : 4;
  } else if (num <= 8) {
    area = num <= 6 ? "Garden Patio" : "Family Lounge";
    capacity = num <= 6 ? 6 : 8;
  } else if (num <= 12) {
    area = num <= 10 ? "Executive Terrace" : "Open Terrace";
    capacity = 4;
  } else if (num <= 16) {
    area = "Fine Dining Suite";
    capacity = num === 13 ? 2 : (num === 15 ? 6 : 4);
  } else {
    area = num <= 18 ? "VIP Cabin" : (num === 19 ? "Presidential Suite" : "Banquet Table");
    capacity = num <= 18 ? 8 : (num === 19 ? 10 : 12);
  }

  return {
    id: `table-${num}`,
    table_number: num.toString(),
    capacity,
    area,
    status: "AVAILABLE",
    created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
    updated_at: new Date().toISOString()
  };
});

// Primary Database Storage
let dbMenuItems: DbMenuItem[] = [...INITIAL_MENU_SEED];
let dbTables: DbRestaurantTable[] = [...INITIAL_TABLES_SEED];
let dbOrders: DbOrder[] = [];
let dbOrderItems: DbOrderItem[] = [];
let dbOrderStatusHistory: DbOrderStatusHistory[] = [];
let dbTableBookings: DbTableBooking[] = [];
let dbSettlements: Record<string, DbSettlementRecord> = {};
let dbShiftDrawers: any[] = [];

export interface RestaurantSettings {
  prepaid_only: boolean;
  restaurant_name: string;
  gst_rate: number;
}

let dbSettings: RestaurantSettings = {
  prepaid_only: false,
  restaurant_name: "Gourmet Kitchen POS",
  gst_rate: 5
};

// ============================================================================
// PERSISTENT DATABASE ENGINE (LOCAL DISK STORAGE IN ./data/pos_database.json)
// ============================================================================
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "pos_database.json");

export interface DatabaseSchema {
  menu_items: DbMenuItem[];
  tables: DbRestaurantTable[];
  orders: DbOrder[];
  order_items: DbOrderItem[];
  order_status_history: DbOrderStatusHistory[];
  table_bookings: DbTableBooking[];
  settlements: Record<string, DbSettlementRecord>;
  shift_drawers: any[];
  next_order_seq: number;
  settings?: RestaurantSettings;
  last_updated: string;
}

export function loadDatabaseFromDisk(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      if (raw && raw.trim()) {
        const data: DatabaseSchema = JSON.parse(raw);
        if (Array.isArray(data.menu_items) && data.menu_items.length > 0) {
          dbMenuItems = data.menu_items;
        }
        if (Array.isArray(data.tables) && data.tables.length > 0) {
          dbTables = data.tables;
        }
        if (Array.isArray(data.orders)) {
          const seen = new Set<string>();
          dbOrders = data.orders.filter(o => {
            const key = o.id || o.order_number;
            if (!key || seen.has(key)) return false;
            seen.add(key);
            if (o.order_number) seen.add(o.order_number);
            return true;
          });
        }
        if (Array.isArray(data.order_items)) {
          dbOrderItems = data.order_items;
        }
        if (Array.isArray(data.order_status_history)) {
          dbOrderStatusHistory = data.order_status_history;
        }
        if (Array.isArray(data.table_bookings)) {
          dbTableBookings = data.table_bookings;
        }
        if (data.settlements && typeof data.settlements === "object") {
          dbSettlements = data.settlements;
        }
        if (Array.isArray(data.shift_drawers)) {
          dbShiftDrawers = data.shift_drawers;
        }
        if (typeof data.next_order_seq === "number" && data.next_order_seq >= 1024) {
          nextOrderSeq = data.next_order_seq;
        }
        if (data.settings && typeof data.settings === "object") {
          dbSettings = {
            ...dbSettings,
            ...data.settings
          };
        }
        console.log(`[Database Engine] Persistent database loaded from ${DB_FILE}: ${dbMenuItems.length} dishes, ${dbOrders.length} orders, prepaid_only=${dbSettings.prepaid_only}`);
        return true;
      }
    }
  } catch (err) {
    console.error("[Database Engine] Error loading database from disk:", err);
  }
  return false;
}

let saveTimeout: NodeJS.Timeout | null = null;

export function saveDatabaseToDisk(immediate = false): void {
  const doSave = () => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const data: DatabaseSchema = {
        menu_items: dbMenuItems,
        tables: dbTables,
        orders: dbOrders,
        order_items: dbOrderItems,
        order_status_history: dbOrderStatusHistory,
        table_bookings: dbTableBookings,
        settlements: dbSettlements,
        shift_drawers: dbShiftDrawers,
        next_order_seq: nextOrderSeq,
        settings: dbSettings,
        last_updated: new Date().toISOString()
      };
      const tmpFile = `${DB_FILE}.tmp.${Date.now()}`;
      fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      console.error("[Database Engine] Error saving database to disk:", err);
    }
  };

  if (immediate) {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = null;
    doSave();
  } else {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(doSave, 300);
  }
}

// Initialize database on boot
const isDbLoaded = loadDatabaseFromDisk();
if (!isDbLoaded) {
  saveDatabaseToDisk(true);
}

// Helper: Consolidate identical items by name and unit price on an order
function consolidateOrderItemsList(items: any[]): any[] {
  if (!items || !Array.isArray(items) || items.length === 0) return [];
  const map = new Map<string, any>();
  for (const it of items) {
    const p = Number(it.price !== undefined ? it.price : (it.unit_price !== undefined ? it.unit_price : 0));
    const key = `${(it.name || it.item_name || "").trim().toLowerCase()}_${p}`;
    const existing = map.get(key);
    if (existing) {
      const mergedQty = (Number(existing.qty || existing.quantity) || 1) + (Number(it.qty || it.quantity) || 1);
      map.set(key, {
        ...existing,
        qty: mergedQty,
        quantity: mergedQty,
        subtotal: p * mergedQty,
        round: Math.max(Number(existing.round) || 1, Number(it.round) || 1),
        ordered_at: it.ordered_at || existing.ordered_at
      });
    } else {
      map.set(key, {
        ...it,
        qty: Number(it.qty || it.quantity) || 1,
        quantity: Number(it.quantity || it.qty) || 1,
        price: p,
        subtotal: p * (Number(it.qty || it.quantity) || 1)
      });
    }
  }
  return Array.from(map.values());
}

// Helper: Seed sample completed historical orders
function seedSampleHistoricalOrders() {
  // Empty seed - no sample orders created
}

// ============================================================================
// 1. MENU APIS (/api/menu)
// ============================================================================

// GET /api/menu (Supports category, search, availableOnly, role)
app.get(["/api/menu", "/api/items"], (req, res) => {
  try {
    const { category, search, availableOnly, role } = req.query;
    let result = [...dbMenuItems];

    // Filter by availableOnly if requested
    if (availableOnly === "true") {
      result = result.filter(item => item.isAvailable === true || item.is_available === true);
    }

    if (category && category !== "All") {
      result = result.filter(
        item => item.category.toLowerCase().trim() === (category as string).toLowerCase().trim()
      );
    }

    if (search) {
      const q = (search as string).toLowerCase().trim();
      result = result.filter(
        item => item.name.toLowerCase().includes(q) || 
                item.description.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q)
      );
    }

    // Sort by display_order or name
    result.sort((a, b) => (a.display_order || 99) - (b.display_order || 99));

    // Return standard response structure with array compatibility
    res.json({
      success: true,
      data: result,
      count: result.length
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || "Failed to fetch menu items" });
  }
});

// GET /api/menu/:id
app.get(["/api/menu/:id", "/api/items/:id"], (req, res) => {
  const item = dbMenuItems.find(i => i.id === req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, error: "Menu item not found" });
  }
  res.json({ success: true, data: item, item });
});

// POST /api/menu: Add new menu item with strict validation
app.post(["/api/menu", "/api/items"], (req, res) => {
  try {
    const { 
      name, 
      price, 
      category, 
      description, 
      stockQuantity, 
      imageUrl, 
      image, 
      isAvailable, 
      is_available,
      preparation_time,
      preparationTime,
      veg_or_nonveg,
      vegOrNonVeg,
      is_featured,
      isFeatured,
      display_order,
      displayOrder,
      id
    } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, error: "Item name is required and cannot be empty." });
    }

    if (price === undefined || price === null || isNaN(parseFloat(price)) || parseFloat(price) < 0) {
      return res.status(400).json({ success: false, error: "A valid positive price is required." });
    }

    if (!category || typeof category !== "string" || !category.trim()) {
      return res.status(400).json({ success: false, error: "Item category is required." });
    }

    const parsedPrice = parseFloat(price);
    const parsedStock = stockQuantity !== undefined ? parseInt(stockQuantity, 10) : 30;
    const parsedPrepTime = preparation_time || preparationTime ? parseInt(preparation_time || preparationTime, 10) : 15;
    const itemAvailable = isAvailable !== undefined ? Boolean(isAvailable) : (is_available !== undefined ? Boolean(is_available) : true);
    const finalImage = (imageUrl || image || "").trim() || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80";
    const now = new Date().toISOString();

    const newItem: DbMenuItem = {
      id: id || `dish-${Date.now()}`,
      name: name.trim(),
      description: (description || "").trim(),
      price: parsedPrice,
      category: category.trim(),
      stockQuantity: isNaN(parsedStock) ? 30 : Math.max(0, parsedStock),
      isAvailable: itemAvailable,
      is_available: itemAvailable,
      imageUrl: finalImage,
      image: finalImage,
      preparation_time: isNaN(parsedPrepTime) ? 15 : Math.max(1, parsedPrepTime),
      veg_or_nonveg: (veg_or_nonveg || vegOrNonVeg || "veg") as "veg" | "non-veg" | "egg",
      is_featured: Boolean(is_featured || isFeatured),
      display_order: display_order || displayOrder || (dbMenuItems.length + 1),
      created_at: now,
      updated_at: now
    };

    const existingIdx = dbMenuItems.findIndex(i => i.id === newItem.id);
    if (existingIdx >= 0) {
      dbMenuItems[existingIdx] = newItem;
    } else {
      dbMenuItems.push(newItem);
    }
    saveDatabaseToDisk(true);

    res.status(201).json({
      success: true,
      message: `"${newItem.name}" added to menu successfully`,
      data: newItem,
      item: newItem
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || "Failed to create menu item" });
  }
});

// PUT /api/menu/:id: Edit existing menu item
app.put(["/api/menu/:id", "/api/items/:id"], (req, res) => {
  const { id } = req.params;
  const idx = dbMenuItems.findIndex(i => i.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: "Menu item not found." });
  }

  const updates = req.body;
  if (updates.name !== undefined && (!updates.name || !updates.name.trim())) {
    return res.status(400).json({ success: false, error: "Menu item name cannot be empty." });
  }

  if (updates.price !== undefined) {
    const parsedPrice = parseFloat(updates.price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({ success: false, error: "Price must be a valid non-negative number." });
    }
    updates.price = parsedPrice;
  }

  const current = dbMenuItems[idx];
  const isAvail = updates.isAvailable !== undefined ? Boolean(updates.isAvailable) : 
                 (updates.is_available !== undefined ? Boolean(updates.is_available) : current.isAvailable);
  const finalImg = (updates.imageUrl || updates.image || current.imageUrl).trim();

  dbMenuItems[idx] = {
    ...current,
    ...updates,
    isAvailable: isAvail,
    is_available: isAvail,
    imageUrl: finalImg,
    image: finalImg,
    updated_at: new Date().toISOString()
  };
  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: `"${dbMenuItems[idx].name}" updated successfully`,
    data: dbMenuItems[idx],
    item: dbMenuItems[idx]
  });
});

// PATCH /api/menu/:id/availability: Quick toggle availability
app.patch("/api/menu/:id/availability", (req, res) => {
  const { id } = req.params;
  const idx = dbMenuItems.findIndex(i => i.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: "Menu item not found" });
  }

  const isAvail = req.body.is_available !== undefined ? Boolean(req.body.is_available) :
                  (req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : !dbMenuItems[idx].isAvailable);

  dbMenuItems[idx].isAvailable = isAvail;
  dbMenuItems[idx].is_available = isAvail;
  dbMenuItems[idx].updated_at = new Date().toISOString();
  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: `"${dbMenuItems[idx].name}" is now marked as ${isAvail ? "Available" : "Sold Out"}`,
    data: dbMenuItems[idx],
    item: dbMenuItems[idx]
  });
});

// DELETE /api/menu/:id: Delete menu item
app.delete(["/api/menu/:id", "/api/items/:id"], (req, res) => {
  const { id } = req.params;
  const itemToDelete = dbMenuItems.find(i => i.id === id);
  if (!itemToDelete) {
    return res.status(404).json({ success: false, error: "Menu item not found" });
  }

  dbMenuItems = dbMenuItems.filter(i => i.id !== id);
  saveDatabaseToDisk(true);
  res.json({
    success: true,
    message: `"${itemToDelete.name}" removed from database`,
    id
  });
});

// ============================================================================
// 2. ORDER APIS & ORDER VALIDATION (RULE 22 & TRANSACTION SIMULATION)
// ============================================================================

// POST /api/orders: Create order with backend verification of menu items and prices
app.post("/api/orders", (req, res) => {
  try {
    const { 
      id: incomingId,
      items: incomingItems, 
      serviceType, 
      order_type, 
      details, 
      customer_id, 
      customerName, 
      contactNumber, 
      tableNumber, 
      table_id,
      paymentMethod,
      payment_method,
      specialNotes,
      special_notes,
      discountAmount,
      isGstEnabled,
      gstRatePercent
    } = req.body;

    // Idempotent sync check: If an order with this ID already exists, update fields and return
    if (incomingId) {
      const existingSameId = dbOrders.find(o => o.id === incomingId || o.order_number === incomingId);
      if (existingSameId) {
        if (req.body.status) existingSameId.status = req.body.status;
        if (req.body.payment_status) existingSameId.payment_status = req.body.payment_status;
        if (req.body.paymentMethod) (existingSameId as any).paymentMethod = req.body.paymentMethod;
        if (req.body.payment_method) (existingSameId as any).payment_method = req.body.payment_method;
        if (req.body.details) existingSameId.details = { ...existingSameId.details, ...req.body.details };
        if (req.body.items && Array.isArray(req.body.items)) {
          existingSameId.items = consolidateOrderItemsList(req.body.items);
        }
        saveDatabaseToDisk(true);
        return res.json({
          success: true,
          message: "Order updated successfully",
          order: existingSameId,
          data: existingSameId
        });
      }
    }

    if (!incomingItems || !Array.isArray(incomingItems) || incomingItems.length === 0) {
      return res.status(400).json({ success: false, error: "Order must contain at least one item." });
    }

    const orderType = (order_type || (serviceType === "take-away" ? "TAKEAWAY" : "DINE_IN")) as "DINE_IN" | "TAKEAWAY" | "DELIVERY";
    const assignedTable = tableNumber || details?.tableNumber;

    if (orderType === "DINE_IN" && !assignedTable) {
      return res.status(400).json({ success: false, error: "Table number is required for Dine-In orders." });
    }

    // Short-window deduplication guard: if an identical order was received within the last 5 seconds, return it
    const fiveSecondsAgo = Date.now() - 5000;
    const recentDuplicate = dbOrders.find(ord => {
      const ordTime = new Date(ord.created_at || ord.timestamp).getTime();
      if (ordTime < fiveSecondsAgo) return false;
      
      const sameTable = assignedTable && (ord.tableNumber === assignedTable || ord.details?.tableNumber === assignedTable);
      const samePhone = contactNumber && contactNumber.length >= 7 && (ord.contactNumber === contactNumber || ord.details?.contactNumber === contactNumber);
      if (!sameTable && !samePhone) return false;

      // Check if items match
      if (ord.items && incomingItems && ord.items.length === incomingItems.length) {
        const ordItemNames = ord.items.map(i => (i.name || (i as any).item_name || "").toLowerCase()).sort().join(",");
        const incomingItemNames = incomingItems.map((i: any) => (i.name || "").toLowerCase()).sort().join(",");
        if (ordItemNames === incomingItemNames) {
          return true;
        }
      }
      return false;
    });

    if (recentDuplicate) {
      return res.status(200).json({
        success: true,
        message: `Order #${recentDuplicate.order_number || recentDuplicate.id} already received!`,
        data: recentDuplicate,
        order: recentDuplicate
      });
    }

    // Backend verification of each item in the database
    let computedSubtotal = 0;
    const validatedOrderItems: DbOrder["items"] = [];
    const createdDbOrderItems: DbOrderItem[] = [];
    const orderId = incomingId || `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();

    for (const reqItem of incomingItems) {
      const dishName = (reqItem.name || "").trim();
      const dishId = reqItem.menu_item_id || reqItem.id;
      const qty = parseInt(reqItem.qty || reqItem.quantity, 10);

      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({ success: false, error: `Invalid quantity for item "${dishName || dishId}".` });
      }

      // Find in dbMenuItems by id or name
      const dbItem = dbMenuItems.find(i => i.id === dishId || (dishName && i.name.toLowerCase() === dishName.toLowerCase()));
      
      const itemName = dbItem ? dbItem.name : (dishName || "Food Item");
      const unitPrice = dbItem ? dbItem.price : (Number(reqItem.price) || Number(reqItem.unit_price) || 120);
      const itemSubtotal = unitPrice * qty;
      computedSubtotal += itemSubtotal;

      const orderItemId = crypto.randomUUID();
      const validatedItem = {
        id: orderItemId,
        menu_item_id: dbItem?.id || dishId || orderItemId,
        name: itemName,
        qty,
        price: unitPrice,
        originalPrice: unitPrice,
        unit_price: unitPrice,
        subtotal: itemSubtotal,
        special_instruction: reqItem.special_instruction || reqItem.specialInstruction || ""
      };

      validatedOrderItems.push(validatedItem);

      createdDbOrderItems.push({
        id: orderItemId,
        order_id: orderId,
        menu_item_id: dbItem?.id || dishId || orderItemId,
        item_name: itemName,
        quantity: qty,
        unit_price: unitPrice,
        subtotal: itemSubtotal,
        special_instruction: reqItem.special_instruction || reqItem.specialInstruction || "",
        created_at: now
      });
    }

    // Calculate tax & final total securely on backend
    const gstRate = isGstEnabled !== false ? (gstRatePercent !== undefined ? Number(gstRatePercent) : 5) : 0;
    const discount = discountAmount ? Number(discountAmount) : 0;
    const taxableAmount = Math.max(0, computedSubtotal - discount);
    const calculatedTax = Number((taxableAmount * (gstRate / 100)).toFixed(2));
    const finalTotal = Number((taxableAmount + calculatedTax).toFixed(2));

    const custName = (customerName || details?.customerName || "Guest").trim();
    const custPhone = (contactNumber || details?.contactNumber || "").trim();
    const custId = customer_id || details?.customer_id || custPhone || "guest";
    const payMethod = payment_method || (paymentMethod === "scanner" ? "UPI" : "COUNTER");

    // =========================================================================
    // SAME PERSON / SAME TABLE BILL CONSOLIDATION:
    // If an active unsettled order already exists for this person or table,
    // append these newly ordered items as a new round into the SAME bill!
    // =========================================================================
    const activeExistingOrder = req.body.force_new_bill ? null : dbOrders.find(ord => {
      // Never merge an order into itself
      if (incomingId && (ord.id === incomingId || ord.order_number === incomingId)) return false;

      const isSettled = ord.payment_status === "PAID" || (ord.status as string) === "Delivered" || (ord.status as string) === "COMPLETED" || (ord.status as string) === "Cancelled" || ord.status === "CANCELLED";
      if (isSettled) return false;

      // 1. Explicit active_bill_id requested from client
      if (req.body.active_bill_id && (ord.id === req.body.active_bill_id || ord.order_number === req.body.active_bill_id)) {
        return true;
      }

      // 2. Dine-in matching by table number
      if (orderType === "DINE_IN" && assignedTable && 
          (ord.tableNumber === assignedTable || ord.details?.tableNumber === assignedTable)) {
        return true;
      }

      // 3. Match customer phone if provided
      if (custPhone && custPhone.length >= 7 && 
          (ord.contactNumber === custPhone || ord.details?.contactNumber === custPhone)) {
        return true;
      }

      // 4. Match registered customer id
      if (custId && custId !== "guest" && (ord.customer_id === custId || ord.details?.customer_id === custId)) {
        return true;
      }

      // 5. Match customer name if non-generic
      if (custName && custName.toLowerCase() !== "guest" && custName.toLowerCase() !== "walk-in guest" &&
          (ord.customerName?.toLowerCase() === custName.toLowerCase() || ord.details?.customerName?.toLowerCase() === custName.toLowerCase())) {
        return true;
      }

      return false;
    });

    if (activeExistingOrder) {
      const existingRounds = (activeExistingOrder as any).rounds || [
        {
          round: 1,
          timestamp: activeExistingOrder.timestamp || activeExistingOrder.created_at || now,
          items: (activeExistingOrder.items || []).map((it: any) => ({ ...it, round: it.round || 1 }))
        }
      ];
      const newRoundNumber = existingRounds.length + 1;

      const newItemsWithRound = validatedOrderItems.map(it => ({
        ...it,
        round: newRoundNumber,
        ordered_at: now
      }));

      // Store new order items linked to the existing order ID
      createdDbOrderItems.forEach(oi => {
        oi.order_id = activeExistingOrder.id;
        dbOrderItems.push(oi);
      });

      // Update rounds list & items on the existing bill
      (activeExistingOrder as any).rounds = [
        ...existingRounds,
        {
          round: newRoundNumber,
          timestamp: now,
          items: newItemsWithRound
        }
      ];

      // Consolidate bill items: If the same item was ordered again, merge into a single line with summed qty
      activeExistingOrder.items = consolidateOrderItemsList([...(activeExistingOrder.items || []), ...newItemsWithRound]);

      // Recalculate combined subtotal, tax, and total
      const combinedSubtotal = activeExistingOrder.items.reduce((sum: number, it: any) => {
        const p = Number(it.price !== undefined ? it.price : (it.unit_price !== undefined ? it.unit_price : 0));
        const q = Number(it.qty || it.quantity || 1);
        return sum + (p * q);
      }, 0);

      const activeGstRate = activeExistingOrder.isGstEnabled !== false ? 
        (activeExistingOrder.gstRatePercent !== undefined ? Number(activeExistingOrder.gstRatePercent) : gstRate) : 0;
      const activeDiscount = Number(activeExistingOrder.discount || 0);
      const taxable = Math.max(0, combinedSubtotal - activeDiscount);
      const calculatedCombinedTax = Number((taxable * (activeGstRate / 100)).toFixed(2));
      const combinedTotal = Number((taxable + calculatedCombinedTax).toFixed(2));

      activeExistingOrder.subtotal = combinedSubtotal;
      activeExistingOrder.tax = calculatedCombinedTax;
      activeExistingOrder.cgst = calculatedCombinedTax / 2;
      activeExistingOrder.sgst = calculatedCombinedTax / 2;
      activeExistingOrder.total = combinedTotal;
      activeExistingOrder.updated_at = now;
      if (activeExistingOrder.status === "Delivered" || activeExistingOrder.status === "Order Ready") {
        activeExistingOrder.status = "Being Prepared";
      }

      // Audit trail log
      dbOrderStatusHistory.push({
        id: crypto.randomUUID(),
        order_id: activeExistingOrder.id,
        status: "PLACED",
        changed_by: custName ? `Customer (${custName})` : "Customer",
        changed_at: now,
        notes: `Round #${newRoundNumber} added to Bill #${activeExistingOrder.order_number || activeExistingOrder.id} (${newItemsWithRound.length} items)`
      });

      saveDatabaseToDisk(true);

      return res.status(200).json({
        success: true,
        message: `Added items to existing bill #${activeExistingOrder.order_number || activeExistingOrder.id} (Round ${newRoundNumber})`,
        data: activeExistingOrder,
        order: activeExistingOrder,
        isMerged: true,
        round: newRoundNumber
      });
    }

    nextOrderSeq += 1;
    const orderNumber = `ORD-${nextOrderSeq}`;

    const isPrepaid = dbSettings.prepaid_only || Boolean(req.body.is_prepaid) || payMethod === "UPI" || paymentMethod === "scanner" || orderType === "TAKEAWAY";
    const initialPaymentStatus = req.body.payment_status || (payMethod === "UPI" || paymentMethod === "scanner" ? "PAID" : (isPrepaid ? "PAID" : "PENDING"));

    const newOrder: DbOrder = {
      id: orderId,
      order_number: orderNumber,
      customer_id: custId,
      customerName: custName,
      contactNumber: custPhone,
      table_id: assignedTable ? `table-${assignedTable}` : undefined,
      tableNumber: assignedTable,
      order_type: orderType,
      serviceType: orderType === "DINE_IN" ? "dine-in" : "take-away",
      status: "PLACED",
      subtotal: computedSubtotal,
      tax: calculatedTax,
      discount,
      total: finalTotal,
      payment_status: initialPaymentStatus,
      payment_method: payMethod,
      paymentMethod: paymentMethod || (payMethod === "UPI" ? "scanner" : "counter"),
      special_notes: specialNotes || special_notes || details?.specialNotes,
      specialNotes: specialNotes || special_notes || details?.specialNotes,
      items: validatedOrderItems,
      details: {
        serviceType: orderType === "DINE_IN" ? "dine-in" : "take-away",
        paymentMethod: paymentMethod || (payMethod === "UPI" ? "scanner" : "counter"),
        tableNumber: assignedTable,
        table_id: assignedTable ? `table-${assignedTable}` : undefined,
        customerName: custName,
        customer_id: custId,
        contactNumber: custPhone,
        specialNotes: specialNotes || special_notes || details?.specialNotes,
        pickupTime: details?.pickupTime
      },
      isGstEnabled: isGstEnabled !== false,
      gstRatePercent: gstRate,
      cgst: calculatedTax / 2,
      sgst: calculatedTax / 2,
      timestamp: now,
      created_at: now,
      updated_at: now
    };
    (newOrder as any).is_prepaid = isPrepaid;

    // Store in DB tables
    dbOrders.unshift(newOrder);
    createdDbOrderItems.forEach(oi => dbOrderItems.push(oi));

    // Audit trail log
    dbOrderStatusHistory.push({
      id: crypto.randomUUID(),
      order_id: orderId,
      status: "PLACED",
      changed_by: custName ? `Customer (${custName})` : "Customer",
      changed_at: now,
      notes: `Order created for ${orderType === "DINE_IN" ? `Table #${assignedTable}` : "Takeaway"}`
    });

    // Update table occupancy if dine-in
    if (orderType === "DINE_IN" && assignedTable) {
      const tableMatch = dbTables.find(t => t.table_number === assignedTable || t.id === `table-${assignedTable}`);
      if (tableMatch) {
        tableMatch.status = "OCCUPIED";
        tableMatch.current_order_id = orderId;
        tableMatch.updated_at = now;
      }
    }

    saveDatabaseToDisk(true);

    res.status(201).json({
      success: true,
      message: `Order #${orderNumber} created successfully!`,
      data: newOrder,
      order: newOrder
    });
  } catch (err: any) {
    console.error("Order creation error:", err);
    res.status(500).json({ success: false, error: err.message || "Failed to place order" });
  }
});

// POST /api/orders/reset: Complete Reset of All Orders, Items, Settlements, and Tables
app.post(["/api/orders/reset", "/api/database/reset-orders"], (req, res) => {
  try {
    dbOrders = [];
    dbOrderItems = [];
    dbOrderStatusHistory = [];
    dbSettlements = {};
    nextOrderSeq = 1001;

    dbTables.forEach(t => {
      t.status = "AVAILABLE";
      t.current_order_id = undefined;
      t.current_order_number = undefined;
      t.updated_at = new Date().toISOString();
    });

    saveDatabaseToDisk(true);

    res.json({
      success: true,
      message: "All orders, items, histories, and settlements have been completely cleared. Tables reset to AVAILABLE.",
      ordersCount: 0
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || "Failed to reset orders" });
  }
});

// GET /api/orders: Get active orders with strict role-based access control
// - Kitchen, Cashier, Manager: Can view ALL orders
// - Customer: Can ONLY view their own orders
app.get("/api/orders", (req, res) => {
  const staffRole = (req.headers["x-staff-role"] as string || req.query.role as string || "").toLowerCase();
  const isStaff = ["kitchen", "kithen", "cashier", "casier", "manager", "admin"].includes(staffRole);

  const { status, serviceType, search } = req.query;
  let result = [...dbOrders];

  if (!isStaff) {
    // STRICT CUSTOMER ACCESS CONTROL:
    // Only return orders placed by this specific customer
    const customerId = (req.headers["x-customer-id"] as string || req.query.customerId as string || req.query.customer_id as string || "").trim();
    const phone = (req.headers["x-customer-phone"] as string || req.query.phone as string || req.query.contactNumber as string || "").trim();
    const orderIdsRaw = (req.headers["x-order-ids"] as string || req.query.orderIds as string || req.query.order_ids as string || "");
    const customerName = (req.headers["x-customer-name"] as string || req.query.name as string || req.query.customerName as string || "").trim();

    const customerOrderIds = orderIdsRaw
      ? orderIdsRaw.split(",").map(s => s.trim()).filter(Boolean)
      : [];

    const cleanPhone = phone.replace(/\D/g, "");

    // If a customer provides no identifying credentials, they have zero orders in their current session
    if (!customerId && !cleanPhone && customerOrderIds.length === 0 && (!customerName || customerName.toLowerCase() === "guest" || customerName.toLowerCase() === "walk-in guest")) {
      return res.json([]);
    }

    result = result.filter(o => {
      // 1. Explicit order ID or order number match
      if (customerOrderIds.length > 0) {
        if (customerOrderIds.includes(o.id) || (o.order_number && customerOrderIds.includes(o.order_number))) {
          return true;
        }
      }
      // 2. Customer ID match
      if (customerId && (o.customer_id === customerId || o.details?.customer_id === customerId)) {
        return true;
      }
      // 3. Contact phone match
      if (cleanPhone && cleanPhone.length >= 7) {
        const ordPhone = (o.contactNumber || o.details?.contactNumber || "").replace(/\D/g, "");
        if (ordPhone && (ordPhone === cleanPhone || ordPhone.endsWith(cleanPhone) || cleanPhone.endsWith(ordPhone))) {
          return true;
        }
      }
      // 4. Exact customer name match (if customer name is unique/provided)
      if (customerName && customerName.toLowerCase() !== "guest" && customerName.toLowerCase() !== "walk-in guest") {
        const ordName = (o.customerName || o.details?.customerName || "").trim().toLowerCase();
        if (ordName && ordName === customerName.toLowerCase()) {
          return true;
        }
      }
      return false;
    });
  }

  // Common filters: status, serviceType, search
  if (status) {
    result = result.filter(o => o.status.toLowerCase() === (status as string).toLowerCase());
  }
  if (serviceType) {
    result = result.filter(o => o.serviceType === serviceType || o.order_type?.toLowerCase() === (serviceType as string).toLowerCase());
  }
  if (search) {
    const q = (search as string).toLowerCase();
    result = result.filter(o => 
      o.id.toLowerCase().includes(q) || 
      (o.order_number && o.order_number.toLowerCase().includes(q)) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.tableNumber?.toLowerCase().includes(q)
    );
  }

  // Sort newest first & ensure all items are cleanly consolidated
  result.sort((a, b) => new Date(b.created_at || b.timestamp).getTime() - new Date(a.created_at || a.timestamp).getTime());
  const sanitizedResult = result.map(o => ({
    ...o,
    items: consolidateOrderItemsList(o.items)
  }));
  
  // Deduplicate before responding
  const seenIds = new Set<string>();
  const seenNumbers = new Set<string>();
  const deduplicated: typeof sanitizedResult = [];
  for (const o of sanitizedResult) {
    const id = o.id ? String(o.id).trim() : "";
    const num = o.order_number ? String(o.order_number).trim() : "";
    if (id && seenIds.has(id)) continue;
    if (num && seenNumbers.has(num)) continue;
    if (id) seenIds.add(id);
    if (num) seenNumbers.add(num);
    deduplicated.push(o);
  }
  res.json(deduplicated);
});

// GET /api/orders/history: Cashier & General Paginated Order History (RULE 6, 18, 19)
app.get(["/api/orders/history", "/api/cashier/orders/history"], (req, res) => {
  try {
    const staffRole = (req.headers["x-staff-role"] as string || req.query.role as string || "").toLowerCase();
    const isStaff = ["kitchen", "kithen", "cashier", "casier", "manager", "admin"].includes(staffRole);

    const { 
      page = 1, 
      limit = 20, 
      from, 
      to, 
      datePreset, 
      status, 
      paymentStatus, 
      table, 
      search 
    } = req.query;

    let filtered = [...dbOrders];

    // Customer access control on history
    if (!isStaff) {
      const customerId = (req.headers["x-customer-id"] as string || req.query.customerId as string || "").trim();
      const phone = (req.headers["x-customer-phone"] as string || req.query.phone as string || "").replace(/\D/g, "");
      const orderIdsRaw = (req.headers["x-order-ids"] as string || req.query.orderIds as string || "");
      const customerOrderIds = orderIdsRaw.split(",").map(s => s.trim()).filter(Boolean);

      if (!customerId && !phone && customerOrderIds.length === 0) {
        return res.json({
          success: true,
          data: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
        });
      }

      filtered = filtered.filter(o => {
        if (customerOrderIds.includes(o.id) || (o.order_number && customerOrderIds.includes(o.order_number))) return true;
        if (customerId && (o.customer_id === customerId || o.details?.customer_id === customerId)) return true;
        if (phone && phone.length >= 7 && (o.contactNumber?.replace(/\D/g, "").includes(phone) || o.details?.contactNumber?.replace(/\D/g, "").includes(phone))) return true;
        return false;
      });
    }

    // Status filter
    if (status && status !== "ALL") {
      filtered = filtered.filter(o => o.status.toUpperCase() === (status as string).toUpperCase());
    }

    // Payment status filter
    if (paymentStatus && paymentStatus !== "ALL") {
      filtered = filtered.filter(o => (o.payment_status || "PENDING").toUpperCase() === (paymentStatus as string).toUpperCase());
    }

    // Table filter
    if (table && table !== "ALL") {
      filtered = filtered.filter(o => o.tableNumber === table || o.details?.tableNumber === table);
    }

    // Search filter (Order No, Customer Name, Table No)
    if (search) {
      const q = (search as string).toLowerCase().trim();
      filtered = filtered.filter(o => 
        o.id.toLowerCase().includes(q) ||
        (o.order_number && o.order_number.toLowerCase().includes(q)) ||
        (o.customerName && o.customerName.toLowerCase().includes(q)) ||
        (o.tableNumber && o.tableNumber.toLowerCase().includes(q)) ||
        (o.contactNumber && o.contactNumber.includes(q))
      );
    }

    // Date range filtering
    const now = new Date();
    if (datePreset === "today") {
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      filtered = filtered.filter(o => new Date(o.created_at || o.timestamp).getTime() >= startOfToday);
    } else if (datePreset === "yesterday") {
      const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
      const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      filtered = filtered.filter(o => {
        const time = new Date(o.created_at || o.timestamp).getTime();
        return time >= startOfYesterday && time < endOfYesterday;
      });
    } else if (datePreset === "this_week") {
      const startOfWeek = new Date(now.getTime() - 7 * 86400000).getTime();
      filtered = filtered.filter(o => new Date(o.created_at || o.timestamp).getTime() >= startOfWeek);
    } else if (datePreset === "this_month") {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      filtered = filtered.filter(o => new Date(o.created_at || o.timestamp).getTime() >= startOfMonth);
    } else if (from || to) {
      if (from) {
        const fromTime = new Date(from as string).getTime();
        filtered = filtered.filter(o => new Date(o.created_at || o.timestamp).getTime() >= fromTime);
      }
      if (to) {
        const toTime = new Date(to as string).getTime() + 86400000; // include end date
        filtered = filtered.filter(o => new Date(o.created_at || o.timestamp).getTime() <= toTime);
      }
    }

    // Sort descending (newest first)
    filtered.sort((a, b) => new Date(b.created_at || b.timestamp).getTime() - new Date(a.created_at || a.timestamp).getTime());

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit as string, 10) || 20);
    const total = filtered.length;
    const totalPages = Math.ceil(total / limitNum) || 1;
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedItems = filtered.slice(startIndex, startIndex + limitNum);

    // Attach order items and status history to response items
    const enrichedItems = paginatedItems.map(o => ({
      ...o,
      order_items: dbOrderItems.filter(oi => oi.order_id === o.id),
      status_history: dbOrderStatusHistory.filter(sh => sh.order_id === o.id)
    }));

    res.json({
      success: true,
      data: enrichedItems,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || "Failed to retrieve order history" });
  }
});

// GET /api/orders/:id: Single order with complete items and status history & access control
app.get("/api/orders/:id", (req, res) => {
  const staffRole = (req.headers["x-staff-role"] as string || req.query.role as string || "").toLowerCase();
  const isStaff = ["kitchen", "kithen", "cashier", "casier", "manager", "admin"].includes(staffRole);

  const order = dbOrders.find(o => o.id === req.params.id || o.order_number === req.params.id);
  if (!order) {
    return res.status(404).json({ success: false, error: "Order not found" });
  }

  // Access Control: Customer can ONLY access their own order
  if (!isStaff) {
    const customerId = (req.headers["x-customer-id"] as string || req.query.customerId as string || "").trim();
    const phone = (req.headers["x-customer-phone"] as string || req.query.phone as string || "").replace(/\D/g, "");
    const orderIdsRaw = (req.headers["x-order-ids"] as string || req.query.orderIds as string || "");
    const customerOrderIds = orderIdsRaw.split(",").map(s => s.trim()).filter(Boolean);

    const isMatch = (customerOrderIds.length > 0 && (customerOrderIds.includes(order.id) || (order.order_number && customerOrderIds.includes(order.order_number)))) ||
                    (customerId && (order.customer_id === customerId || order.details?.customer_id === customerId)) ||
                    (phone && phone.length >= 7 && ((order.contactNumber || order.details?.contactNumber || "").replace(/\D/g, "").includes(phone) || phone.includes((order.contactNumber || order.details?.contactNumber || "").replace(/\D/g, ""))));

    if (!isMatch) {
      return res.status(403).json({ success: false, error: "Access Denied: You can only view your own orders." });
    }
  }

  const items = dbOrderItems.filter(oi => oi.order_id === order.id);
  const statusHistory = dbOrderStatusHistory.filter(sh => sh.order_id === order.id);

  const consolidatedOrderItems = consolidateOrderItemsList(order.items);
  const cleanOrder = {
    ...order,
    items: consolidatedOrderItems
  };

  res.json({
    success: true,
    data: {
      ...cleanOrder,
      order_items: items.length > 0 ? items : consolidatedOrderItems,
      status_history: statusHistory
    },
    order: {
      ...cleanOrder,
      order_items: items.length > 0 ? items : consolidatedOrderItems,
      status_history: statusHistory
    }
  });
});

// PATCH /api/orders/:id/status: Order Status Progression Workflow (RULE 9 & 10)
app.patch("/api/orders/:id/status", (req, res) => {
  const { id } = req.params;
  const { status, changed_by, notes } = req.body;

  const idx = dbOrders.findIndex(o => o.id === id || o.order_number === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: "Order not found" });
  }

  if (!status) {
    return res.status(400).json({ success: false, error: "New order status is required." });
  }

  const now = new Date().toISOString();
  dbOrders[idx].status = status;
  dbOrders[idx].updated_at = now;

  if (status === "COMPLETED" || status === "Delivered") {
    dbOrders[idx].completed_at = now;

    // Free the table if dine-in
    if (dbOrders[idx].tableNumber) {
      const tbl = dbTables.find(t => t.table_number === dbOrders[idx].tableNumber || t.id === `table-${dbOrders[idx].tableNumber}`);
      if (tbl && tbl.current_order_id === dbOrders[idx].id) {
        tbl.status = "AVAILABLE";
        tbl.current_order_id = undefined;
        tbl.updated_at = now;
      }
    }
  }

  // Audit history log
  dbOrderStatusHistory.push({
    id: crypto.randomUUID(),
    order_id: dbOrders[idx].id,
    status,
    changed_by: changed_by || "Staff",
    changed_at: now,
    notes: notes || `Status transitioned to ${status}`
  });

  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: `Order #${dbOrders[idx].order_number || dbOrders[idx].id} status updated to "${status}"`,
    data: dbOrders[idx],
    order: dbOrders[idx]
  });
});

// PUT /api/orders/:id: General order edit / update
app.put("/api/orders/:id", (req, res) => {
  const { id } = req.params;
  const idx = dbOrders.findIndex(o => o.id === id || o.order_number === id);

  if (idx === -1) {
    const newOrder: DbOrder = {
      ...req.body,
      id,
      timestamp: req.body.timestamp || new Date().toISOString(),
      created_at: req.body.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    dbOrders.unshift(newOrder);
    saveDatabaseToDisk(true);
    return res.json({ success: true, message: `Order #${id} registered`, data: newOrder, order: newOrder });
  }

  dbOrders[idx] = {
    ...dbOrders[idx],
    ...req.body,
    updated_at: new Date().toISOString()
  };
  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: `Order #${id} updated successfully`,
    data: dbOrders[idx],
    order: dbOrders[idx]
  });
});

// DELETE /api/orders/:id: Cancel / Remove order
app.delete("/api/orders/:id", (req, res) => {
  const { id } = req.params;
  const orderToDelete = dbOrders.find(o => o.id === id || o.order_number === id);
  if (!orderToDelete) {
    return res.status(404).json({ success: false, error: "Order not found" });
  }

  // Free table
  if (orderToDelete.tableNumber) {
    const tbl = dbTables.find(t => t.table_number === orderToDelete.tableNumber);
    if (tbl && tbl.current_order_id === orderToDelete.id) {
      tbl.status = "AVAILABLE";
      tbl.current_order_id = undefined;
    }
  }

  dbOrders = dbOrders.filter(o => o.id !== orderToDelete.id);
  saveDatabaseToDisk(true);
  res.json({ success: true, message: `Order #${orderToDelete.order_number || id} cancelled and removed`, id });
});

// ============================================================================
// 3. CUSTOMER APIS (/api/customer/orders) (RULE 7)
// ============================================================================

app.get("/api/customer/orders", (req, res) => {
  const { customerId, phone, name, orderIds } = req.query;
  let result: DbOrder[] = [];

  // Customer should only see their own orders, NEVER other customers' orders
  if (customerId || phone || name || orderIds) {
    const idsList = typeof orderIds === "string" 
      ? orderIds.split(",").map(s => s.trim().toLowerCase()).filter(Boolean) 
      : [];

    result = dbOrders.filter(o => {
      const matchId = customerId && (o.customer_id === customerId || o.details?.customer_id === customerId);
      const matchPhone = phone && (o.contactNumber === phone || o.details?.contactNumber === phone);
      const matchName = name && (
        o.customerName?.toLowerCase() === (name as string).toLowerCase() || 
        o.details?.customerName?.toLowerCase() === (name as string).toLowerCase()
      );
      const matchOrderId = idsList.length > 0 && (
        idsList.includes(o.id.toLowerCase()) || 
        (o.order_number && idsList.includes(String(o.order_number).toLowerCase()))
      );
      return Boolean(matchId || matchPhone || matchName || matchOrderId);
    });
  } else {
    // If no customer credentials or session order IDs provided, do not leak other customers' orders!
    result = [];
  }

  // Sort newest first
  result.sort((a, b) => new Date(b.created_at || b.timestamp).getTime() - new Date(a.created_at || a.timestamp).getTime());

  const enriched = result.map(o => ({
    ...o,
    order_items: dbOrderItems.filter(oi => oi.order_id === o.id),
    status_history: dbOrderStatusHistory.filter(sh => sh.order_id === o.id)
  }));

  res.json({
    success: true,
    data: enriched,
    count: enriched.length
  });
});

// ============================================================================
// RESTAURANT SETTINGS & POLICIES APIS (/api/settings)
// ============================================================================

app.get("/api/settings", (req, res) => {
  res.json({
    success: true,
    data: dbSettings
  });
});

app.post("/api/settings", (req, res) => {
  const { prepaid_only, restaurant_name, gst_rate } = req.body;
  if (typeof prepaid_only === "boolean") {
    dbSettings.prepaid_only = prepaid_only;
  }
  if (typeof restaurant_name === "string" && restaurant_name.trim()) {
    dbSettings.restaurant_name = restaurant_name.trim();
  }
  if (typeof gst_rate === "number") {
    dbSettings.gst_rate = gst_rate;
  }
  saveDatabaseToDisk(true);
  console.log(`[Settings] Updated restaurant settings: prepaid_only=${dbSettings.prepaid_only}`);
  res.json({
    success: true,
    message: `Restaurant settings updated successfully. Prepaid mode is now ${dbSettings.prepaid_only ? "ENABLED" : "DISABLED"}.`,
    data: dbSettings
  });
});

app.patch("/api/settings", (req, res) => {
  const { prepaid_only, restaurant_name, gst_rate } = req.body;
  if (typeof prepaid_only === "boolean") {
    dbSettings.prepaid_only = prepaid_only;
  }
  if (typeof restaurant_name === "string" && restaurant_name.trim()) {
    dbSettings.restaurant_name = restaurant_name.trim();
  }
  if (typeof gst_rate === "number") {
    dbSettings.gst_rate = gst_rate;
  }
  saveDatabaseToDisk(true);
  console.log(`[Settings] Updated restaurant settings (patch): prepaid_only=${dbSettings.prepaid_only}`);
  res.json({
    success: true,
    message: `Restaurant settings updated successfully. Prepaid mode is now ${dbSettings.prepaid_only ? "ENABLED" : "DISABLED"}.`,
    data: dbSettings
  });
});

// ============================================================================
// 4. KITCHEN APIS (/api/kitchen/orders) (RULE 8 & 9)
// ============================================================================

// GET /api/kitchen/orders: Active kitchen orders
app.get("/api/kitchen/orders", (req, res) => {
  const activeOrders = dbOrders.filter(o => 
    o.status !== "COMPLETED" && 
    o.status !== "Delivered" && 
    o.status !== "CANCELLED"
  );

  activeOrders.sort((a, b) => new Date(a.created_at || a.timestamp).getTime() - new Date(b.created_at || b.timestamp).getTime());

  res.json({
    success: true,
    data: activeOrders,
    count: activeOrders.length
  });
});

// PATCH /api/kitchen/orders/:id/status: Kitchen status change
app.patch("/api/kitchen/orders/:id/status", (req, res) => {
  const { id } = req.params;
  const { status, notes } = req.body;

  const idx = dbOrders.findIndex(o => o.id === id || o.order_number === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: "Kitchen order not found" });
  }

  const now = new Date().toISOString();
  dbOrders[idx].status = status;
  dbOrders[idx].updated_at = now;

  dbOrderStatusHistory.push({
    id: crypto.randomUUID(),
    order_id: dbOrders[idx].id,
    status,
    changed_by: "Kitchen Staff",
    changed_at: now,
    notes: notes || `Kitchen updated preparation stage to ${status}`
  });

  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: `Kitchen order status updated to ${status}`,
    data: dbOrders[idx]
  });
});

// GET /api/kitchen/orders/history: Completed kitchen orders with preparation duration
app.get("/api/kitchen/orders/history", (req, res) => {
  const history = dbOrders.filter(o => 
    o.status === "COMPLETED" || 
    o.status === "Delivered" || 
    o.status === "SERVED"
  );

  history.sort((a, b) => new Date(b.completed_at || b.updated_at).getTime() - new Date(a.completed_at || a.updated_at).getTime());

  const kitchenHistory = history.map(o => ({
    id: o.id,
    order_number: o.order_number || o.id,
    table_number: o.tableNumber || "Takeaway",
    service_type: o.serviceType,
    items: o.items.map(it => ({
      name: it.name,
      qty: it.qty,
      special_instruction: it.special_instruction
    })),
    special_notes: o.specialNotes || o.special_notes,
    ordered_at: o.created_at || o.timestamp,
    completed_at: o.completed_at || o.updated_at,
    status: o.status
  }));

  res.json({
    success: true,
    data: kitchenHistory,
    count: kitchenHistory.length
  });
});

// ============================================================================
// 5. CASHIER APIS & SETTLEMENTS (RULE 6, 16, 17)
// ============================================================================

// GET /api/cashier/orders: Active dining orders pending payment or in service
app.get("/api/cashier/orders", (req, res) => {
  const activeForCashier = dbOrders.filter(o => o.status !== "COMPLETED" && o.status !== "CANCELLED");
  res.json({
    success: true,
    data: activeForCashier,
    count: activeForCashier.length
  });
});

// PATCH /api/cashier/orders/:id/payment: Settle order payment
app.patch("/api/cashier/orders/:id/payment", (req, res) => {
  const { id } = req.params;
  const { payment_method, paymentMethod, settlement } = req.body;

  const idx = dbOrders.findIndex(o => o.id === id || o.order_number === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: "Order not found" });
  }

  const now = new Date().toISOString();
  dbOrders[idx].payment_status = "PAID";
  if (payment_method) dbOrders[idx].payment_method = payment_method;
  if (paymentMethod) dbOrders[idx].paymentMethod = paymentMethod;
  dbOrders[idx].updated_at = now;

  if (settlement) {
    dbSettlements[dbOrders[idx].id] = {
      ...settlement,
      orderId: dbOrders[idx].id,
      settledAt: now
    };
  }

  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: `Payment collected for Order #${dbOrders[idx].order_number || dbOrders[idx].id}`,
    data: dbOrders[idx]
  });
});

// GET /api/settlements: Shift settlement records
app.get("/api/settlements", (req, res) => {
  res.json(dbSettlements);
});

// POST /api/settlements: Save settlement
app.post("/api/settlements", (req, res) => {
  const record: DbSettlementRecord = req.body;
  if (!record || !record.orderId) {
    return res.status(400).json({ success: false, error: "Invalid settlement payload. Order ID is required." });
  }
  dbSettlements[record.orderId] = record;
  saveDatabaseToDisk(true);
  res.status(201).json({ success: true, message: "Settlement logged successfully", data: record });
});

// DELETE /api/settlements/:orderId: Delete settlement record
app.delete("/api/settlements/:orderId", (req, res) => {
  const { orderId } = req.params;
  if (dbSettlements[orderId]) {
    delete dbSettlements[orderId];
    saveDatabaseToDisk(true);
    return res.json({ success: true, message: `Settlement for order #${orderId} deleted` });
  }
  res.status(404).json({ success: false, error: "Settlement record not found" });
});

// ============================================================================
// 5B. MANAGER CASH FLOW, ANALYTICS & SHIFT DRAWER APIS
// ============================================================================

// GET /api/shift-drawers: List shift cash drawers
app.get("/api/shift-drawers", (req, res) => {
  res.json(dbShiftDrawers);
});

// POST /api/shift-drawers: Open new shift cash drawer
app.post("/api/shift-drawers", (req, res) => {
  const drawer = {
    id: req.body.id || `DRAWER-${Date.now().toString().slice(-6)}`,
    shiftDate: req.body.shiftDate || new Date().toISOString().split('T')[0],
    cashierName: req.body.cashierName || "Head Cashier",
    openedAt: req.body.openedAt || new Date().toISOString(),
    openingFloat: Number(req.body.openingFloat) || 0,
    cashSales: Number(req.body.cashSales) || 0,
    upiSales: Number(req.body.upiSales) || 0,
    cardSales: Number(req.body.cardSales) || 0,
    cashDrops: Number(req.body.cashDrops) || 0,
    expectedCashInDrawer: Number(req.body.expectedCashInDrawer) || (Number(req.body.openingFloat) || 0),
    actualCountedCash: req.body.actualCountedCash !== undefined ? Number(req.body.actualCountedCash) : undefined,
    cashDiscrepancy: req.body.cashDiscrepancy !== undefined ? Number(req.body.cashDiscrepancy) : undefined,
    notes: req.body.notes || "",
    status: req.body.status || "OPEN"
  };
  dbShiftDrawers.unshift(drawer);
  saveDatabaseToDisk(true);
  res.status(201).json({ success: true, message: "Shift cash drawer opened", data: drawer });
});

// PUT /api/shift-drawers/:id: Close or update shift cash drawer
app.put("/api/shift-drawers/:id", (req, res) => {
  const { id } = req.params;
  const idx = dbShiftDrawers.findIndex(d => d.id === id);
  if (idx === -1) {
    const newDrawer = { id, ...req.body };
    dbShiftDrawers.unshift(newDrawer);
    saveDatabaseToDisk(true);
    return res.json({ success: true, message: "Shift drawer saved", data: newDrawer });
  }
  dbShiftDrawers[idx] = {
    ...dbShiftDrawers[idx],
    ...req.body,
    updatedAt: new Date().toISOString()
  };
  saveDatabaseToDisk(true);
  res.json({ success: true, message: "Shift drawer reconciled & updated", data: dbShiftDrawers[idx] });
});

// DELETE /api/shift-drawers/:id: Delete shift drawer
app.delete("/api/shift-drawers/:id", (req, res) => {
  const { id } = req.params;
  dbShiftDrawers = dbShiftDrawers.filter(d => d.id !== id);
  saveDatabaseToDisk(true);
  res.json({ success: true, message: "Shift drawer removed", id });
});

// GET /api/analytics/overview: Consolidated Manager Analytics & Cash Flow data
app.get("/api/analytics/overview", (req, res) => {
  const { period = "all", startDate, endDate } = req.query;

  // Filter orders by date range if provided
  let filteredOrders = [...dbOrders];
  const now = new Date();
  
  if (period === "today") {
    const todayStr = now.toISOString().split('T')[0];
    filteredOrders = filteredOrders.filter(o => (o.created_at || o.timestamp || "").startsWith(todayStr));
  } else if (period === "week") {
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    filteredOrders = filteredOrders.filter(o => new Date(o.created_at || o.timestamp || "") >= weekAgo);
  } else if (period === "month") {
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    filteredOrders = filteredOrders.filter(o => new Date(o.created_at || o.timestamp || "") >= monthAgo);
  } else if (startDate && endDate) {
    const start = new Date(startDate as string);
    const end = new Date(endDate as string);
    end.setHours(23, 59, 59, 999);
    filteredOrders = filteredOrders.filter(o => {
      const d = new Date(o.created_at || o.timestamp || "");
      return d >= start && d <= end;
    });
  }

  // Calculate Revenue and Cash Flow
  let grossRevenue = 0;
  let totalDiscounts = 0;
  let netRevenue = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalTax = 0;
  let totalServiceCharges = 0;
  let totalPackagingCharges = 0;
  let cashCollected = 0;
  let upiCollected = 0;
  let cardCollected = 0;
  let settledOrdersCount = 0;
  let pendingOrdersCount = 0;

  filteredOrders.forEach(ord => {
    const settlement = dbSettlements[ord.id];
    if (settlement) {
      settledOrdersCount++;
      grossRevenue += settlement.subtotal || ord.subtotal || ord.total;
      totalDiscounts += settlement.discountAmount || 0;
      netRevenue += settlement.netPayable || ord.total;
      totalCgst += settlement.cgst || 0;
      totalSgst += settlement.sgst || 0;
      totalTax += (settlement.cgst || 0) + (settlement.sgst || 0);
      totalServiceCharges += settlement.serviceCharge || 0;
      totalPackagingCharges += settlement.packagingCharge || 0;

      if (settlement.paymentMethod === "cash") cashCollected += settlement.netPayable;
      else if (settlement.paymentMethod === "upi") upiCollected += settlement.netPayable;
      else if (settlement.paymentMethod === "card") cardCollected += settlement.netPayable;
    } else {
      pendingOrdersCount++;
      grossRevenue += ord.subtotal || ord.total;
      netRevenue += ord.total;
      totalTax += ord.tax || (ord.total * 0.05);

      if (ord.paymentMethod === "scanner" || ord.payment_method === "UPI") {
        upiCollected += ord.total;
      } else {
        cashCollected += ord.total;
      }
    }
  });

  // Calculate Sales Velocity & Inventory Valuation
  const itemVelocityMap: Record<string, { unitsSold: number; revenue: number; name: string }> = {};
  filteredOrders.forEach(ord => {
    (ord.items || []).forEach(it => {
      const key = it.name.toLowerCase().trim();
      if (!itemVelocityMap[key]) {
        itemVelocityMap[key] = { unitsSold: 0, revenue: 0, name: it.name };
      }
      itemVelocityMap[key].unitsSold += (it.qty || 1);
      itemVelocityMap[key].revenue += (it.price || 0) * (it.qty || 1);
    });
  });

  let totalInventoryRetailValue = 0;
  let totalInventoryCostValue = 0;
  let totalCurrentStockUnits = 0;
  let reorderAlertsCount = 0;

  const salesVelocity = dbMenuItems.map(dish => {
    const key = dish.name.toLowerCase().trim();
    const velocityData = itemVelocityMap[key] || { unitsSold: 0, revenue: 0 };
    const costPrice = (dish as any).costPrice || (dish as any).cost_price || Math.round(dish.price * 0.4);
    const sellingPrice = dish.price;
    const profitMargin = sellingPrice > 0 ? ((sellingPrice - costPrice) / sellingPrice) * 100 : 0;
    const grossProfit = velocityData.unitsSold * (sellingPrice - costPrice);
    const currentStock = dish.stockQuantity || 0;
    const reorderThreshold = (dish as any).reorderThreshold || 5;
    const isReorderNeeded = currentStock <= reorderThreshold;

    if (isReorderNeeded) reorderAlertsCount++;

    totalInventoryRetailValue += currentStock * sellingPrice;
    totalInventoryCostValue += currentStock * costPrice;
    totalCurrentStockUnits += currentStock;

    let status: "fast-moving" | "steady" | "slow-moving" | "critical-reorder" = "steady";
    if (isReorderNeeded) {
      status = "critical-reorder";
    } else if (velocityData.unitsSold >= 10) {
      status = "fast-moving";
    } else if (velocityData.unitsSold === 0) {
      status = "slow-moving";
    }

    return {
      id: dish.id,
      name: dish.name,
      category: dish.category,
      unitsSold: velocityData.unitsSold,
      revenue: velocityData.revenue,
      costPrice,
      sellingPrice,
      profitMarginPercent: Math.round(profitMargin),
      grossProfit,
      currentStock,
      reorderThreshold,
      isReorderNeeded,
      status
    };
  });

  // Sort by units sold descending
  salesVelocity.sort((a, b) => b.unitsSold - a.unitsSold);

  const estimatedFoodCost = salesVelocity.reduce((sum, item) => sum + (item.unitsSold * item.costPrice), 0);
  const estimatedGrossProfit = netRevenue - estimatedFoodCost;
  const estimatedGrossMarginPercent = netRevenue > 0 ? Math.round((estimatedGrossProfit / netRevenue) * 100) : 0;

  res.json({
    success: true,
    data: {
      metrics: {
        period,
        totalOrders: filteredOrders.length,
        settledOrders: settledOrdersCount,
        pendingSettlementOrders: pendingOrdersCount,
        grossRevenue,
        totalDiscounts,
        netRevenue,
        totalCgst,
        totalSgst,
        totalTax,
        totalServiceCharges,
        totalPackagingCharges,
        estimatedFoodCost,
        estimatedGrossProfit,
        estimatedGrossMarginPercent,
        cashCollected,
        upiCollected,
        cardCollected,
        averageOrderValue: filteredOrders.length > 0 ? Math.round(netRevenue / filteredOrders.length) : 0
      },
      paymentChannels: {
        cash: { amount: cashCollected, count: filteredOrders.filter(o => !dbSettlements[o.id] || dbSettlements[o.id].paymentMethod === "cash").length },
        upi: { amount: upiCollected, count: filteredOrders.filter(o => dbSettlements[o.id]?.paymentMethod === "upi" || o.paymentMethod === "scanner").length },
        card: { amount: cardCollected, count: filteredOrders.filter(o => dbSettlements[o.id]?.paymentMethod === "card").length }
      },
      inventoryValuation: {
        totalRetailValue: totalInventoryRetailValue,
        totalCostValue: totalInventoryCostValue,
        totalStockUnits: totalCurrentStockUnits,
        reorderAlertsCount,
        potentialProfit: totalInventoryRetailValue - totalInventoryCostValue
      },
      salesVelocity,
      shiftDrawers: dbShiftDrawers
    }
  });
});


// ============================================================================
// 6. RESTAURANT TABLE APIS (RULE 5, 16, 17)
// ============================================================================

// GET /api/tables: Tables with occupancy and active order summary
app.get("/api/tables", (req, res) => {
  const tablesWithOrders = dbTables.map(tbl => {
    const activeOrder = dbOrders.find(o => 
      (o.tableNumber === tbl.table_number || o.table_id === tbl.id) &&
      o.status !== "COMPLETED" && 
      o.status !== "Delivered" && 
      o.status !== "CANCELLED"
    );

    return {
      ...tbl,
      status: activeOrder ? "OCCUPIED" : tbl.status,
      current_order_id: activeOrder ? activeOrder.id : undefined,
      current_order_number: activeOrder ? activeOrder.order_number : undefined,
      current_order_total: activeOrder ? activeOrder.total : undefined,
      active_order: activeOrder || null
    };
  });

  res.json({
    success: true,
    data: tablesWithOrders,
    count: tablesWithOrders.length
  });
});

// GET /api/tables/:id/history and /api/tables/:id/orders: Order history for specific table (Active vs Previous Completed)
app.get(["/api/tables/:id/history", "/api/tables/:id/orders"], (req, res) => {
  const { id } = req.params;
  const tableNum = id.replace("table-", "");

  const tableObj = dbTables.find(t => t.id === id || t.table_number === tableNum);
  if (!tableObj) {
    return res.status(404).json({ success: false, error: "Table not found" });
  }

  const tableOrders = dbOrders.filter(o => 
    o.tableNumber === tableNum || 
    o.table_id === tableObj.id || 
    o.details?.tableNumber === tableNum
  );

  const activeOrder = tableOrders.find(o => o.status !== "COMPLETED" && o.status !== "Delivered" && o.status !== "CANCELLED") || null;
  const completedOrders = tableOrders.filter(o => o.status === "COMPLETED" || o.status === "Delivered");

  completedOrders.sort((a, b) => new Date(b.created_at || b.timestamp).getTime() - new Date(a.created_at || a.timestamp).getTime());

  res.json({
    success: true,
    data: {
      table: tableObj,
      status: activeOrder ? "OCCUPIED" : tableObj.status,
      activeOrder,
      completedOrders,
      orders: tableOrders,
      totalOrdersCount: tableOrders.length
    }
  });
});

// PATCH /api/tables/:id/status: Change table status (AVAILABLE, OCCUPIED, RESERVED, CLEANING)
app.patch("/api/tables/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const tableNum = id.replace("table-", "");
  const idx = dbTables.findIndex(t => t.id === id || t.table_number === tableNum);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: "Table not found" });
  }

  dbTables[idx].status = status;
  dbTables[idx].updated_at = new Date().toISOString();
  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: `Table #${dbTables[idx].table_number} status changed to ${status}`,
    data: dbTables[idx]
  });
});

// ============================================================================
// 7. TABLE BOOKINGS APIS
// ============================================================================

app.get("/api/bookings", (req, res) => {
  res.json(dbTableBookings);
});

app.post("/api/bookings", (req, res) => {
  const booking: DbTableBooking = {
    ...req.body,
    id: req.body.id || `TB-${Date.now().toString().slice(-4)}`,
    createdAt: req.body.createdAt || new Date().toISOString(),
    status: req.body.status || "Confirmed"
  };
  dbTableBookings.unshift(booking);
  saveDatabaseToDisk(true);
  res.status(201).json({ success: true, message: "Table booking confirmed", booking });
});

app.put("/api/bookings/:id", (req, res) => {
  const idx = dbTableBookings.findIndex(b => b.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: "Booking not found" });
  }
  dbTableBookings[idx] = { ...dbTableBookings[idx], ...req.body };
  saveDatabaseToDisk(true);
  res.json({ success: true, message: "Booking updated", booking: dbTableBookings[idx] });
});

// ============================================================================
// 8. DATABASE SEED, RESET, BACKUP & STATUS ENDPOINTS
// ============================================================================

// GET /api/database/status: Check persistent disk database status
app.get("/api/database/status", (req, res) => {
  const fileExists = fs.existsSync(DB_FILE);
  let fileSize = 0;
  try {
    if (fileExists) fileSize = fs.statSync(DB_FILE).size;
  } catch (e) {}

  res.json({
    success: true,
    engine: "Persistent Local JSON Database",
    status: "healthy",
    filePath: DB_FILE,
    fileSizeBytes: fileSize,
    counts: {
      menu_items: dbMenuItems.length,
      tables: dbTables.length,
      orders: dbOrders.length,
      order_items: dbOrderItems.length,
      settlements: Object.keys(dbSettlements).length,
      shift_drawers: dbShiftDrawers.length,
      table_bookings: dbTableBookings.length
    },
    nextOrderSeq,
    timestamp: new Date().toISOString()
  });
});

// GET /api/database/export: Download or view raw database JSON
app.get("/api/database/export", (req, res) => {
  const payload: DatabaseSchema = {
    menu_items: dbMenuItems,
    tables: dbTables,
    orders: dbOrders,
    order_items: dbOrderItems,
    order_status_history: dbOrderStatusHistory,
    table_bookings: dbTableBookings,
    settlements: dbSettlements,
    shift_drawers: dbShiftDrawers,
    next_order_seq: nextOrderSeq,
    last_updated: new Date().toISOString()
  };
  res.setHeader("Content-Disposition", `attachment; filename=pos_database_${Date.now()}.json`);
  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(payload, null, 2));
});

// POST /api/database/import: Restore database from JSON
app.post("/api/database/import", (req, res) => {
  const payload: Partial<DatabaseSchema> = req.body;
  if (!payload || typeof payload !== "object") {
    return res.status(400).json({ success: false, error: "Invalid backup JSON payload" });
  }

  if (Array.isArray(payload.menu_items)) dbMenuItems = payload.menu_items;
  if (Array.isArray(payload.tables)) dbTables = payload.tables;
  if (Array.isArray(payload.orders)) dbOrders = payload.orders;
  if (Array.isArray(payload.order_items)) dbOrderItems = payload.order_items;
  if (Array.isArray(payload.order_status_history)) dbOrderStatusHistory = payload.order_status_history;
  if (Array.isArray(payload.table_bookings)) dbTableBookings = payload.table_bookings;
  if (payload.settlements && typeof payload.settlements === "object") dbSettlements = payload.settlements;
  if (Array.isArray(payload.shift_drawers)) dbShiftDrawers = payload.shift_drawers;
  if (typeof payload.next_order_seq === "number") nextOrderSeq = payload.next_order_seq;

  saveDatabaseToDisk(true);
  res.json({
    success: true,
    message: "Database imported and persisted successfully",
    counts: {
      menu_items: dbMenuItems.length,
      tables: dbTables.length,
      orders: dbOrders.length,
      settlements: Object.keys(dbSettlements).length
    }
  });
});

// POST /api/database/reset (Completely clears orders, menu items, settlements, and resets tables)
app.post(["/api/database/reset", "/api/reset"], (req, res) => {
  dbMenuItems = [];
  dbOrders = [];
  dbOrderItems = [];
  dbOrderStatusHistory = [];
  dbTableBookings = [];
  dbSettlements = {};
  dbTables = dbTables.map(t => ({
    ...t,
    status: "AVAILABLE",
    current_order_id: undefined,
    current_order_number: undefined,
    current_order_total: undefined,
    updated_at: new Date().toISOString()
  }));

  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: "Database successfully cleared: all menu items deleted, orders wiped, and tables reset to available",
    counts: {
      menu_items: dbMenuItems.length,
      tables: dbTables.length,
      orders: dbOrders.length,
      settlements: Object.keys(dbSettlements).length
    }
  });
});

// DELETE /api/menu (Deletes all menu items)
app.delete(["/api/menu", "/api/items"], (req, res) => {
  const count = dbMenuItems.length;
  dbMenuItems = [];
  saveDatabaseToDisk(true);
  res.json({
    success: true,
    message: `All ${count} menu items deleted successfully from database`,
    deletedCount: count
  });
});

app.post("/api/seed", (req, res) => {
  dbMenuItems = [...INITIAL_MENU_SEED];
  dbTables = [...INITIAL_TABLES_SEED];
  dbOrders = [];
  dbOrderItems = [];
  dbOrderStatusHistory = [];
  dbTableBookings = [];
  dbSettlements = {};

  saveDatabaseToDisk(true);

  res.json({
    success: true,
    message: "Database successfully reset (menu items cleared, orders wiped, tables available)",
    counts: {
      menu_items: dbMenuItems.length,
      tables: dbTables.length,
      orders: dbOrders.length
    }
  });
});

// ============================================================================
// 9. HEALTH & METRICS
// ============================================================================

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    totalMenuItems: dbMenuItems.length,
    totalOrders: dbOrders.length,
    activeKitchenOrders: dbOrders.filter(o => o.status !== "COMPLETED" && o.status !== "Delivered").length,
    totalTables: dbTables.length,
    occupiedTables: dbTables.filter(t => t.status === "OCCUPIED").length,
    totalBookings: dbTableBookings.length,
    settledBills: Object.keys(dbSettlements).length
  });
});

// ============================================================================
// VITE MIDDLEWARE & SERVER STARTUP
// ============================================================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Restaurant & Kitchen Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
