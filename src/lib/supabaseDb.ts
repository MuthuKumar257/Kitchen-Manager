import { getSupabase, getRuntimeSupabaseConfig } from "./supabase";
import { MenuItem, RestaurantTable, ShiftCashDrawer, TableBooking, SettlementRecord, PlacedOrder } from "../types";

export type Unsubscribe = () => void;

// --- Helper for formatting/mapping between App and Supabase table columns ---

function mapDbMenuItemToApp(row: any): MenuItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    price: Number(row.price || 0),
    costPrice: row.cost_price !== undefined ? Number(row.cost_price) : Number(row.costPrice || Math.round(Number(row.price || 0) * 0.4)),
    cost_price: row.cost_price !== undefined ? Number(row.cost_price) : Number(row.costPrice || Math.round(Number(row.price || 0) * 0.4)),
    category: row.category || "Main Course",
    stockQuantity: Number(row.stock_quantity !== undefined ? row.stock_quantity : (row.stockQuantity || 30)),
    reorderThreshold: Number(row.reorder_threshold !== undefined ? row.reorder_threshold : (row.reorderThreshold || 5)),
    reorder_threshold: Number(row.reorder_threshold !== undefined ? row.reorder_threshold : (row.reorderThreshold || 5)),
    isAvailable: row.is_available !== undefined ? Boolean(row.is_available) : (row.isAvailable !== undefined ? Boolean(row.isAvailable) : true),
    is_available: row.is_available !== undefined ? Boolean(row.is_available) : (row.isAvailable !== undefined ? Boolean(row.isAvailable) : true),
    imageUrl: row.image_url || row.imageUrl || row.image || "",
    image: row.image_url || row.imageUrl || row.image || "",
    preparation_time: Number(row.preparation_time || row.preparationTime || 15),
    veg_or_nonveg: row.veg_or_nonveg || row.vegOrNonVeg || "veg",
    is_featured: Boolean(row.is_featured || row.isFeatured),
    display_order: Number(row.display_order || row.displayOrder || 1),
    created_at: row.created_at || row.createdAt || new Date().toISOString(),
    updated_at: row.updated_at || row.updatedAt || new Date().toISOString(),
  };
}

function mapAppMenuItemToDb(item: MenuItem): any {
  return {
    id: item.id,
    name: item.name,
    description: item.description || "",
    price: Number(item.price || 0),
    cost_price: Number(item.costPrice !== undefined ? item.costPrice : (item.cost_price || Math.round(Number(item.price || 0) * 0.4))),
    category: item.category || "Main Course",
    stock_quantity: Number(item.stockQuantity !== undefined ? item.stockQuantity : 30),
    reorder_threshold: Number(item.reorderThreshold !== undefined ? item.reorderThreshold : 5),
    is_available: item.isAvailable !== undefined ? Boolean(item.isAvailable) : true,
    image_url: (item.imageUrl || item.image || "").trim(),
    preparation_time: Number(item.preparation_time || item.preparationTime || 15),
    veg_or_nonveg: item.veg_or_nonveg || item.vegOrNonVeg || "veg",
    is_featured: Boolean(item.is_featured || item.isFeatured),
    display_order: Number(item.display_order || item.displayOrder || 1),
    updated_at: new Date().toISOString(),
  };
}

type OrderItemType = PlacedOrder["items"][number];

function consolidateItemsList(rawItems: OrderItemType[]): OrderItemType[] {
  if (!rawItems || rawItems.length === 0) return [];
  const map = new Map<string, OrderItemType>();
  for (const it of rawItems) {
    const p = Number(it.price !== undefined ? it.price : (it.unit_price !== undefined ? it.unit_price : 0));
    const key = `${(it.name || "").trim().toLowerCase()}_${p}`;
    const existing = map.get(key);
    if (existing) {
      const mergedQty = (Number(existing.qty) || 1) + (Number(it.qty) || 1);
      map.set(key, {
        ...existing,
        qty: mergedQty,
        price: p,
        subtotal: p * mergedQty,
        round: Math.max(Number(existing.round) || 1, Number(it.round) || 1)
      });
    } else {
      map.set(key, {
        ...it,
        qty: Math.max(1, Number(it.qty) || 1),
        price: p,
        subtotal: p * Math.max(1, Number(it.qty) || 1)
      });
    }
  }
  return Array.from(map.values());
}

function mapDbOrderToApp(row: any): PlacedOrder {
  const rawItems = Array.isArray(row.items) ? row.items.map((it: any) => ({
    id: it.id,
    menu_item_id: it.menu_item_id || it.id,
    name: String(it.name || it.item_name || "Food Item"),
    qty: Math.max(1, Number(it.qty || it.quantity || 1)),
    price: Number(it.price !== undefined ? it.price : (it.unit_price !== undefined ? it.unit_price : 100)),
    originalPrice: Number(it.originalPrice !== undefined ? it.originalPrice : (it.price !== undefined ? it.price : (it.unit_price !== undefined ? it.unit_price : 100))),
    special_instruction: it.special_instruction || it.specialInstruction || "",
    round: Number(it.round || 1)
  })) : [];

  const items = consolidateItemsList(rawItems);

  const rawServiceType = row.service_type || row.serviceType || row.order_type || "dine-in";
  const serviceType: "dine-in" | "take-away" = (rawServiceType === "take-away" || rawServiceType === "TAKEAWAY") ? "take-away" : "dine-in";
  const payMethod = row.payment_method || row.paymentMethod || "counter";

  return {
    id: String(row.id),
    order_number: row.order_number || row.id,
    customer_id: row.customer_id || "guest",
    customerName: row.customer_name || row.customerName || "Guest",
    contactNumber: row.contact_number || row.contactNumber || "",
    table_id: row.table_id || undefined,
    tableNumber: row.table_number || row.tableNumber || undefined,
    timestamp: row.timestamp || row.created_at || new Date().toISOString(),
    created_at: row.created_at || new Date().toISOString(),
    updated_at: row.updated_at || new Date().toISOString(),
    completed_at: row.completed_at || undefined,
    items,
    rounds: Array.isArray(row.rounds) ? row.rounds : undefined,
    subtotal: Number(row.subtotal || 0),
    tax: Number(row.tax || 0),
    discount: Number(row.discount || 0),
    discountAmount: Number(row.discount_amount || row.discount || 0),
    total: Number(row.total || 0),
    serviceType,
    order_type: (row.order_type || (serviceType === "take-away" ? "TAKEAWAY" : "DINE_IN")) as "DINE_IN" | "TAKEAWAY" | "DELIVERY",
    paymentMethod: payMethod === "scanner" || payMethod === "UPI" ? "scanner" : "counter",
    payment_method: row.payment_method || (payMethod === "scanner" ? "UPI" : "COUNTER"),
    payment_status: row.payment_status || "PENDING",
    status: row.status || "Being Prepared",
    details: row.details || {
      serviceType,
      tableNumber: row.table_number || row.tableNumber,
      customerName: row.customer_name || row.customerName || "Guest",
      contactNumber: row.contact_number || row.contactNumber,
      paymentMethod: payMethod === "scanner" || payMethod === "UPI" ? "scanner" : "counter",
      specialNotes: row.special_notes || row.specialNotes
    },
    specialNotes: row.special_notes || row.specialNotes || "",
    isGstEnabled: row.is_gst_enabled !== undefined ? Boolean(row.is_gst_enabled) : true,
    gstRatePercent: Number(row.gst_rate_percent || 5),
    cgst: Number(row.cgst || 0),
    sgst: Number(row.sgst || 0),
    serviceCharge: Number(row.service_charge || 0),
    packagingCharge: Number(row.packaging_charge || 0),
    deliveryCharge: Number(row.delivery_charge || 0)
  };
}

function mapAppOrderToDb(order: PlacedOrder): any {
  return {
    id: order.id,
    order_number: order.order_number || order.id,
    customer_id: order.customer_id || order.details?.customer_id || "guest",
    customer_name: order.customerName || order.details?.customerName || "Guest",
    contact_number: order.contactNumber || order.details?.contactNumber || "",
    table_id: order.table_id || order.details?.table_id || (order.tableNumber ? `table-${order.tableNumber}` : null),
    table_number: order.tableNumber || order.details?.tableNumber || null,
    order_type: order.order_type || (order.serviceType === "take-away" ? "TAKEAWAY" : "DINE_IN"),
    service_type: order.serviceType || "dine-in",
    status: order.status || "Being Prepared",
    subtotal: Number(order.subtotal || 0),
    tax: Number(order.tax || 0),
    discount: Number(order.discount || 0),
    discount_amount: Number(order.discountAmount || 0),
    total: Number(order.total || 0),
    payment_status: order.payment_status || "PENDING",
    payment_method: order.payment_method || (order.paymentMethod === "scanner" ? "UPI" : "COUNTER"),
    special_notes: order.specialNotes || order.details?.specialNotes || "",
    items: order.items || [],
    details: order.details || {},
    is_gst_enabled: order.isGstEnabled !== false,
    gst_rate_percent: Number(order.gstRatePercent || 5),
    cgst: Number(order.cgst || 0),
    sgst: Number(order.sgst || 0),
    service_charge: Number(order.serviceCharge || 0),
    packaging_charge: Number(order.packagingCharge || 0),
    delivery_charge: Number(order.deliveryCharge || 0),
    timestamp: order.timestamp || new Date().toISOString(),
    updated_at: new Date().toISOString(),
    completed_at: order.completed_at || null
  };
}

export function normalizeOrderData(raw: any, docId?: string): PlacedOrder {
  const items = Array.isArray(raw?.items) ? raw.items.map((it: any) => ({
    id: it?.id,
    menu_item_id: it?.menu_item_id || it?.id,
    name: String(it?.name || it?.item_name || "Food Item"),
    qty: Math.max(1, Number(it?.qty || it?.quantity || 1)),
    price: Number(it?.price !== undefined ? it.price : (it?.unit_price !== undefined ? it.unit_price : 100)),
    originalPrice: Number(it?.originalPrice !== undefined ? it.originalPrice : (it?.price !== undefined ? it.price : (it?.unit_price !== undefined ? it.unit_price : 100))),
    unit_price: Number(it?.unit_price !== undefined ? it.unit_price : (it?.price !== undefined ? it.price : 100)),
    subtotal: Number(it?.subtotal || (Number(it?.price || 100) * Number(it?.qty || 1))),
    special_instruction: it?.special_instruction || it?.specialInstruction || "",
    round: Number(it?.round || 1),
    ordered_at: it?.ordered_at || it?.timestamp
  })) : [];

  const rawServiceType = raw?.serviceType || raw?.order_type || "dine-in";
  const serviceType: "dine-in" | "take-away" = (rawServiceType === "take-away" || rawServiceType === "TAKEAWAY") ? "take-away" : "dine-in";
  const custName = raw?.details?.customerName || raw?.customerName || raw?.customer_name || "Walk-In Guest";
  const tblNum = raw?.details?.tableNumber || raw?.tableNumber || raw?.table_number || (serviceType === "dine-in" ? "1" : undefined);
  const contact = raw?.details?.contactNumber || raw?.contactNumber || raw?.contact_number || "";
  const pickup = raw?.details?.pickupTime || raw?.pickupTime || "Immediate (15-20 mins)";
  const payMethod = raw?.details?.paymentMethod || raw?.paymentMethod || (raw?.payment_method === "UPI" ? "scanner" : "counter");
  const specialNotes = raw?.details?.specialNotes || raw?.specialNotes || raw?.special_notes || "";

  const computedItemsTotal = items.reduce((sum: number, it: any) => sum + (it.price * it.qty), 0);
  const totalVal = Number(raw?.total !== undefined && raw?.total > 0 ? raw.total : (computedItemsTotal > 0 ? computedItemsTotal : 150));

  return {
    id: String(raw?.id || docId || `ORD-${Date.now()}`),
    order_number: raw?.order_number || raw?.id || docId,
    timestamp: raw?.timestamp || raw?.created_at || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    created_at: raw?.created_at || raw?.timestamp || new Date().toISOString(),
    items: items.length > 0 ? items : [{ name: "Aromatic Biryani & Meal", qty: 1, price: totalVal, originalPrice: totalVal }],
    rounds: Array.isArray(raw?.rounds) ? raw.rounds : undefined,
    total: totalVal,
    status: raw?.status || "Being Prepared",
    serviceType,
    is_prepaid: raw?.is_prepaid !== undefined ? Boolean(raw.is_prepaid) : (raw?.payment_status === "PAID" || payMethod === "scanner"),
    payment_status: raw?.payment_status || (raw?.is_prepaid ? "PAID" : "PENDING"),
    paymentMethod: payMethod as "counter" | "scanner",
    details: {
      serviceType,
      tableNumber: tblNum,
      customerName: custName,
      contactNumber: contact,
      pickupTime: pickup,
      paymentMethod: payMethod as "counter" | "scanner"
    },
    specialNotes,
    discountAmount: Number(raw?.discountAmount || raw?.discount || 0),
    isGstEnabled: raw?.isGstEnabled !== undefined ? Boolean(raw.isGstEnabled) : true,
    gstRatePercent: raw?.gstRatePercent !== undefined ? Number(raw.gstRatePercent) : 5,
    cgst: Number(raw?.cgst || 0),
    sgst: Number(raw?.sgst || 0),
    serviceCharge: Number(raw?.serviceCharge || 0),
    packagingCharge: Number(raw?.packagingCharge || 0),
    deliveryCharge: Number(raw?.deliveryCharge || 0)
  };
}

// ============================================================================
// TABLE RESILIENCE, LOCAL CACHE & FALLBACK HELPERS
// ============================================================================

// Known uninitialized/inaccessible tables cache to prevent repetitive failing network calls
const missingTablesCache = new Set<string>();

export function clearMissingTableCache(): void {
  missingTablesCache.clear();
}

// Local client storage caching keys to prevent data loss even across offline sessions
export const POS_CACHE_MENU = "pos_cache_menu_v2";
export const POS_CACHE_ORDERS = "pos_cache_orders_v2";
export const POS_CACHE_TABLES = "pos_cache_tables_v2";
export const POS_CACHE_BOOKINGS = "pos_cache_bookings_v2";
export const POS_CACHE_SETTLEMENTS = "pos_cache_settlements_v2";
export const POS_CACHE_DRAWERS = "pos_cache_drawers_v2";

export function getLocalCache<T>(key: string, fallback: T): T {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const val = localStorage.getItem(key);
      if (val) {
        const parsed = JSON.parse(val);
        if (parsed !== null && parsed !== undefined) return parsed;
      }
    }
  } catch {
    // Ignore storage parse error
  }
  return fallback;
}

export function setLocalCache<T>(key: string, data: T): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch {
    // Ignore storage write error
  }
}

export function clearAllLocalCaches(): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.removeItem(POS_CACHE_MENU);
      localStorage.removeItem(POS_CACHE_ORDERS);
      localStorage.removeItem(POS_CACHE_TABLES);
      localStorage.removeItem(POS_CACHE_BOOKINGS);
      localStorage.removeItem(POS_CACHE_SETTLEMENTS);
      localStorage.removeItem(POS_CACHE_DRAWERS);
    }
  } catch {
    // Ignore storage clear error
  }
}

export function isTableMissingError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "").toUpperCase();
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    code === "PGRST116" ||
    code === "PGRST204" ||
    code === "42501" ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache") ||
    (msg.includes("relation") && msg.includes("does not exist")) ||
    msg.includes("does not exist") ||
    msg.includes("permission denied") ||
    msg.includes("row-level security") ||
    msg.includes("violates rls") ||
    msg.includes("unauthorized")
  );
}

export function handleSupabaseTableError(tableName: string, operation: string, error: any): void {
  if (isTableMissingError(error)) {
    if (!missingTablesCache.has(tableName)) {
      missingTablesCache.add(tableName);
      console.warn(
        `[Database Notice] Operating safely via Persistent Disk Storage & Local Cache for "${tableName}" (${error?.message || error?.code || "pending sync"}).`
      );
    }
    return;
  }
  console.warn(`[Database Notice] Supabase ${tableName} ${operation}:`, error?.message || error);
}

// ============================================================================
// 1. MENU ITEMS
// ============================================================================

export function subscribeToMenuItems(onItemsChange: (items: MenuItem[]) => void): Unsubscribe {
  const supabase = getSupabase();
  let isSubscribed = true;

  // 1. Instantly dispatch cached menu items if available
  const cached = getLocalCache<MenuItem[]>(POS_CACHE_MENU, []);
  if (cached.length > 0) {
    onItemsChange(cached);
  }

  const fetchItems = async () => {
    if (!supabase || missingTablesCache.has("menu_items")) {
      // Fallback to REST API
      try {
        const res = await fetch("/api/menu");
        if (res.ok) {
          const json = await res.json();
          if (isSubscribed && json.data) {
            const mapped = json.data.map((i: any) => mapDbMenuItemToApp(i));
            setLocalCache(POS_CACHE_MENU, mapped);
            onItemsChange(mapped);
          }
        }
      } catch (e) {
        // Fallback error
      }
      return;
    }

    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) {
        handleSupabaseTableError("menu_items", "select", error);
        // Fallback to API
        const res = await fetch("/api/menu");
        if (res.ok) {
          const json = await res.json();
          if (isSubscribed && json.data) {
            const mapped = json.data.map((i: any) => mapDbMenuItemToApp(i));
            setLocalCache(POS_CACHE_MENU, mapped);
            onItemsChange(mapped);
          }
        }
        return;
      }

      if (isSubscribed && data) {
        if (data.length === 0) {
          try {
            const res = await fetch("/api/menu");
            if (res.ok) {
              const json = await res.json();
              if (isSubscribed && json.data && json.data.length > 0) {
                const mapped = json.data.map((i: any) => mapDbMenuItemToApp(i));
                setLocalCache(POS_CACHE_MENU, mapped);
                // Asynchronously upsert to Supabase if table exists
                if (!missingTablesCache.has("menu_items")) {
                  for (const m of json.data) {
                    try {
                      await supabase.from("menu_items").upsert(mapAppMenuItemToDb(mapDbMenuItemToApp(m)));
                    } catch {
                      // Ignore upsert error
                    }
                  }
                }
                onItemsChange(mapped);
                return;
              }
            }
          } catch (e) {
            // Fallback seed
          }
        }
        const mapped = data.map(mapDbMenuItemToApp);
        setLocalCache(POS_CACHE_MENU, mapped);
        onItemsChange(mapped);
      }
    } catch (err) {
      handleSupabaseTableError("menu_items", "select", err);
    }
  };

  fetchItems();

  let channel: any = null;
  if (supabase && !missingTablesCache.has("menu_items")) {
    channel = supabase
      .channel("menu_items_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, () => {
        fetchItems();
      })
      .subscribe();
  }

  // Polling fallback to ensure multi-device sync
  const interval = setInterval(fetchItems, 5000);
  return () => {
    isSubscribed = false;
    clearInterval(interval);
    if (supabase && channel) {
      supabase.removeChannel(channel);
    }
  };
}

export async function saveMenuItemToSupabase(item: MenuItem): Promise<void> {
  // Update local cache immediately
  const existing = getLocalCache<MenuItem[]>(POS_CACHE_MENU, []);
  const idx = existing.findIndex(i => i.id === item.id);
  const updatedList = idx !== -1 ? existing.map(i => i.id === item.id ? item : i) : [item, ...existing];
  setLocalCache(POS_CACHE_MENU, updatedList);

  const supabase = getSupabase();
  const dbPayload = mapAppMenuItemToDb(item);

  if (supabase && !missingTablesCache.has("menu_items")) {
    try {
      const { error } = await supabase.from("menu_items").upsert(dbPayload);
      if (error) {
        handleSupabaseTableError("menu_items", "upsert", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("menu_items", "upsert", err);
    }
  }

  // Also sync to server API for robustness
  try {
    await fetch("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
  } catch (e) {
    // Sync fail
  }
}

export async function deleteMenuItemFromSupabase(id: string): Promise<void> {
  const existing = getLocalCache<MenuItem[]>(POS_CACHE_MENU, []);
  setLocalCache(POS_CACHE_MENU, existing.filter(i => i.id !== id));

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("menu_items")) {
    try {
      const { error } = await supabase.from("menu_items").delete().eq("id", id);
      if (error) {
        handleSupabaseTableError("menu_items", "delete", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("menu_items", "delete", err);
    }
  }

  try {
    await fetch(`/api/menu/${id}`, { method: "DELETE" });
  } catch (e) {
    // Ignore
  }
}

// ============================================================================
// 2. ORDERS
// ============================================================================

export function deduplicateOrders(orders: PlacedOrder[]): PlacedOrder[] {
  if (!Array.isArray(orders) || orders.length === 0) return [];
  const seenIds = new Set<string>();
  const seenNumbers = new Set<string>();
  const result: PlacedOrder[] = [];

  for (const ord of orders) {
    if (!ord) continue;
    const id = ord.id ? String(ord.id).trim() : "";
    const orderNum = ord.order_number ? String(ord.order_number).trim() : "";

    if (id && seenIds.has(id)) continue;
    if (orderNum && seenNumbers.has(orderNum)) continue;

    if (id) seenIds.add(id);
    if (orderNum) seenNumbers.add(orderNum);
    result.push(ord);
  }

  return result;
}

export interface SubscribeOrdersOptions {
  role?: "kitchen" | "cashier" | "manager" | "staff" | "customer";
  customerId?: string;
  phone?: string;
  orderIds?: string[];
  customerName?: string;
}

export function subscribeToOrders(
  onOrdersChange: (orders: PlacedOrder[]) => void,
  options?: SubscribeOrdersOptions
): Unsubscribe {
  const supabase = getSupabase();
  let isSubscribed = true;

  const role = options?.role || "customer";
  const isStaff = ["kitchen", "cashier", "manager", "staff"].includes(role);

  // Helper to filter orders for customer mode
  const filterForCustomer = (orders: PlacedOrder[]): PlacedOrder[] => {
    if (isStaff) return orders;

    const myIds = new Set(options?.orderIds || []);
    const cleanPhone = (options?.phone || "").replace(/\D/g, "");
    const custId = options?.customerId || "";
    const cName = (options?.customerName || "").trim().toLowerCase();

    return orders.filter(o => {
      if (myIds.has(o.id) || (o.order_number && myIds.has(o.order_number))) return true;
      if (custId && (o.details?.customer_id === custId || (o as any).customer_id === custId)) return true;
      if (cleanPhone && cleanPhone.length >= 7) {
        const oPhone = (o.details?.contactNumber || (o as any).contactNumber || "").replace(/\D/g, "");
        if (oPhone && (oPhone === cleanPhone || oPhone.endsWith(cleanPhone) || cleanPhone.endsWith(oPhone))) return true;
      }
      if (cName && cName !== "guest" && cName !== "walk-in guest") {
        const oName = (o.details?.customerName || (o as any).customerName || "").trim().toLowerCase();
        if (oName && oName === cName) return true;
      }
      return false;
    });
  };

  // 1. Hydrate from cache (only staff hydrates full cache, customer filters)
  const cached = getLocalCache<PlacedOrder[]>(POS_CACHE_ORDERS, []);
  if (cached.length > 0) {
    const initialOrders = isStaff ? cached : filterForCustomer(cached);
    if (initialOrders.length > 0) {
      onOrdersChange(deduplicateOrders(initialOrders));
    }
  }

  const fetchOrders = async () => {
    const url = isStaff ? `/api/orders?role=${role}` : "/api/orders";
    const headers: Record<string, string> = {
      "x-staff-role": isStaff ? role : "customer"
    };

    if (!isStaff) {
      if (options?.customerId) headers["x-customer-id"] = options.customerId;
      if (options?.phone) headers["x-customer-phone"] = options.phone;
      if (options?.orderIds && options.orderIds.length > 0) headers["x-order-ids"] = options.orderIds.join(",");
      if (options?.customerName) headers["x-customer-name"] = options.customerName;
    }

    if (!supabase || missingTablesCache.has("orders")) {
      try {
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && Array.isArray(data)) {
            const mapped = data.map(mapDbOrderToApp);
            const sanitized = isStaff ? mapped : filterForCustomer(mapped);
            const deduplicated = deduplicateOrders(sanitized);
            if (isStaff) {
              setLocalCache(POS_CACHE_ORDERS, deduplicated);
            }
            onOrdersChange(deduplicated);
          }
        }
      } catch (e) {
        // Fallback
      }
      return;
    }

    try {
      let query = supabase.from("orders").select("*").order("created_at", { ascending: false });
      
      const { data, error } = await query;

      if (error) {
        handleSupabaseTableError("orders", "select", error);
        const res = await fetch(url, { headers });
        if (res.ok) {
          const apiData = await res.json();
          if (isSubscribed && Array.isArray(apiData)) {
            const mapped = apiData.map(mapDbOrderToApp);
            const sanitized = isStaff ? mapped : filterForCustomer(mapped);
            const deduplicated = deduplicateOrders(sanitized);
            if (isStaff) {
              setLocalCache(POS_CACHE_ORDERS, deduplicated);
            }
            onOrdersChange(deduplicated);
          }
        }
        return;
      }

      if (isSubscribed && data) {
        const mapped = data.map(mapDbOrderToApp);
        const sanitized = isStaff ? mapped : filterForCustomer(mapped);
        const deduplicated = deduplicateOrders(sanitized);
        if (isStaff) {
          setLocalCache(POS_CACHE_ORDERS, deduplicated);
        }
        onOrdersChange(deduplicated);
      }
    } catch (err) {
      handleSupabaseTableError("orders", "select", err);
    }
  };

  fetchOrders();

  let channel: any = null;
  if (supabase && !missingTablesCache.has("orders")) {
    channel = supabase
      .channel(`orders_realtime_${role}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        fetchOrders();
      })
      .subscribe();
  }

  // Periodic poll ensures live synchronization
  const interval = setInterval(fetchOrders, isStaff ? 3500 : 5000);
  return () => {
    isSubscribed = false;
    clearInterval(interval);
    if (supabase && channel) {
      supabase.removeChannel(channel);
    }
  };
}

export async function saveOrderToSupabase(order: PlacedOrder): Promise<void> {
  // Update local cache immediately with deduplication
  const existing = getLocalCache<PlacedOrder[]>(POS_CACHE_ORDERS, []);
  const filtered = existing.filter(o => o.id !== order.id && (!order.order_number || o.order_number !== order.order_number));
  const updatedOrders = deduplicateOrders([order, ...filtered]);
  setLocalCache(POS_CACHE_ORDERS, updatedOrders);

  const supabase = getSupabase();
  const dbPayload = mapAppOrderToDb(order);

  if (supabase && !missingTablesCache.has("orders")) {
    try {
      const { error } = await supabase.from("orders").upsert(dbPayload);
      if (error) {
        handleSupabaseTableError("orders", "upsert", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("orders", "upsert", err);
    }
  }

  // Sync with Express backend: If the order already has an ID, update via PUT
  // to avoid triggering duplicate order creations or double-round appends.
  if (order.id) {
    try {
      await fetch(`/api/orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      });
    } catch (e) {
      // Background Sync
    }
  } else {
    try {
      await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      });
    } catch (e) {
      // Background Sync
    }
  }
}

export async function updateOrderStatusInSupabase(orderId: string, status: PlacedOrder["status"]): Promise<void> {
  const existing = getLocalCache<PlacedOrder[]>(POS_CACHE_ORDERS, []);
  setLocalCache(POS_CACHE_ORDERS, existing.map(o => o.id === orderId ? { ...o, status } : o));

  const supabase = getSupabase();
  const now = new Date().toISOString();

  if (supabase && !missingTablesCache.has("orders")) {
    try {
      const updates: any = { status, updated_at: now };
      if (status === "COMPLETED" || status === "Delivered") {
        updates.completed_at = now;
      }
      const { error } = await supabase.from("orders").update(updates).eq("id", orderId);
      if (error) {
        handleSupabaseTableError("orders", "update", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("orders", "update", err);
    }
  }

  try {
    await fetch(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  } catch (e) {
    // Ignore
  }
}

export async function deleteOrderFromSupabase(orderId: string): Promise<void> {
  const existing = getLocalCache<PlacedOrder[]>(POS_CACHE_ORDERS, []);
  setLocalCache(POS_CACHE_ORDERS, existing.filter(o => o.id !== orderId));

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("orders")) {
    try {
      const { error } = await supabase.from("orders").delete().eq("id", orderId);
      if (error) {
        handleSupabaseTableError("orders", "delete", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("orders", "delete", err);
    }
  }

  try {
    await fetch(`/api/orders/${orderId}`, { method: "DELETE" });
  } catch (e) {
    // Ignore
  }
}

// ============================================================================
// 3. RESTAURANT TABLES
// ============================================================================

export const INITIAL_TABLES_SEED: RestaurantTable[] = Array.from({ length: 20 }, (_, i) => {
  const num = (i + 1).toString();
  let area = "Main Hall";
  let capacity = 4;
  if (i + 1 <= 4) {
    area = (i + 1) % 2 === 0 ? "Window Booth" : "Main Hall";
    capacity = i + 1 === 1 ? 2 : 4;
  } else if (i + 1 <= 8) {
    area = i + 1 <= 6 ? "Garden Patio" : "Family Lounge";
    capacity = i + 1 <= 6 ? 6 : 8;
  } else if (i + 1 <= 12) {
    area = i + 1 <= 10 ? "Executive Terrace" : "Open Terrace";
    capacity = 4;
  } else if (i + 1 <= 16) {
    area = "Fine Dining Suite";
    capacity = i + 1 === 13 ? 2 : (i + 1 === 15 ? 6 : 4);
  } else {
    area = i + 1 <= 18 ? "VIP Cabin" : (i + 1 === 19 ? "Presidential Suite" : "Banquet Table");
    capacity = i + 1 <= 18 ? 8 : (i + 1 === 19 ? 10 : 12);
  }

  return {
    id: `table-${num}`,
    table_number: num,
    capacity,
    area,
    name: `Table ${num} (${area})`,
    section: area,
    status: "AVAILABLE",
    created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
    updated_at: new Date().toISOString()
  };
});

export function subscribeToTables(onTablesChange: (tables: RestaurantTable[]) => void): Unsubscribe {
  const supabase = getSupabase();
  let isSubscribed = true;

  // 1. Instantly hydrate from cache
  const cached = getLocalCache<RestaurantTable[]>(POS_CACHE_TABLES, []);
  if (cached.length > 0) {
    onTablesChange(cached);
  }

  const fetchTables = async () => {
    if (!supabase || missingTablesCache.has("restaurant_tables")) {
      try {
        const res = await fetch("/api/tables");
        if (res.ok) {
          const json = await res.json();
          if (isSubscribed && json.data) {
            setLocalCache(POS_CACHE_TABLES, json.data);
            onTablesChange(json.data);
          }
        }
      } catch (e) {
        if (cached.length === 0) onTablesChange(INITIAL_TABLES_SEED);
      }
      return;
    }

    try {
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("*")
        .order("table_number", { ascending: true });

      if (error) {
        handleSupabaseTableError("restaurant_tables", "select", error);
        try {
          const res = await fetch("/api/tables");
          if (res.ok) {
            const json = await res.json();
            if (isSubscribed && json.data) {
              setLocalCache(POS_CACHE_TABLES, json.data);
              onTablesChange(json.data);
              return;
            }
          }
        } catch {}
        if (isSubscribed && cached.length === 0) onTablesChange(INITIAL_TABLES_SEED);
        return;
      }

      if (isSubscribed && data) {
        if (data.length === 0) {
          if (isSubscribed && cached.length === 0) onTablesChange(INITIAL_TABLES_SEED);
          return;
        }

        const mapped = data.map((t: any) => ({
          id: t.id,
          table_number: t.table_number,
          capacity: Number(t.capacity || 4),
          area: t.area || t.section || "Main Hall",
          section: t.section || t.area || "Main Hall",
          name: t.name || `Table ${t.table_number}`,
          status: t.status || "AVAILABLE",
          current_order_id: t.current_order_id || undefined,
          created_at: t.created_at,
          updated_at: t.updated_at
        }));
        mapped.sort((a, b) => parseInt(a.table_number) - parseInt(b.table_number));
        setLocalCache(POS_CACHE_TABLES, mapped);
        onTablesChange(mapped);
      }
    } catch (err) {
      handleSupabaseTableError("restaurant_tables", "select", err);
    }
  };

  fetchTables();

  let channel: any = null;
  if (supabase && !missingTablesCache.has("restaurant_tables")) {
    channel = supabase
      .channel("tables_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "restaurant_tables" }, () => {
        fetchTables();
      })
      .subscribe();
  }

  const interval = setInterval(fetchTables, 6000);
  return () => {
    isSubscribed = false;
    clearInterval(interval);
    if (supabase && channel) {
      supabase.removeChannel(channel);
    }
  };
}

export async function saveTableToSupabase(table: RestaurantTable): Promise<void> {
  const existing = getLocalCache<RestaurantTable[]>(POS_CACHE_TABLES, []);
  setLocalCache(POS_CACHE_TABLES, existing.map(t => t.id === table.id ? table : t));

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("restaurant_tables")) {
    try {
      const { error } = await supabase.from("restaurant_tables").upsert({
        id: table.id,
        table_number: table.table_number,
        capacity: table.capacity,
        area: table.area || table.section,
        section: table.section || table.area,
        name: table.name,
        status: table.status,
        current_order_id: table.current_order_id || null,
        updated_at: new Date().toISOString()
      });
      if (error) {
        handleSupabaseTableError("restaurant_tables", "upsert", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("restaurant_tables", "upsert", err);
    }
  }

  try {
    await fetch(`/api/tables/${table.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: table.status })
    });
  } catch (e) {
    // Ignore
  }
}

// ============================================================================
// 4. TABLE BOOKINGS
// ============================================================================

export function subscribeToBookings(onBookingsChange: (bookings: TableBooking[]) => void): Unsubscribe {
  const supabase = getSupabase();
  let isSubscribed = true;

  const cached = getLocalCache<TableBooking[]>(POS_CACHE_BOOKINGS, []);
  if (cached.length > 0) {
    onBookingsChange(cached);
  }

  const fetchBookings = async () => {
    if (!supabase || missingTablesCache.has("table_bookings")) {
      try {
        const res = await fetch("/api/bookings");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && Array.isArray(data)) {
            setLocalCache(POS_CACHE_BOOKINGS, data);
            onBookingsChange(data);
          }
        }
      } catch (e) {
        // Fallback
      }
      return;
    }

    try {
      const { data, error } = await supabase
        .from("table_bookings")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        handleSupabaseTableError("table_bookings", "select", error);
        const res = await fetch("/api/bookings");
        if (res.ok) {
          const apiData = await res.json();
          if (isSubscribed && Array.isArray(apiData)) {
            setLocalCache(POS_CACHE_BOOKINGS, apiData);
            onBookingsChange(apiData);
          }
        }
        return;
      }

      if (isSubscribed && data) {
        const mapped: TableBooking[] = data.map((b: any) => ({
          id: b.id,
          customerName: b.customer_name || b.customerName,
          contactNumber: b.contact_number || b.contactNumber,
          guests: Number(b.guests || 2),
          date: b.date,
          timeSlot: b.time_slot || b.timeSlot,
          seatingArea: b.seating_area || b.seatingArea || "Main Hall",
          specialNotes: b.special_notes || b.specialNotes,
          status: b.status || "Confirmed",
          createdAt: b.created_at || new Date().toISOString()
        }));
        setLocalCache(POS_CACHE_BOOKINGS, mapped);
        onBookingsChange(mapped);
      }
    } catch (err) {
      handleSupabaseTableError("table_bookings", "select", err);
    }
  };

  fetchBookings();

  let channel: any = null;
  if (supabase && !missingTablesCache.has("table_bookings")) {
    channel = supabase
      .channel("bookings_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "table_bookings" }, () => {
        fetchBookings();
      })
      .subscribe();
  }

  const interval = setInterval(fetchBookings, 6000);
  return () => {
    isSubscribed = false;
    clearInterval(interval);
    if (supabase && channel) {
      supabase.removeChannel(channel);
    }
  };
}

export async function saveBookingToSupabase(booking: TableBooking): Promise<void> {
  const existing = getLocalCache<TableBooking[]>(POS_CACHE_BOOKINGS, []);
  const idx = existing.findIndex(b => b.id === booking.id);
  const updated = idx !== -1 ? existing.map(b => b.id === booking.id ? booking : b) : [booking, ...existing];
  setLocalCache(POS_CACHE_BOOKINGS, updated);

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("table_bookings")) {
    try {
      const { error } = await supabase.from("table_bookings").upsert({
        id: booking.id,
        customer_name: booking.customerName,
        contact_number: booking.contactNumber,
        guests: booking.guests,
        date: booking.date,
        time_slot: booking.timeSlot,
        seating_area: booking.seatingArea,
        special_notes: booking.specialNotes || "",
        status: booking.status || "Confirmed",
        created_at: booking.createdAt || new Date().toISOString()
      });
      if (error) {
        handleSupabaseTableError("table_bookings", "upsert", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("table_bookings", "upsert", err);
    }
  }

  try {
    await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking)
    });
  } catch (e) {
    // Ignore
  }
}

// ============================================================================
// 5. SETTLEMENTS
// ============================================================================

export function subscribeToSettlements(onSettlementsChange: (settlements: Record<string, SettlementRecord>) => void): Unsubscribe {
  const supabase = getSupabase();
  let isSubscribed = true;

  const cached = getLocalCache<Record<string, SettlementRecord>>(POS_CACHE_SETTLEMENTS, {});
  if (Object.keys(cached).length > 0) {
    onSettlementsChange(cached);
  }

  const fetchSettlements = async () => {
    if (!supabase || missingTablesCache.has("settlements")) {
      try {
        const res = await fetch("/api/settlements");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && data) {
            setLocalCache(POS_CACHE_SETTLEMENTS, data);
            onSettlementsChange(data);
          }
        }
      } catch (e) {
        // Fallback
      }
      return;
    }

    try {
      const { data, error } = await supabase.from("settlements").select("*");
      if (error) {
        handleSupabaseTableError("settlements", "select", error);
        const res = await fetch("/api/settlements");
        if (res.ok) {
          const apiData = await res.json();
          if (isSubscribed && apiData) {
            setLocalCache(POS_CACHE_SETTLEMENTS, apiData);
            onSettlementsChange(apiData);
          }
        }
        return;
      }

      if (isSubscribed && data) {
        const map: Record<string, SettlementRecord> = {};
        data.forEach((s: any) => {
          map[s.order_id] = {
            orderId: s.order_id,
            customerName: s.customer_name,
            tableNumber: s.table_number,
            serviceType: s.service_type || "dine-in",
            subtotal: Number(s.subtotal || 0),
            discountType: s.discount_type || "none",
            discountValue: Number(s.discount_value || 0),
            discountAmount: Number(s.discount_amount || 0),
            taxableAmount: Number(s.taxable_amount || 0),
            isGstEnabled: s.is_gst_enabled !== false,
            gstRatePercent: Number(s.gst_rate_percent || 5),
            cgst: Number(s.cgst || 0),
            sgst: Number(s.sgst || 0),
            serviceCharge: Number(s.service_charge || 0),
            packagingCharge: Number(s.packaging_charge || 0),
            deliveryCharge: Number(s.delivery_charge || 0),
            netPayable: Number(s.net_payable || 0),
            paymentMethod: s.payment_method || "cash",
            cashTendered: s.cash_tendered !== null ? Number(s.cash_tendered) : undefined,
            changeReturned: s.change_returned !== null ? Number(s.change_returned) : undefined,
            cardRefNumber: s.card_ref_number,
            upiTxnId: s.upi_txn_id,
            settledAt: s.settled_at || new Date().toISOString()
          };
        });
        setLocalCache(POS_CACHE_SETTLEMENTS, map);
        onSettlementsChange(map);
      }
    } catch (err) {
      handleSupabaseTableError("settlements", "select", err);
    }
  };

  fetchSettlements();

  let channel: any = null;
  if (supabase && !missingTablesCache.has("settlements")) {
    channel = supabase
      .channel("settlements_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "settlements" }, () => {
        fetchSettlements();
      })
      .subscribe();
  }

  const interval = setInterval(fetchSettlements, 5000);
  return () => {
    isSubscribed = false;
    clearInterval(interval);
    if (supabase && channel) {
      supabase.removeChannel(channel);
    }
  };
}

export async function saveSettlementToSupabase(settlement: SettlementRecord): Promise<void> {
  const existing = getLocalCache<Record<string, SettlementRecord>>(POS_CACHE_SETTLEMENTS, {});
  existing[settlement.orderId] = settlement;
  setLocalCache(POS_CACHE_SETTLEMENTS, existing);

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("settlements")) {
    try {
      const { error } = await supabase.from("settlements").upsert({
        order_id: settlement.orderId,
        customer_name: settlement.customerName,
        table_number: settlement.tableNumber,
        service_type: settlement.serviceType,
        subtotal: settlement.subtotal,
        discount_type: settlement.discountType,
        discount_value: settlement.discountValue,
        discount_amount: settlement.discountAmount,
        taxable_amount: settlement.taxableAmount,
        is_gst_enabled: settlement.isGstEnabled,
        gst_rate_percent: settlement.gstRatePercent,
        cgst: settlement.cgst,
        sgst: settlement.sgst,
        service_charge: settlement.serviceCharge,
        packaging_charge: settlement.packagingCharge,
        delivery_charge: settlement.deliveryCharge,
        net_payable: settlement.netPayable,
        payment_method: settlement.paymentMethod,
        cash_tendered: settlement.cashTendered || null,
        change_returned: settlement.changeReturned || null,
        card_ref_number: settlement.cardRefNumber || null,
        upi_txn_id: settlement.upiTxnId || null,
        settled_at: settlement.settledAt || new Date().toISOString(),
        raw_data: settlement
      });
      if (error) {
        handleSupabaseTableError("settlements", "upsert", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("settlements", "upsert", err);
    }
  }

  try {
    await fetch("/api/settlements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settlement)
    });
  } catch (e) {
    // Ignore
  }
}

export async function deleteSettlementFromSupabase(orderId: string): Promise<void> {
  const existing = getLocalCache<Record<string, SettlementRecord>>(POS_CACHE_SETTLEMENTS, {});
  delete existing[orderId];
  setLocalCache(POS_CACHE_SETTLEMENTS, existing);

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("settlements")) {
    try {
      const { error } = await supabase.from("settlements").delete().eq("order_id", orderId);
      if (error) {
        handleSupabaseTableError("settlements", "delete", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("settlements", "delete", err);
    }
  }

  try {
    await fetch(`/api/settlements/${orderId}`, { method: "DELETE" });
  } catch (e) {
    // Ignore
  }
}

// ============================================================================
// 6. SHIFT CASH DRAWERS
// ============================================================================

export function subscribeToShiftDrawers(onDrawersChange: (drawers: ShiftCashDrawer[]) => void): Unsubscribe {
  const supabase = getSupabase();
  let isSubscribed = true;

  const cached = getLocalCache<ShiftCashDrawer[]>(POS_CACHE_DRAWERS, []);
  if (cached.length > 0) {
    onDrawersChange(cached);
  }

  const fetchDrawers = async () => {
    if (!supabase || missingTablesCache.has("shift_drawers")) {
      try {
        const res = await fetch("/api/shift-drawers");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && Array.isArray(data)) {
            setLocalCache(POS_CACHE_DRAWERS, data);
            onDrawersChange(data);
          }
        }
      } catch (e) {
        // Fallback
      }
      return;
    }

    try {
      const { data, error } = await supabase
        .from("shift_drawers")
        .select("*")
        .order("opened_at", { ascending: false });

      if (error) {
        handleSupabaseTableError("shift_drawers", "select", error);
        const res = await fetch("/api/shift-drawers");
        if (res.ok) {
          const apiData = await res.json();
          if (isSubscribed && Array.isArray(apiData)) {
            setLocalCache(POS_CACHE_DRAWERS, apiData);
            onDrawersChange(apiData);
          }
        }
        return;
      }

      if (isSubscribed && data) {
        const mapped: ShiftCashDrawer[] = data.map((d: any) => ({
          id: d.id,
          shiftDate: d.shift_date || d.shiftDate,
          cashierName: d.cashier_name || d.cashierName,
          openedAt: d.opened_at || d.openedAt,
          closedAt: d.closed_at || d.closedAt,
          openingFloat: Number(d.opening_float || d.openingFloat || 0),
          cashSales: Number(d.cash_sales || d.cashSales || 0),
          upiSales: Number(d.upi_sales || d.upiSales || 0),
          cardSales: Number(d.card_sales || d.cardSales || 0),
          cashDrops: Number(d.cash_drops || d.cashDrops || 0),
          expectedCashInDrawer: Number(d.expected_cash_in_drawer || d.expectedCashInDrawer || 0),
          actualCountedCash: d.actual_counted_cash !== null ? Number(d.actual_counted_cash) : undefined,
          cashDiscrepancy: d.cash_discrepancy !== null ? Number(d.cash_discrepancy) : undefined,
          notes: d.notes || "",
          status: d.status || "OPEN"
        }));
        setLocalCache(POS_CACHE_DRAWERS, mapped);
        onDrawersChange(mapped);
      }
    } catch (err) {
      handleSupabaseTableError("shift_drawers", "select", err);
    }
  };

  fetchDrawers();

  let channel: any = null;
  if (supabase && !missingTablesCache.has("shift_drawers")) {
    channel = supabase
      .channel("shift_drawers_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "shift_drawers" }, () => {
        fetchDrawers();
      })
      .subscribe();
  }

  const interval = setInterval(fetchDrawers, 6000);
  return () => {
    isSubscribed = false;
    clearInterval(interval);
    if (supabase && channel) {
      supabase.removeChannel(channel);
    }
  };
}

export async function saveShiftDrawerToSupabase(drawer: ShiftCashDrawer): Promise<void> {
  const existing = getLocalCache<ShiftCashDrawer[]>(POS_CACHE_DRAWERS, []);
  const idx = existing.findIndex(d => d.id === drawer.id);
  const updated = idx !== -1 ? existing.map(d => d.id === drawer.id ? drawer : d) : [drawer, ...existing];
  setLocalCache(POS_CACHE_DRAWERS, updated);

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("shift_drawers")) {
    try {
      const { error } = await supabase.from("shift_drawers").upsert({
        id: drawer.id,
        shift_date: drawer.shiftDate,
        cashier_name: drawer.cashierName,
        opened_at: drawer.openedAt,
        closed_at: drawer.closedAt || null,
        opening_float: drawer.openingFloat,
        cash_sales: drawer.cashSales,
        upi_sales: drawer.upiSales,
        card_sales: drawer.cardSales,
        cash_drops: drawer.cashDrops,
        expected_cash_in_drawer: drawer.expectedCashInDrawer,
        actual_counted_cash: drawer.actualCountedCash !== undefined ? drawer.actualCountedCash : null,
        cash_discrepancy: drawer.cashDiscrepancy !== undefined ? drawer.cashDiscrepancy : null,
        notes: drawer.notes || "",
        status: drawer.status || "OPEN",
        updated_at: new Date().toISOString()
      });
      if (error) {
        handleSupabaseTableError("shift_drawers", "upsert", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("shift_drawers", "upsert", err);
    }
  }

  try {
    await fetch("/api/shift-drawers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(drawer)
    });
  } catch (e) {
    // Ignore
  }
}

export async function deleteShiftDrawerFromSupabase(id: string): Promise<void> {
  const existing = getLocalCache<ShiftCashDrawer[]>(POS_CACHE_DRAWERS, []);
  setLocalCache(POS_CACHE_DRAWERS, existing.filter(d => d.id !== id));

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("shift_drawers")) {
    try {
      const { error } = await supabase.from("shift_drawers").delete().eq("id", id);
      if (error) {
        handleSupabaseTableError("shift_drawers", "delete", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("shift_drawers", "delete", err);
    }
  }

  try {
    await fetch(`/api/shift-drawers/${id}`, { method: "DELETE" });
  } catch (e) {
    // Ignore
  }
}

// ============================================================================
// 7. DATABASE CLEAR & RESET FOR SUPABASE
// ============================================================================

export async function clearAllDatabaseDataFromSupabase(): Promise<void> {
  clearAllLocalCaches();

  const supabase = getSupabase();
  if (supabase) {
    try {
      const ops = [];
      if (!missingTablesCache.has("menu_items")) ops.push(supabase.from("menu_items").delete().neq("id", "0"));
      if (!missingTablesCache.has("orders")) ops.push(supabase.from("orders").delete().neq("id", "0"));
      if (!missingTablesCache.has("table_bookings")) ops.push(supabase.from("table_bookings").delete().neq("id", "0"));
      if (!missingTablesCache.has("settlements")) ops.push(supabase.from("settlements").delete().neq("order_id", "0"));
      if (!missingTablesCache.has("shift_drawers")) ops.push(supabase.from("shift_drawers").delete().neq("id", "0"));

      if (ops.length > 0) {
        await Promise.allSettled(ops);
      }

      if (!missingTablesCache.has("restaurant_tables")) {
        await supabase
          .from("restaurant_tables")
          .update({
            status: "AVAILABLE",
            current_order_id: null,
            updated_at: new Date().toISOString()
          })
          .neq("id", "0");
      }
    } catch (err: any) {
      handleSupabaseTableError("all_tables", "clear", err);
    }
  }

  try {
    await fetch("/api/database/reset", { method: "POST" });
  } catch (e) {
    // Ignore
  }
}

export async function deleteAllMenuItemsFromSupabase(): Promise<void> {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.removeItem(POS_CACHE_MENU);
    }
  } catch {}

  const supabase = getSupabase();
  if (supabase && !missingTablesCache.has("menu_items")) {
    try {
      const { error } = await supabase.from("menu_items").delete().neq("id", "0");
      if (error) {
        handleSupabaseTableError("menu_items", "deleteAll", error);
      }
    } catch (err: any) {
      handleSupabaseTableError("menu_items", "deleteAll", err);
    }
  }

  try {
    await fetch("/api/menu", { method: "DELETE" });
  } catch (e) {
    // Ignore
  }
}

export async function clearAllOrdersFromDatabase(): Promise<void> {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.removeItem(POS_CACHE_ORDERS);
      localStorage.removeItem("pos_cache_orders_v2");
      localStorage.removeItem("my_customer_order_ids");
      localStorage.removeItem(POS_CACHE_SETTLEMENTS);
    }
  } catch {}

  const supabase = getSupabase();
  if (supabase) {
    try {
      const ops = [];
      if (!missingTablesCache.has("orders")) ops.push(supabase.from("orders").delete().neq("id", "0"));
      if (!missingTablesCache.has("order_items")) ops.push(supabase.from("order_items").delete().neq("id", "0"));
      if (!missingTablesCache.has("settlements")) ops.push(supabase.from("settlements").delete().neq("order_id", "0"));
      if (ops.length > 0) await Promise.allSettled(ops);

      if (!missingTablesCache.has("restaurant_tables")) {
        await supabase
          .from("restaurant_tables")
          .update({
            status: "AVAILABLE",
            current_order_id: null,
            updated_at: new Date().toISOString()
          })
          .neq("id", "0");
      }
    } catch (e) {
      // Ignore
    }
  }

  try {
    await fetch("/api/orders/reset", { method: "POST" });
  } catch (e) {
    // Ignore
  }
}

