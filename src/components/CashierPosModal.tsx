import React, { useState, useMemo, useEffect, useRef, FormEvent } from "react";
import { 
  X, CheckCircle2, Search, Printer, 
  Clock, ArrowRight, TrendingUp, AlertCircle, 
  Utensils, Calendar, QrCode, CreditCard, 
  Banknote, Split, Edit3, Trash2, Bell,
  Lock, RotateCcw, Plus, Minus, User,
  Store, ShoppingBag, ShieldCheck, Check,
  Sparkles, Smartphone, CheckCheck, Pause, ChefHat, Percent, XCircle
} from "lucide-react";
import { PlacedOrder } from "./EditOrderModal";
import { MenuItem, RestaurantTable, CashierProfile } from "../types";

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

export interface ManualOrderItem {
  id?: string;
  name: string;
  qty: number;
  price: number;
  originalPrice?: number;
  category?: string;
  notes?: string;
}

interface CashierPosModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PlacedOrder[];
  menuItems?: MenuItem[];
  tables?: RestaurantTable[];
  settlements?: Record<string, SettlementRecord>;
  cashierProfile?: CashierProfile;
  onCreateManualOrder?: (
    newOrder: PlacedOrder, 
    autoSettle?: boolean, 
    settlement?: SettlementRecord
  ) => void;
  onSettleOrder: (
    orderId: string, 
    settlement: SettlementRecord,
    updatedItems?: { name: string; qty: number; price: number; originalPrice?: number }[]
  ) => void;
  onGenerateBill: (order: PlacedOrder) => void;
  onUpdateTable?: (table: RestaurantTable) => void;
}

// Default menu catalog with images and descriptions
const DEFAULT_MENU_CATALOG = [
  {
    id: "dish-1",
    name: "Butter Chicken",
    category: "mains",
    categoryLabel: "Main Course",
    price: 480,
    description: "Tender boneless chicken in creamy velvety makhani gravy",
    image: "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=500&auto=format&fit=crop&q=80",
    isVeg: false,
    stock: 19,
    isAvailable: true,
  },
  {
    id: "dish-2",
    name: "Paneer Tikka",
    category: "starters",
    categoryLabel: "Starters",
    price: 340,
    description: "Clay oven roasted cottage cheese cubes with bell peppers",
    image: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=500&auto=format&fit=crop&q=80",
    isVeg: true,
    stock: 14,
    isAvailable: true,
  },
  {
    id: "dish-3",
    name: "Chicken Biriyani",
    category: "biriyani",
    categoryLabel: "Biriyani",
    price: 220,
    description: "Aromatic dum cooked basmati rice with whole roasted spices",
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=80",
    isVeg: false,
    stock: 28,
    isAvailable: true,
  },
  {
    id: "dish-4",
    name: "Dal Makhani",
    category: "mains",
    categoryLabel: "Main Course",
    price: 310,
    description: "Slow cooked overnight black lentils infused with white butter",
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=80",
    isVeg: true,
    stock: 35,
    isAvailable: true,
  },
  {
    id: "dish-5",
    name: "Garlic Naan",
    category: "breads",
    categoryLabel: "Breads",
    price: 85,
    description: "Fresh tandoori flatbread brushed with garlic and coriander",
    image: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&auto=format&fit=crop&q=80",
    isVeg: true,
    stock: 90,
    isAvailable: true,
  },
  {
    id: "dish-6",
    name: "Mango Lassi",
    category: "beverages",
    categoryLabel: "Beverages",
    price: 140,
    description: "Alphonso mango pulp blended with rich chilled curd",
    image: "https://images.unsplash.com/photo-1543353071-873f17a7a088?w=500&auto=format&fit=crop&q=80",
    isVeg: true,
    stock: 40,
    isAvailable: true,
  },
  {
    id: "dish-7",
    name: "Gulab Jamun (2 pcs)",
    category: "desserts",
    categoryLabel: "Desserts",
    price: 160,
    description: "Warm khoya milk dumplings soaked in saffron cardamom syrup",
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80",
    isVeg: true,
    stock: 22,
    isAvailable: true,
  },
  {
    id: "dish-8",
    name: "Tandoori Platter",
    category: "starters",
    categoryLabel: "Starters",
    price: 520,
    description: "Assorted chicken and lamb kebabs with mint dip",
    image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=80",
    isVeg: false,
    stock: 0,
    isAvailable: false,
  }
];

export default function CashierPosModal({
  isOpen,
  onClose,
  orders = [],
  menuItems = [],
  tables: propTables = [],
  settlements = {},
  cashierProfile,
  onCreateManualOrder,
  onSettleOrder,
  onGenerateBill,
  onUpdateTable
}: CashierPosModalProps) {
  // Navigation tabs: billing | history | tables | drawer
  const [mainView, setMainView] = useState<"billing" | "history" | "tables" | "drawer">("billing");

  // Queue search & status filter
  const [queueSearch, setQueueSearch] = useState("");
  const [queueFilter, setQueueFilter] = useState<"all" | "pending" | "settled">("all");
  const [deletedOrderIds, setDeletedOrderIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("tableos_deleted_order_ids");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const markOrderAsDeleted = (id: string) => {
    if (!id) return;
    setDeletedOrderIds((prev) => {
      const updated = Array.from(new Set([...prev, id]));
      try {
        localStorage.setItem("tableos_deleted_order_ids", JSON.stringify(updated));
      } catch {
        // ignore quota error
      }
      return updated;
    });
  };

  const [placedKitchenOrderIds, setPlacedKitchenOrderIds] = useState<string[]>([]);
  const [localSettledOrderIds, setLocalSettledOrderIds] = useState<string[]>([]);
  const [isPrepaidOnly, setIsPrepaidOnly] = useState<boolean>(false);

  // Active Selected Order in Billing
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [selectedTable, setSelectedTable] = useState<string>("Select Order or New Walk-in");
  const [selectedGuestName, setSelectedGuestName] = useState<string>("");
  const [selectedGuestsCount, setSelectedGuestsCount] = useState<string>("");

  // Center workspace: Menu category & search
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [menuSearch, setMenuSearch] = useState<string>("");
  const menuSearchRef = useRef<HTMLInputElement>(null);

  // Cart / Bill state
  const [cartItems, setCartItems] = useState<ManualOrderItem[]>([]);
  const [kitchenSpecialInstruction, setKitchenSpecialInstruction] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [appliedDiscountRate, setAppliedDiscountRate] = useState<number>(0);
  const [packagingFee, setPackagingFee] = useState<number>(0);

  // Modals state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<"upi" | "cash" | "card" | "split">("upi");
  const [cashTendered, setCashTendered] = useState<string>("");
  const [isManualWalkinModalOpen, setIsManualWalkinModalOpen] = useState(false);
  const [walkinType, setWalkinType] = useState<"dine-in" | "takeaway">("dine-in");
  const [walkinTable, setWalkinTable] = useState<string>("Table 04");
  const [walkinPickupTime, setWalkinPickupTime] = useState<string>("ASAP");
  const [walkinCustomer, setWalkinCustomer] = useState<string>("");

  // Manual Custom Dish / Custom Item Entry State
  const [isManualItemModalOpen, setIsManualItemModalOpen] = useState(false);
  const [manualItemName, setManualItemName] = useState("");
  const [manualItemPrice, setManualItemPrice] = useState("");
  const [manualItemQty, setManualItemQty] = useState(1);
  const [manualItemCategory, setManualItemCategory] = useState("mains");
  const [manualItemNotes, setManualItemNotes] = useState("");

  // Manager editable Cashier details
  const [activeCashier, setActiveCashier] = useState<{
    name: string;
    role: string;
    employeeId: string;
    shiftId: string;
    stationId: string;
    phone: string;
    email: string;
  }>({
    name: cashierProfile?.name || "Rahul Sharma",
    role: cashierProfile?.role || "Senior Cashier",
    employeeId: cashierProfile?.employeeId || "EMP-8021",
    shiftId: cashierProfile?.shift || "1084",
    stationId: cashierProfile?.stationId || "Station #01",
    phone: cashierProfile?.phone || "+91 98765 43210",
    email: cashierProfile?.email || "rahul.cashier@restoops.com",
  });

  const [isEditCashierModalOpen, setIsEditCashierModalOpen] = useState(false);
  const [editCashierForm, setEditCashierForm] = useState(activeCashier);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>("Cashier Terminal Active");
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimeoutRef = useRef<any>(null);

  const showToast = (msg: string, _type?: "success" | "error" | "info") => {
    setToastMessage(msg);
    setToastVisible(true);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 2500);
  };

  // Check if active selected bill is already settled
  const isSelectedOrderSettled = useMemo(() => {
    if (!selectedOrderId) return false;
    if (localSettledOrderIds.includes(selectedOrderId)) return true;
    if (settlements && (settlements[selectedOrderId] || (selectedOrderId.startsWith("ORD-") && settlements[selectedOrderId]))) return true;
    const found = orders?.find((o) => (o.orderNo === selectedOrderId || o.id === selectedOrderId || o.order_number === selectedOrderId));
    if (found) {
      if (settlements && (settlements[found.id] || (found.orderNo && settlements[found.orderNo]))) return true;
      const s = String(found.status).toLowerCase();
      return s === "delivered" || s === "settled" || s === "paid" || s === "completed";
    }
    return false;
  }, [selectedOrderId, localSettledOrderIds, settlements, orders]);

  // Keyboard Shortcuts (F1, F2, F3, Ctrl+K / Cmd+K, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        menuSearchRef.current?.focus();
      } else if (e.key === "F1") {
        e.preventDefault();
        setIsManualWalkinModalOpen(true);
      } else if (e.key === "F2") {
        e.preventDefault();
        if (isSelectedOrderSettled) {
          showToast("This bill is already settled and paid.");
          return;
        }
        if (cartItems.length > 0) setIsPaymentModalOpen(true);
      } else if (e.key === "F3") {
        e.preventDefault();
        setMainView("tables");
      } else if (e.key === "Escape") {
        if (isPaymentModalOpen) setIsPaymentModalOpen(false);
        if (isManualWalkinModalOpen) setIsManualWalkinModalOpen(false);
        if (isManualItemModalOpen) setIsManualItemModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPaymentModalOpen, isManualWalkinModalOpen, isManualItemModalOpen, cartItems, isSelectedOrderSettled]);

  // Merge backend menu items with default catalog
  const allDishes = useMemo(() => {
    if (menuItems && menuItems.length > 0) {
      return menuItems.map((item) => {
        const cat = (item.category || "Main Course").toLowerCase();
        let normalizedCat = "mains";
        if (cat.includes("start") || cat.includes("appet")) normalizedCat = "starters";
        else if (cat.includes("biry") || cat.includes("rice")) normalizedCat = "biriyani";
        else if (cat.includes("bread") || cat.includes("roti") || cat.includes("naan")) normalizedCat = "breads";
        else if (cat.includes("bev") || cat.includes("drink") || cat.includes("lassi")) normalizedCat = "beverages";
        else if (cat.includes("dess") || cat.includes("sweet")) normalizedCat = "desserts";

        return {
          id: item.id || `dish-${item.name}`,
          name: item.name,
          category: normalizedCat,
          categoryLabel: item.category || "Main Course",
          price: item.price,
          description: item.description || "Freshly crafted chef specialty",
          image: (item as any).image || "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=80",
          isVeg: (item as any).isVeg ?? (!item.name.toLowerCase().includes("chicken") && !item.name.toLowerCase().includes("mutton") && !item.name.toLowerCase().includes("fish")),
          stock: item.stockQuantity ?? 20,
          isAvailable: item.isAvailable ?? true,
        };
      });
    }
    return DEFAULT_MENU_CATALOG;
  }, [menuItems]);

  // Filtered dishes
  const filteredDishes = useMemo(() => {
    return allDishes.filter((dish) => {
      const matchesCategory = selectedCategory === "all" || dish.category === selectedCategory;
      const matchesSearch = menuSearch.trim() === "" || dish.name.toLowerCase().includes(menuSearch.toLowerCase()) || dish.description.toLowerCase().includes(menuSearch.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [allDishes, selectedCategory, menuSearch]);

  // Combined live placed orders with fallback demo orders
  const displayOrders: PlacedOrder[] = useMemo(() => {
    if (orders && orders.length > 0) return orders;
    return [
      {
        id: "ord-1048",
        orderNo: "ORD-1048",
        tableId: "Table 12",
        customerName: "Rahul Sharma",
        contactNumber: "+91 98765 43210",
        serviceType: "dine-in",
        status: "preparing",
        timestamp: "12:42 PM",
        details: {
          serviceType: "dine-in",
          tableNumber: "Table 12",
          customerName: "Rahul Sharma",
          contactNumber: "+91 98765 43210",
          paymentMethod: "counter",
        },
        items: [
          { name: "Butter Chicken", qty: 1, price: 480 },
          { name: "Garlic Naan", qty: 2, price: 85 },
          { name: "Mango Lassi", qty: 1, price: 140 },
        ],
        total: 767,
      },
      {
        id: "ord-1047",
        orderNo: "ORD-1047",
        tableId: "Table 04",
        customerName: "Vikram Patel",
        contactNumber: "+91 98765 12345",
        serviceType: "dine-in",
        status: "ready",
        timestamp: "12:35 PM",
        details: {
          serviceType: "dine-in",
          tableNumber: "Table 04",
          customerName: "Vikram Patel",
          contactNumber: "+91 98765 12345",
          paymentMethod: "counter",
        },
        items: [
          { name: "Paneer Tikka", qty: 1, price: 340 },
          { name: "Gulab Jamun (2 pcs)", qty: 1, price: 160 },
        ],
        total: 510,
      },
      {
        id: "ord-1046",
        orderNo: "ORD-1046",
        tableId: "Takeaway #09",
        customerName: "Ananya Roy",
        contactNumber: "+91 98222 33445",
        serviceType: "take-away",
        status: "delivered",
        paymentMethod: "upi",
        timestamp: "12:28 PM",
        details: {
          serviceType: "take-away",
          customerName: "Ananya Roy",
          contactNumber: "+91 98222 33445",
          paymentMethod: "upi",
        },
        items: [
          { name: "Paneer Tikka", qty: 1, price: 340 },
          { name: "Garlic Naan", qty: 2, price: 85 },
          { name: "Dal Makhani", qty: 1, price: 310 },
          { name: "Mango Lassi", qty: 1, price: 140 },
        ],
        total: 940,
      },
      {
        id: "ord-1045",
        orderNo: "ORD-1045",
        tableId: "Table 08",
        customerName: "Rohan Verma",
        contactNumber: "+91 99111 22334",
        serviceType: "dine-in",
        status: "in_kitchen",
        timestamp: "12:15 PM",
        details: {
          serviceType: "dine-in",
          tableNumber: "Table 08",
          customerName: "Rohan Verma",
          contactNumber: "+91 99111 22334",
          paymentMethod: "counter",
        },
        items: [
          { name: "Chicken Biriyani", qty: 2, price: 220 },
          { name: "Butter Chicken", qty: 1, price: 480 },
          { name: "Garlic Naan", qty: 4, price: 85 },
          { name: "Mango Lassi", qty: 2, price: 140 },
        ],
        total: 1420,
      },
      {
        id: "ord-1044",
        orderNo: "ORD-1044",
        tableId: "Bar Counter 02",
        customerName: "Walk-in Guest",
        serviceType: "take-away",
        status: "settled",
        paymentMethod: "cash",
        timestamp: "12:05 PM",
        details: {
          serviceType: "take-away",
          customerName: "Walk-in Guest",
          paymentMethod: "cash",
        },
        items: [
          { name: "Mango Lassi", qty: 1, price: 140 },
          { name: "Mineral Water", qty: 1, price: 40 },
        ],
        total: 180,
      },
    ];
  }, [orders]);

  // Valid non-deleted orders
  const validOrders = useMemo(() => {
    return displayOrders.filter((order) => {
      const orderNo = order.orderNo || order.order_number || order.id || "";
      return !deletedOrderIds.includes(orderNo) && !deletedOrderIds.includes(order.id);
    });
  }, [displayOrders, deletedOrderIds]);

  // Live vs Settled Counts
  const pendingCount = useMemo(() => {
    return validOrders.filter((order) => {
      const orderNo = order.orderNo || order.order_number || order.id || "";
      const s = String(order.status).toLowerCase();
      const isSettled = s === "delivered" || s === "settled" || s === "paid" || s === "completed" || localSettledOrderIds.includes(orderNo) || !!(settlements && settlements[orderNo]);
      return !isSettled;
    }).length;
  }, [validOrders, localSettledOrderIds, settlements]);

  const settledCount = useMemo(() => {
    return validOrders.filter((order) => {
      const orderNo = order.orderNo || order.order_number || order.id || "";
      const s = String(order.status).toLowerCase();
      return s === "delivered" || s === "settled" || s === "paid" || s === "completed" || localSettledOrderIds.includes(orderNo) || !!(settlements && settlements[orderNo]);
    }).length;
  }, [validOrders, localSettledOrderIds, settlements]);

  // Filtered Queue
  const filteredQueue = useMemo(() => {
    return validOrders.filter((order) => {
      const orderNo = order.orderNo || order.order_number || order.id || "";
      const statusLower = String(order.status).toLowerCase();
      const isSettled = statusLower === "delivered" || statusLower === "settled" || statusLower === "paid" || statusLower === "completed" || localSettledOrderIds.includes(orderNo) || !!(settlements && settlements[orderNo]);
      
      let matchesFilter = true;
      if (queueFilter === "pending") matchesFilter = !isSettled;
      else if (queueFilter === "settled") matchesFilter = isSettled;

      const name = order.customerName || "";
      const tbl = order.tableId || order.details?.tableNumber || "";
      const matchesSearch = queueSearch.trim() === "" || 
        orderNo.toLowerCase().includes(queueSearch.toLowerCase()) || 
        name.toLowerCase().includes(queueSearch.toLowerCase()) || 
        tbl.toLowerCase().includes(queueSearch.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [validOrders, queueFilter, queueSearch, localSettledOrderIds, settlements]);

  // Cart Calculations
  const subtotal = useMemo(() => {
    return cartItems.reduce((sum, it) => sum + it.price * it.qty, 0);
  }, [cartItems]);

  const discountAmount = useMemo(() => {
    return Math.round(subtotal * appliedDiscountRate);
  }, [subtotal, appliedDiscountRate]);

  const gstAmount = useMemo(() => {
    const taxable = Math.max(0, subtotal - discountAmount);
    return Number((taxable * 0.05).toFixed(2));
  }, [subtotal, discountAmount]);

  const grandTotal = useMemo(() => {
    if (subtotal === 0) return 0;
    const base = subtotal - discountAmount + gstAmount + packagingFee;
    return Math.round(base);
  }, [subtotal, discountAmount, gstAmount, packagingFee]);

  // Auto-sync selected bill or auto-select active queue item when POS terminal opens or live orders update
  useEffect(() => {
    if (!isOpen) return;

    if (!selectedOrderId && filteredQueue.length > 0) {
      const first = filteredQueue[0];
      const firstNo = first.orderNo || first.order_number || first.id || "ORD-1048";
      setSelectedOrderId(firstNo);
      const isTakeaway = first.serviceType === "take-away" || first.details?.serviceType === "take-away" || (first.tableId && first.tableId.toLowerCase().includes("takeaway"));
      const tableLabel = isTakeaway 
        ? (first.details?.pickupTime ? `Takeaway (${first.details.pickupTime})` : (first.tableId || "Takeaway"))
        : (first.tableId || first.details?.tableNumber || "Table 01");

      setSelectedTable(tableLabel);
      setSelectedGuestName(first.customerName || first.details?.customerName || (isTakeaway ? "Takeaway Guest" : "Dine-in Guest"));
      setSelectedGuestsCount(isTakeaway ? "Takeaway Order" : (first.details?.tableNumber || "Dine-in"));

      if (first.items && first.items.length > 0) {
        setCartItems(first.items.map((i) => ({
          name: i.name,
          price: i.price,
          qty: i.qty,
          notes: (i as any).notes || "",
        })));
      }
      return;
    }

    if (selectedOrderId) {
      const match = displayOrders.find(
        (o) => o.orderNo === selectedOrderId || o.order_number === selectedOrderId || o.id === selectedOrderId
      );
      if (match) {
        const matchItems = match.items || [];
        if (cartItems.length === 0 && matchItems.length > 0) {
          setCartItems(
            matchItems.map((i) => ({
              name: i.name,
              price: i.price,
              qty: i.qty,
              notes: (i as any).notes || "",
            }))
          );
        }
      }
    }
  }, [isOpen, displayOrders, selectedOrderId, filteredQueue]);

  // Select order from Queue
  const handleSelectQueueItem = (order: PlacedOrder) => {
    const orderNumber = order.orderNo || order.order_number || order.id || "ORD-1048";
    setSelectedOrderId(orderNumber);

    const isTakeaway = order.serviceType === "take-away" || order.details?.serviceType === "take-away" || (order.tableId && order.tableId.toLowerCase().includes("takeaway"));
    const tableLabel = isTakeaway 
      ? (order.details?.pickupTime ? `Takeaway (${order.details.pickupTime})` : (order.tableId || "Takeaway"))
      : (order.tableId || order.details?.tableNumber || "Table 01");

    setSelectedTable(tableLabel);
    setSelectedGuestName(order.customerName || order.details?.customerName || (isTakeaway ? "Takeaway Guest" : "Dine-in Guest"));
    setSelectedGuestsCount(isTakeaway ? "Takeaway Order" : (order.details?.tableNumber || "Dine-in"));

    if (order.items && order.items.length > 0) {
      setCartItems(order.items.map((i) => ({
        name: i.name,
        price: i.price,
        qty: i.qty,
        notes: (i as any).notes || "",
      })));
    } else {
      setCartItems([]);
    }
    showToast(`Loaded Order #${orderNumber}`);
  };

  // Cart Actions
  const handleAddToCart = (dishName: string, price: number) => {
    if (isSelectedOrderSettled) {
      showToast("Completed bill cannot be modified", "error");
      return;
    }
    setCartItems((prev) => {
      const existing = prev.find((i) => i.name === dishName);
      if (existing) {
        return prev.map((i) => (i.name === dishName ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { name: dishName, price, qty: 1 }];
    });
    showToast(`Added 1x ${dishName} (₹${price})`);
  };

  const handleUpdateQty = (dishName: string, delta: number) => {
    if (isSelectedOrderSettled) {
      showToast("Completed bill cannot be modified", "error");
      return;
    }
    setCartItems((prev) => {
      return prev
        .map((i) => {
          if (i.name === dishName) {
            const newQty = i.qty + delta;
            return newQty > 0 ? { ...i, qty: newQty } : null;
          }
          return i;
        })
        .filter(Boolean) as ManualOrderItem[];
    });
  };

  const handleRemoveDish = (dishName: string) => {
    if (isSelectedOrderSettled) {
      showToast("Completed bill cannot be modified", "error");
      return;
    }
    setCartItems((prev) => prev.filter((i) => i.name !== dishName));
    showToast(`Removed ${dishName}`);
  };

  const handleClearCart = () => {
    if (isSelectedOrderSettled) {
      showToast("Completed bill cannot be modified", "error");
      return;
    }
    setCartItems([]);
    showToast("Cleared all items from bill");
  };

  const handleDeleteActiveBill = () => {
    if (isSelectedOrderSettled) {
      showToast("Settled & completed bills cannot be deleted", "error");
      return;
    }
    const label = selectedOrderId ? `#${selectedOrderId}` : "Current Bill";
    if (selectedOrderId) {
      markOrderAsDeleted(selectedOrderId);
    }
    setCartItems([]);
    setSelectedOrderId("");
    setSelectedTable("Select Order or New Walk-in");
    setSelectedGuestName("");
    setSelectedGuestsCount("");
    setKitchenSpecialInstruction("");
    setPromoCode("");
    setAppliedDiscountRate(0);
    setPackagingFee(0);
    showToast(`Deleted Bill Ticket ${label}`);
  };

  const handleDeleteOrderCard = (orderNumber: string) => {
    const isSettled =
      localSettledOrderIds.includes(orderNumber) ||
      !!(settlements && settlements[orderNumber]) ||
      orders.some(
        (o) =>
          (o.orderNo === orderNumber || o.id === orderNumber || o.order_number === orderNumber) &&
          ["delivered", "settled", "paid", "completed"].includes(String(o.status).toLowerCase())
      );

    if (isSettled) {
      showToast("Settled & completed bills cannot be deleted", "error");
      return;
    }

    markOrderAsDeleted(orderNumber);
    if (selectedOrderId === orderNumber) {
      setCartItems([]);
      setSelectedOrderId("");
      setSelectedTable("Select Order or New Walk-in");
      setSelectedGuestName("");
      setSelectedGuestsCount("");
      setKitchenSpecialInstruction("");
      setPromoCode("");
      setAppliedDiscountRate(0);
      setPackagingFee(0);
    }
    showToast(`Deleted Bill Ticket #${orderNumber}`);
  };

  const handleApplyPromo = () => {
    if (promoCode.trim().toUpperCase() === "FESTIVE10" || promoCode.trim().toUpperCase() === "TABLEOS10") {
      setAppliedDiscountRate(0.10);
      showToast(`${promoCode.toUpperCase()} applied (-10% Discount)`);
    } else if (promoCode.trim().toUpperCase() === "FLAT20") {
      setAppliedDiscountRate(0.20);
      showToast("FLAT20 coupon applied (-20% Discount)");
    } else {
      showToast("Invalid or expired promo code");
    }
  };

  const isOrderSentToKitchen = useMemo(() => {
    if (!selectedOrderId) return false;
    if (placedKitchenOrderIds.includes(selectedOrderId)) return true;
    const match = orders.find((o) => o.orderNo === selectedOrderId || o.id === selectedOrderId);
    if (match && match.status !== "draft" && match.status !== "created") return true;
    return false;
  }, [selectedOrderId, placedKitchenOrderIds, orders]);

  const handlePlaceOrderToKitchen = () => {
    if (cartItems.length === 0) {
      showToast("Please add items to bill before sending to kitchen", "error");
      return;
    }
    const orderNo = selectedOrderId || `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!selectedOrderId) {
      setSelectedOrderId(orderNo);
    }

    setPlacedKitchenOrderIds((prev) => Array.from(new Set([...prev, orderNo, selectedOrderId].filter(Boolean))));

    const guestLabel = selectedGuestName || "Walk-in Guest";
    const updatedOrder: PlacedOrder = {
      id: orderNo,
      orderNo: orderNo,
      customerName: guestLabel,
      tableId: selectedTable,
      serviceType: selectedTable.toLowerCase().includes("takeaway") ? "take-away" : "dine-in",
      status: "Being Prepared",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      details: {
        serviceType: selectedTable.toLowerCase().includes("takeaway") ? "take-away" : "dine-in",
        tableNumber: selectedTable,
        customerName: guestLabel,
        paymentMethod: "counter",
        kitchenNote: kitchenSpecialInstruction,
      },
      items: cartItems.map((i) => ({ name: i.name, qty: i.qty, price: i.price, notes: i.notes })),
      total: grandTotal,
    };

    if (onCreateManualOrder) {
      onCreateManualOrder(updatedOrder);
    }

    showToast(`Order #${orderNo} placed & synced! Proceeding to Payment Settlement...`, "success");
    setIsPaymentModalOpen(true);
  };

  // Complete Settlement
  const handleCompleteCheckout = () => {
    if (cartItems.length === 0) {
      showToast("Please add items to order before settling");
      return;
    }

    const orderIdToSettle = selectedOrderId || `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const record: SettlementRecord = {
      orderId: orderIdToSettle,
      customerName: selectedGuestName || "Walk-in Guest",
      tableNumber: selectedTable,
      serviceType: selectedTable.toLowerCase().includes("takeaway") ? "take-away" : "dine-in",
      subtotal,
      discountType: appliedDiscountRate > 0 ? "percent" : "none",
      discountValue: appliedDiscountRate * 100,
      discountAmount,
      taxableAmount: subtotal - discountAmount,
      isGstEnabled: true,
      gstRatePercent: 5,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      serviceCharge: 0,
      packagingCharge: packagingFee,
      deliveryCharge: 0,
      netPayable: grandTotal,
      paymentMethod: paymentType === "cash" ? "cash" : paymentType === "card" ? "card" : "upi",
      settledAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    onSettleOrder(orderIdToSettle, record, cartItems);
    setLocalSettledOrderIds((prev) => Array.from(new Set([...prev, orderIdToSettle, selectedOrderId].filter(Boolean))));
    setIsPaymentModalOpen(false);

    // Auto-generate & show full viewable Tax Invoice receipt
    const invoiceOrder: PlacedOrder = {
      id: orderIdToSettle,
      orderNo: orderIdToSettle,
      customerName: record.customerName,
      tableId: selectedTable,
      serviceType: record.serviceType,
      status: "Delivered",
      timestamp: record.settledAt,
      details: {
        serviceType: record.serviceType,
        tableNumber: selectedTable,
        customerName: record.customerName,
        paymentMethod: record.paymentMethod === "cash" ? "counter" : "scanner",
      },
      items: cartItems.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
      total: grandTotal,
      discountAmount,
      isGstEnabled: true,
      gstRatePercent: 5,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      packagingCharge: packagingFee,
    };
    onGenerateBill(invoiceOrder);

    // Reset workspace to fresh empty bill
    setCartItems([]);
    setSelectedOrderId("");
    setSelectedTable("New Walk-in");
    setSelectedGuestName("");
    setSelectedGuestsCount("");
    setKitchenSpecialInstruction("");
    setPromoCode("");
    setAppliedDiscountRate(0);
    setPackagingFee(0);

    showToast(`Payment settled! Tax Invoice #${orderIdToSettle} generated & displayed. Opened new empty bill.`, "success");
  };

  // Manual Walk-in Order creation
  const handleConfirmManualWalkin = () => {
    const generatedOrderNo = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const effectiveTableOrTime = walkinType === "dine-in" ? walkinTable : `Takeaway (${walkinPickupTime})`;
    const guestLabel = walkinCustomer.trim() 
      ? walkinCustomer.trim() 
      : (walkinType === "dine-in" ? `Walk-in Guest (${walkinTable})` : `Takeaway (${walkinPickupTime})`);

    const newOrder: PlacedOrder = {
      id: generatedOrderNo,
      orderNo: generatedOrderNo,
      customerName: guestLabel,
      tableId: walkinType === "dine-in" ? walkinTable : `Takeaway (${walkinPickupTime})`,
      serviceType: walkinType === "dine-in" ? "dine-in" : "take-away",
      status: "draft",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      details: {
        serviceType: walkinType === "dine-in" ? "dine-in" : "take-away",
        tableNumber: walkinType === "dine-in" ? walkinTable : undefined,
        pickupTime: walkinType === "takeaway" ? walkinPickupTime : undefined,
        customerName: guestLabel,
        paymentMethod: "counter",
      },
      items: [],
      total: 0,
    };

    if (onCreateManualOrder) {
      onCreateManualOrder(newOrder);
    }
    setSelectedOrderId(generatedOrderNo);
    setSelectedTable(effectiveTableOrTime);
    setSelectedGuestName(guestLabel);
    setSelectedGuestsCount(walkinType === "dine-in" ? "Dine-in" : "Takeaway");
    setCartItems([]);
    setKitchenSpecialInstruction("");
    setPromoCode("");
    setAppliedDiscountRate(0);
    setPackagingFee(walkinType === "takeaway" ? 20.00 : 0);
    setIsManualWalkinModalOpen(false);
    setWalkinCustomer("");
    showToast(`Created new Walk-in ticket #${generatedOrderNo} (${effectiveTableOrTime})`);
  };

  // Add custom manual dish / item directly to current active bill
  const handleAddCustomManualItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!manualItemName.trim()) {
      showToast("Please enter item/dish name");
      return;
    }
    const price = Number(manualItemPrice) || 0;
    if (price < 0) {
      showToast("Invalid item price");
      return;
    }
    const qty = Number(manualItemQty) || 1;
    const newItem: ManualOrderItem = {
      name: manualItemName.trim(),
      price,
      qty,
      category: manualItemCategory,
      notes: manualItemNotes.trim(),
    };
    setCartItems((prev) => [...prev, newItem]);
    showToast(`Added "${manualItemName.trim()}" (₹${price}) to current bill`);
    setManualItemName("");
    setManualItemPrice("");
    setManualItemQty(1);
    setManualItemNotes("");
    setIsManualItemModalOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#faf9f6] text-[#1b1c19] flex select-none overflow-hidden font-sans" id="cashier-pos-system-root">
      
      {/* Toast Notification */}
      <div 
        className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#30312e] text-[#f2f1ec] shadow-2xl transition-all duration-300 pointer-events-none ${
          toastVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
        id="pos-toast"
      >
        <CheckCircle2 className="w-5 h-5 text-[#ffddbb] shrink-0" />
        <span className="text-xs font-semibold">{toastMessage}</span>
      </div>

      {/* LEFT SIDEBAR IS REMOVED IN FAVOR OF THE AIRY TOP NAVIGATION BAR */}

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#faf9f6]">
        
        {/* TOP HEADER BAR: AIRY, CLEAN, SPACIOUS */}
        <header className="h-20 bg-white border-b border-[#e8e6e1] sticky top-0 z-40 px-8 flex items-center justify-between shadow-xs shrink-0">
          {/* Brand & Station context */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#e05a47] flex items-center justify-center text-white shadow-sm shadow-[#e05a47]/30">
                <Utensils className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Navigation Tabs (Pill style, simplified & spacious) */}
          <nav className="flex items-center bg-[#f4f3f0] p-1.5 rounded-2xl border border-[#e8e6e1]/60 gap-1.5" id="pos-top-nav">
            <button
              type="button"
              onClick={() => setMainView("billing")}
              className={`px-5 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all flex items-center gap-2 cursor-pointer ${
                mainView === "billing"
                  ? "bg-white text-[#1f2220] shadow-xs border border-[#e8e6e1]/40"
                  : "text-[#6b7280] hover:text-[#1f2220] hover:bg-white/60"
              }`}
              id="nav-tab-billing"
            >
              <Store className="w-4 h-4 text-[#e05a47]" />
              <span>Active Billing</span>
            </button>
            <button
              type="button"
              onClick={() => setMainView("tables")}
              className={`px-5 py-2 rounded-xl text-xs font-medium transition-all flex items-center gap-2 cursor-pointer ${
                mainView === "tables"
                  ? "bg-white text-[#1f2220] shadow-xs border border-[#e8e6e1]/40 font-semibold"
                  : "text-[#6b7280] hover:text-[#1f2220] hover:bg-white/60"
              }`}
              id="nav-tab-tables"
            >
              <Utensils className="w-4 h-4" />
              <span>Tables (18)</span>
            </button>
            <button
              type="button"
              onClick={() => setMainView("history")}
              className={`px-5 py-2 rounded-xl text-xs font-medium transition-all flex items-center gap-2 cursor-pointer ${
                mainView === "history"
                  ? "bg-white text-[#1f2220] shadow-xs border border-[#e8e6e1]/40 font-semibold"
                  : "text-[#6b7280] hover:text-[#1f2220] hover:bg-white/60"
              }`}
              id="nav-tab-history"
            >
              <Calendar className="w-4 h-4" />
              <span>Order History</span>
            </button>
          </nav>

          {/* Quick Actions & User */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsManualWalkinModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#e05a47] hover:bg-[#d14b38] text-white text-xs font-semibold shadow-sm shadow-[#e05a47]/20 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Walk-in Bill</span>
            </button>
            
            <div className="h-8 w-px bg-[#e8e6e1] mx-1"></div>
            
            <button
              type="button"
              onClick={() => {
                setEditCashierForm(activeCashier);
                setIsEditCashierModalOpen(true);
              }}
              className="flex items-center gap-3 pl-1 p-1.5 rounded-2xl hover:bg-[#f4f3f0] transition-colors cursor-pointer text-left group"
              title="Manager: Click to Edit Cashier Details"
            >
              <div className="w-9 h-9 rounded-xl bg-[#f4f3f0] group-hover:bg-[#e8e6e1] text-[#1f2220] flex items-center justify-center font-bold text-xs border border-[#e8e6e1]">
                {activeCashier.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden xl:block">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-[#1f2220] leading-tight">{activeCashier.name}</p>
                  <Edit3 className="w-3 h-3 text-[#6b7280] group-hover:text-[#e05a47]" />
                </div>
                <p className="text-[11px] text-[#6b7280]">{activeCashier.role} • {activeCashier.stationId}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="ml-2 w-9 h-9 rounded-xl bg-[#fee2e2]/60 hover:bg-[#fee2e2] text-[#ba1a1a] flex items-center justify-center transition-colors cursor-pointer"
              title="Exit POS"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[#faf9f6]">
          
          {/* ==================== VIEW 1: LIVE BILLING (THREE-PANEL POS) ==================== */}
          {mainView === "billing" && (
            <div className="flex-1 flex overflow-hidden" id="view-billing">
              <div className="flex-1 grid grid-cols-12 p-6 xl:p-8 gap-6 xl:gap-8 max-w-[1920px] w-full mx-auto h-full overflow-hidden">
                
                {/* PANEL A: ORDER QUEUE (LEFT: 3 COLS) */}
                <section className="col-span-12 lg:col-span-3 bg-white rounded-3xl border border-[#e8e6e1] p-6 flex flex-col gap-5 shadow-xs overflow-hidden" id="queue-panel">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-bold text-lg text-[#1f2220] tracking-tight">Active Orders</h2>
                      <p className="text-xs text-[#6b7280]">{pendingCount} running bills</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#e05a47]/10 text-[#e05a47] text-xs font-bold font-mono">
                      {filteredQueue.length} {queueFilter === "settled" ? "Settled" : queueFilter === "pending" ? "Live" : "Total"}
                    </span>
                  </div>

                  {/* Order Queue Search */}
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7280]" />
                    <input
                      type="text"
                      value={queueSearch}
                      onChange={(e) => setQueueSearch(e.target.value)}
                      placeholder="Search order or table..."
                      className="w-full bg-[#f4f3f0] rounded-2xl pl-10 pr-4 py-2.5 text-xs text-[#1f2220] border-0 focus:ring-2 focus:ring-[#e05a47]/20 placeholder:text-[#6b7280]/80 transition-all outline-none"
                    />
                  </div>

                  {/* Queue Filter Segmented Tabs */}
                  <div className="grid grid-cols-3 bg-[#f4f3f0] p-1 rounded-xl text-xs font-medium text-center">
                    <button
                      type="button"
                      onClick={() => setQueueFilter("all")}
                      className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                        queueFilter === "all" ? "bg-white text-[#1f2220] shadow-xs font-bold" : "text-[#6b7280] hover:text-[#1f2220]"
                      }`}
                    >
                      All ({validOrders.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setQueueFilter("pending")}
                      className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                        queueFilter === "pending" ? "bg-white text-[#1f2220] shadow-xs font-bold" : "text-[#6b7280] hover:text-[#1f2220]"
                      }`}
                    >
                      Live ({pendingCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setQueueFilter("settled")}
                      className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                        queueFilter === "settled" ? "bg-white text-[#1f2220] shadow-xs font-bold" : "text-[#6b7280] hover:text-[#1f2220]"
                      }`}
                    >
                      Settled ({settledCount})
                    </button>
                  </div>

                  {/* Live Order Cards List */}
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1 -mr-1" id="queue-list">
                    {filteredQueue.map((order, idx) => {
                      const orderNumber = order.orderNo || order.order_number || order.id || `ORD-${1048 - idx}`;
                      const isSelected = selectedOrderId === orderNumber || (idx === 0 && !selectedOrderId);
                      const s = String(order.status).toLowerCase();
                      const isSettled = s === "delivered" || s === "settled" || s === "paid" || s === "completed" || localSettledOrderIds.includes(orderNumber) || !!(settlements && settlements[orderNumber]);
                      const isReady = s === "ready";

                      return (
                        <div
                          key={order.id || idx}
                          onClick={() => handleSelectQueueItem(order)}
                          className={`p-4 rounded-2xl transition-all cursor-pointer ${
                            isSelected
                              ? "border-2 border-[#e05a47] bg-[#e05a47]/5 shadow-xs"
                              : "border border-[#e8e6e1] bg-[#f4f3f0]/40 hover:bg-[#f4f3f0] hover:border-[#e8e6e1]"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-mono font-bold text-xs text-[#1f2220]">
                              #{orderNumber}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                isSettled
                                  ? "bg-[#e8f5ee] text-[#2c694e] border border-[#2c694e]/20"
                                  : isReady
                                  ? "bg-[#e8f5ee] text-[#2c694e]"
                                  : isSelected
                                  ? "bg-[#e05a47] text-white"
                                  : "bg-[#fbf3ec] text-[#7b542b]"
                              }`}
                            >
                              {isSettled ? "Completed" : isReady ? "Kitchen Ready" : isSelected ? "Active Billing" : "KOT Active"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <p className="font-bold text-[#1f2220]">
                              {order.serviceType === "take-away" || order.details?.serviceType === "take-away" || (order.tableId && order.tableId.toLowerCase().includes("takeaway"))
                                ? (order.details?.pickupTime ? `Takeaway (${order.details.pickupTime})` : (order.tableId || "Takeaway"))
                                : (order.tableId || order.details?.tableNumber || "Table 01")}
                            </p>
                            <span className="font-mono font-bold text-[#1f2220]">₹{(order.total || 0).toFixed(2)}</span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] mt-1.5 gap-1.5">
                            <span className="text-[#6b7280] font-medium">{order.items?.length || 0} items</span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-200/90 truncate max-w-[130px] shadow-2xs" title={order.customerName || "Walk-in Guest"}>
                              👤 {order.customerName || "Walk-in Guest"}
                            </span>
                            <span className="font-mono text-[#6b7280]">{order.timestamp || ""}</span>
                          </div>

                          <div className="flex items-center justify-end gap-1.5 mt-2.5 pt-2 border-t border-[#e8e6e1]/60">
                            {isSettled ? (
                              <span className="px-2.5 py-1 rounded-lg bg-[#e8f5ee] text-[#2c694e] text-[10px] font-bold border border-[#2c694e]/20 flex items-center gap-1 shadow-2xs">
                                <CheckCircle2 className="w-3 h-3 text-[#2c694e]" />
                                <span>Settled & Locked</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteOrderCard(orderNumber);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#fee2e2]/60 hover:bg-[#fee2e2] text-[10px] font-semibold text-[#ba1a1a] border border-[#fee2e2] flex items-center gap-1 cursor-pointer transition-colors"
                                title="Delete Bill"
                              >
                                <Trash2 className="w-3 h-3 text-[#ba1a1a]" />
                                <span>Delete</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectQueueItem(order);
                                setIsPaymentModalOpen(true);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-colors shadow-xs ${
                                isSettled
                                  ? "bg-[#e8f5ee] hover:bg-[#d8efe2] text-[#2c694e] border border-[#2c694e]/30 cursor-pointer"
                                  : "bg-[#e05a47] hover:bg-[#d14b38] text-white cursor-pointer"
                              }`}
                            >
                              {isSettled ? <CheckCircle2 className="w-3 h-3 text-[#2c694e]" /> : <Banknote className="w-3 h-3" />}
                              <span>{isSettled ? "View Invoice" : "Settle"}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* PANEL B: CENTER WORKSPACE - SEARCH, CATEGORIES & FOOD MENU (5 COLS) */}
                <section className="col-span-12 lg:col-span-5 flex flex-col gap-5 overflow-hidden" id="menu-panel">
                  {/* Dish Search & Categories */}
                  <div className="flex flex-col gap-3">
                    <div className="relative">
                      <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[#6b7280]" />
                      <input
                        ref={menuSearchRef}
                        type="text"
                        value={menuSearch}
                        onChange={(e) => setMenuSearch(e.target.value)}
                        placeholder="Search menu items, starters, mains, beverages..."
                        className="w-full bg-white rounded-2xl pl-12 pr-12 py-3 text-sm text-[#1f2220] border border-[#e8e6e1] focus:ring-2 focus:ring-[#e05a47]/20 focus:border-[#e05a47] shadow-xs placeholder:text-[#6b7280]/80 transition-all outline-none"
                        id="menu-search-input"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#6b7280] bg-[#f4f3f0] px-2 py-0.5 rounded-md border border-[#e8e6e1]">
                        ⌘K
                      </span>
                    </div>

                    {/* Category Pills & Manual Item Button */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1" id="category-bar">
                      <button
                        type="button"
                        onClick={() => setIsManualItemModalOpen(true)}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2c694e] text-white hover:bg-[#23533e] whitespace-nowrap transition-all flex items-center gap-1.5 shadow-xs shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Custom Item</span>
                      </button>
                      {[
                        { id: "all", label: `All Items (${allDishes.length})` },
                        { id: "starters", label: "Starters (14)" },
                        { id: "mains", label: "Main Course (22)" },
                        { id: "biriyani", label: "Biriyani (8)" },
                        { id: "breads", label: "Breads (6)" },
                        { id: "beverages", label: "Beverages (10)" },
                        { id: "desserts", label: "Desserts (8)" },
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                            selectedCategory === cat.id
                              ? "bg-[#e05a47] text-white shadow-xs"
                              : "bg-white text-[#6b7280] hover:text-[#1f2220] hover:bg-[#f4f3f0] border border-[#e8e6e1]"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Food Items Grid with appetizing image previews */}
                  <div className="flex-1 overflow-y-auto grid grid-cols-2 xl:grid-cols-3 gap-4 pr-1 -mr-1" id="menu-grid">
                    {filteredDishes.map((dish) => (
                      <div
                        key={dish.id}
                        className={`bg-white rounded-2xl p-3.5 border border-[#e8e6e1] hover:border-[#e05a47]/40 hover:shadow-md transition-all flex flex-col justify-between group ${
                          !dish.isAvailable ? "opacity-60" : ""
                        }`}
                      >
                        <div>
                          <div className="relative w-full h-28 rounded-xl overflow-hidden mb-3 bg-[#f4f3f0]">
                            <img
                              src={dish.image || "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=500&auto=format&fit=crop&q=80"}
                              alt={dish.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              referrerPolicy="no-referrer"
                            />
                            <span className="absolute top-2 left-2 flex items-center justify-center w-5 h-5 rounded-md bg-white/90 backdrop-blur-xs border border-white/60 shadow-xs">
                              <span className={`w-2.5 h-2.5 rounded-full ${dish.isVeg ? "bg-[#2c694e]" : "bg-[#ba1a1a]"}`}></span>
                            </span>
                            <span className={`absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              dish.isAvailable ? "bg-white/95 text-[#1f2220] shadow-xs border border-white/80" : "bg-red-500 text-white"
                            }`}>
                              {dish.isAvailable ? `Stock: ${dish.stock ?? 20} Qty` : "Sold Out"}
                            </span>
                          </div>

                          <h3 className="font-bold text-sm text-[#1f2220] group-hover:text-[#e05a47] transition-colors leading-snug">
                            {dish.name}
                          </h3>
                          <p className="text-xs text-[#6b7280] line-clamp-2 mt-1 leading-relaxed">
                            {dish.description}
                          </p>

                          <div className="flex items-center justify-between text-[11px] font-medium mt-2 pt-1 border-t border-[#f4f3f0]">
                            <span className="text-[#6b7280]">Available Stock:</span>
                            <span className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] ${
                              (dish.stock ?? 20) > 10 ? "bg-[#e8f5ee] text-[#2c694e]" : (dish.stock ?? 20) > 0 ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-700"
                            }`}>
                              {dish.stock ?? 20} Qty
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#f4f3f0]">
                          <span className="font-mono font-bold text-base text-[#1f2220]">
                            ₹{dish.price}
                          </span>
                          {dish.isAvailable ? (
                            <button
                              type="button"
                              onClick={() => handleAddToCart(dish.name, dish.price)}
                              className="px-3 py-1.5 rounded-xl bg-[#e05a47] hover:bg-[#d14b38] text-white text-xs font-semibold shadow-xs active:scale-95 flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </button>
                          ) : (
                            <span className="text-xs text-[#ba1a1a] font-bold">Unavailable</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* PANEL C: CURRENT ORDER BILL & LIVE CART (RIGHT: 4 COLS) */}
                <section className="col-span-12 lg:col-span-4 bg-white rounded-3xl border border-[#e8e6e1] p-6 flex flex-col justify-between shadow-xs overflow-hidden" id="cart-panel">
                  <div className="flex flex-col gap-4 overflow-hidden">
                    {/* Cart Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-[#e8e6e1]">
                      <div>
                        <h2 className="font-bold text-lg text-[#1f2220] tracking-tight">
                          {selectedOrderId ? `Current Bill #${selectedOrderId}` : "Current Bill"}
                        </h2>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleDeleteActiveBill}
                          disabled={isSelectedOrderSettled}
                          className={`text-xs px-2.5 py-1.5 rounded-xl transition-colors font-semibold flex items-center gap-1 border ${
                            isSelectedOrderSettled
                              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                              : "text-[#ba1a1a] bg-[#fee2e2]/60 hover:bg-[#fee2e2] border-[#fee2e2] cursor-pointer"
                          }`}
                          title={isSelectedOrderSettled ? "Settled bills cannot be deleted" : "Delete entire bill ticket"}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleClearCart}
                          disabled={isSelectedOrderSettled}
                          className={`text-xs px-2.5 py-1.5 rounded-xl transition-colors font-medium flex items-center gap-1 border ${
                            isSelectedOrderSettled
                              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                              : "text-[#6b7280] hover:bg-[#f4f3f0] border-[#e8e6e1] cursor-pointer"
                          }`}
                          title={isSelectedOrderSettled ? "Completed bills cannot be modified" : "Clear items from bill"}
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Clear</span>
                        </button>
                      </div>
                    </div>

                    {/* Cart Items Scrollable Container */}
                    <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto pr-1 -mr-1" id="order-items-container">
                      {cartItems.length === 0 ? (
                        <div className="text-center py-6 px-3 border border-dashed border-[#e8e6e1] rounded-2xl bg-[#f4f3f0]/40">
                          <p className="text-xs font-bold text-[#1f2220] mb-0.5">
                            {selectedOrderId ? "No items in this bill." : "Current bill is empty"}
                          </p>
                          <p className="text-[11px] text-[#6b7280]">
                            {selectedOrderId 
                              ? "Select dishes from the menu to add to this order." 
                              : "Pick an order from the queue or click New Walk-in Bill."}
                          </p>
                        </div>
                      ) : (
                        cartItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-3 rounded-2xl bg-[#f4f3f0]/50 border border-[#e8e6e1]/40"
                          >
                            <div className="flex-1 pr-2 min-w-0">
                              <p className="text-xs font-bold text-[#1f2220] truncate">{item.name}</p>
                              <p className="text-[11px] text-[#6b7280]">{item.notes || `₹${item.price} each`}</p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <div className="flex items-center bg-white rounded-xl border border-[#e8e6e1] overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQty(item.name, -1)}
                                  disabled={isSelectedOrderSettled}
                                  className={`w-7 h-7 flex items-center justify-center text-[#1f2220] text-xs font-bold transition-colors ${
                                    isSelectedOrderSettled ? "opacity-40 cursor-not-allowed" : "hover:bg-[#f4f3f0] cursor-pointer"
                                  }`}
                                >
                                  -
                                </button>
                                <span className="w-6 text-center text-xs font-bold font-mono item-qty">{item.qty}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQty(item.name, 1)}
                                  disabled={isSelectedOrderSettled}
                                  className={`w-7 h-7 flex items-center justify-center text-[#1f2220] text-xs font-bold transition-colors ${
                                    isSelectedOrderSettled ? "opacity-40 cursor-not-allowed" : "hover:bg-[#f4f3f0] cursor-pointer"
                                  }`}
                                >
                                  +
                                </button>
                              </div>
                              <span className="text-xs font-bold font-mono text-[#1f2220] w-14 text-right item-total">
                                ₹{(item.price * item.qty).toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveDish(item.name)}
                                disabled={isSelectedOrderSettled}
                                className={`transition-colors ${
                                  isSelectedOrderSettled
                                    ? "text-[#6b7280]/40 cursor-not-allowed"
                                    : "text-[#6b7280] hover:text-[#ba1a1a] cursor-pointer"
                                }`}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}

                      {/* Complimentary Mint Chutney */}
                      {cartItems.length > 0 && (
                        <div className="flex items-center justify-between p-2.5 rounded-2xl bg-[#f4f3f0]/30 border border-dashed border-[#e8e6e1]">
                          <div className="flex-1 pr-2 min-w-0">
                            <p className="text-xs font-semibold text-[#2c694e] truncate">Mint Chutney &amp; Onion (Complimentary)</p>
                            <p className="text-[10px] text-[#6b7280] font-mono">1x Table Freebie</p>
                          </div>
                          <span className="text-xs font-bold text-[#2c694e] font-mono">₹0.00</span>
                        </div>
                      )}
                    </div>

                    {/* Discount Percentage Section */}
                    <div className="p-3 bg-[#f4f3f0]/70 rounded-2xl border border-[#e8e6e1] space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#1f2220] flex items-center gap-1.5">
                          <Percent className="w-3.5 h-3.5 text-[#e05a47]" />
                          <span>Discount Percentage</span>
                        </label>
                        <span className="text-xs font-bold text-[#2c694e] font-mono">
                          {(appliedDiscountRate * 100).toFixed(0)}% OFF
                        </span>
                      </div>

                      {/* Preset Discount Buttons */}
                      <div className="grid grid-cols-6 gap-1">
                        {[0, 5, 10, 15, 20, 50].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            disabled={isSelectedOrderSettled}
                            onClick={() => {
                              if (isSelectedOrderSettled) {
                                showToast("Completed bill cannot be modified", "error");
                                return;
                              }
                              setAppliedDiscountRate(pct / 100);
                              if (pct > 0) {
                                showToast(`Applied ${pct}% Discount`);
                              } else {
                                showToast(`Discount removed`);
                              }
                            }}
                            className={`py-1 rounded-lg text-[10px] font-bold transition-all border ${
                              isSelectedOrderSettled
                                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                                : appliedDiscountRate === pct / 100
                                ? "bg-[#2c694e] text-white border-[#2c694e] shadow-2xs cursor-pointer"
                                : "bg-white text-[#1f2220] border-[#e8e6e1] hover:bg-[#e8e6e1] cursor-pointer"
                            }`}
                          >
                            {pct === 0 ? "0%" : `${pct}%`}
                          </button>
                        ))}
                      </div>

                      {/* Custom % Input */}
                      <div className="flex items-center gap-2 pt-0.5">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            disabled={isSelectedOrderSettled}
                            placeholder="Custom %"
                            value={appliedDiscountRate > 0 ? (appliedDiscountRate * 100).toString() : ""}
                            onChange={(e) => {
                              if (isSelectedOrderSettled) return;
                              const raw = parseFloat(e.target.value);
                              if (isNaN(raw) || raw <= 0) {
                                setAppliedDiscountRate(0);
                              } else {
                                const val = Math.min(100, Math.max(0, raw));
                                setAppliedDiscountRate(val / 100);
                              }
                            }}
                            className={`w-full pl-3 pr-7 py-1 rounded-xl bg-white border border-[#e8e6e1] text-xs font-mono text-[#1f2220] outline-none focus:border-[#e05a47] ${
                              isSelectedOrderSettled ? "bg-slate-100 cursor-not-allowed opacity-60" : ""
                            }`}
                          />
                          <span className="absolute right-2.5 top-1 text-xs text-[#6b7280] font-bold">%</span>
                        </div>
                        {appliedDiscountRate > 0 && (
                          <button
                            type="button"
                            disabled={isSelectedOrderSettled}
                            onClick={() => {
                              if (isSelectedOrderSettled) return;
                              setAppliedDiscountRate(0);
                              showToast("Discount cleared");
                            }}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-xl border transition-colors ${
                              isSelectedOrderSettled
                                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                                : "text-[#ba1a1a] bg-[#fee2e2]/60 hover:bg-[#fee2e2] border-[#fee2e2] cursor-pointer"
                            }`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    </div>

                  {/* Financial Breakdown & CTAs */}
                  <div className="pt-4 border-t border-[#e8e6e1] flex flex-col gap-3">
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-[#6b7280]">
                        <span>Subtotal</span>
                        <span className="font-mono text-[#1f2220] font-medium" id="subtotal-val">₹{subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-[#2c694e]" id="discount-row">
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> Discount ({(appliedDiscountRate * 100).toFixed(0)}% {promoCode})
                        </span>
                        <span className="font-mono font-bold" id="discount-val">-₹{discountAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-[#6b7280]">
                        <span>GST (5% SGST + CGST)</span>
                        <span className="font-mono text-[#1f2220] font-medium" id="tax-val">₹{gstAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-[#6b7280]">
                        <span>Service &amp; Packaging</span>
                        <span className="font-mono text-[#1f2220] font-medium">₹{packagingFee.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-baseline pt-2 border-t border-[#e8e6e1]">
                        <div>
                          <span className="font-bold text-sm text-[#1f2220]">Grand Total</span>
                          <p className="text-[10px] text-[#6b7280] font-mono">Exact ₹{(subtotal - discountAmount + gstAmount + packagingFee).toFixed(2)}</p>
                        </div>
                        <span className="font-bold text-2xl text-[#e05a47] font-mono" id="total-val">
                          ₹{grandTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Settlement Actions */}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const closedId = selectedOrderId;
                          setCartItems([]);
                          setSelectedOrderId("");
                          setSelectedTable("New Walk-in");
                          setSelectedGuestName("");
                          setSelectedGuestsCount("");
                          setKitchenSpecialInstruction("");
                          setPromoCode("");
                          setAppliedDiscountRate(0);
                          setPackagingFee(0);
                          showToast(closedId ? `Bill #${closedId} closed & ticket cleared.` : "Opened new empty bill ticket.", "success");
                        }}
                        className="flex-1 py-2.5 bg-[#f4f3f0] hover:bg-[#e8e6e1] text-[#1f2220] rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-colors text-xs cursor-pointer border border-[#e8e6e1]"
                        id="reset-close-bill-btn"
                        title="Close current ticket and open a new empty bill"
                      >
                        <XCircle className="w-4 h-4 text-[#e05a47]" />
                        <span>Clear &amp; Close Bill</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (cartItems.length === 0) {
                            showToast("No items in cart/bill to print", "error");
                            return;
                          }
                          const mockOrd: PlacedOrder = {
                            id: selectedOrderId || `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
                            orderNo: selectedOrderId || `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
                            customerName: selectedGuestName || "Walk-in Guest",
                            tableId: selectedTable,
                            serviceType: selectedTable.toLowerCase().includes("takeaway") ? "take-away" : "dine-in",
                            status: "Delivered",
                            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                            details: {
                              serviceType: selectedTable.toLowerCase().includes("takeaway") ? "take-away" : "dine-in",
                              tableNumber: selectedTable,
                              customerName: selectedGuestName || "Walk-in Guest",
                              paymentMethod: "counter",
                            },
                            items: cartItems.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
                            total: grandTotal,
                            discountAmount,
                            isGstEnabled: true,
                            gstRatePercent: 5,
                            cgst: gstAmount / 2,
                            sgst: gstAmount / 2,
                            packagingCharge: packagingFee,
                          };
                          onGenerateBill(mockOrd);
                        }}
                        className="flex-1 py-2.5 bg-[#f4f3f0] hover:bg-[#e8e6e1] text-[#1f2220] rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-colors text-xs cursor-pointer border border-[#e8e6e1]"
                      >
                        <Printer className="w-4 h-4 text-[#6b7280]" />
                        <span>Print Invoice</span>
                      </button>
                    </div>

                    {/* Close Bill Action Button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (isSelectedOrderSettled || cartItems.length === 0) {
                          const closedId = selectedOrderId;
                          setCartItems([]);
                          setSelectedOrderId("");
                          setSelectedTable("New Walk-in");
                          setSelectedGuestName("");
                          setSelectedGuestsCount("");
                          setKitchenSpecialInstruction("");
                          setPromoCode("");
                          setAppliedDiscountRate(0);
                          setPackagingFee(0);
                          showToast(closedId ? `Bill #${closedId} closed. Opened new empty bill.` : "Opened new empty bill ticket.", "success");
                          return;
                        }
                        // Open payment modal to complete settlement and auto-generate invoice
                        setIsPaymentModalOpen(true);
                      }}
                      className={`w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.99] ${
                        cartItems.length === 0
                          ? "bg-[#f4f3f0] hover:bg-[#e8e6e1] text-[#1f2220] border border-[#e8e6e1]"
                          : isSelectedOrderSettled
                          ? "bg-[#2c694e] hover:bg-[#23533e] text-white shadow-md shadow-[#2c694e]/20"
                          : "bg-[#e05a47] hover:bg-[#d14b38] text-white shadow-md shadow-[#e05a47]/20"
                      }`}
                      id="place-order-btn"
                    >
                      {cartItems.length === 0 ? (
                        <Plus className="w-4.5 h-4.5 text-[#e05a47]" />
                      ) : isSelectedOrderSettled ? (
                        <CheckCircle2 className="w-4.5 h-4.5" />
                      ) : (
                        <CreditCard className="w-4.5 h-4.5" />
                      )}
                      <span>
                        {cartItems.length === 0
                          ? "Close Bill / Open New Empty Bill"
                          : isSelectedOrderSettled
                          ? "Close Bill (Open New Bill)"
                          : `Settle & Close Bill (₹${grandTotal.toFixed(2)})`}
                      </span>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ==================== VIEW 2: FLOOR TABLES VIEW (TAB) ==================== */}
          {mainView === "tables" && (
            <div className="flex-1 flex flex-col p-6 xl:p-8 max-w-[1920px] w-full mx-auto overflow-y-auto" id="view-tables">
              <div className="flex items-center justify-between pb-5 border-b border-[#e8e6e1] flex-wrap gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#1f2220] tracking-tight">Interactive Floor Tables (18)</h2>
                  <p className="text-xs text-[#6b7280]">Real-time status, dining duration, and POS billing sync</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="px-3.5 py-2 rounded-xl bg-[#e05a47] text-white text-xs font-semibold shadow-xs cursor-pointer" type="button">All Floors (18)</button>
                  <button className="px-3.5 py-2 rounded-xl bg-white border border-[#e8e6e1] text-[#1f2220] text-xs font-medium hover:bg-[#f4f3f0] cursor-pointer" type="button">Ground Floor (10)</button>
                  <button className="px-3.5 py-2 rounded-xl bg-white border border-[#e8e6e1] text-[#1f2220] text-xs font-medium hover:bg-[#f4f3f0] cursor-pointer" type="button">Rooftop Terrace (5)</button>
                  <button className="px-3.5 py-2 rounded-xl bg-white border border-[#e8e6e1] text-[#1f2220] text-xs font-medium hover:bg-[#f4f3f0] cursor-pointer" type="button">Private Dining (3)</button>
                </div>
              </div>

              {/* Table Status Legend */}
              <div className="flex items-center gap-5 py-4 text-xs text-[#6b7280]">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#2c694e]"></span> Available (6)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#e05a47]"></span> Active / Occupied (5)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#ca8a04]"></span> Kitchen Ready (3)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#3b82f6]"></span> Reserved (2)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#9ca3af]"></span> Cleaning (2)</span>
              </div>

              {/* Floor Tables Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 pt-1">
                {/* Table 01 */}
                <div
                  className="p-4 rounded-2xl bg-white border border-[#e8e6e1] hover:border-[#2c694e]/60 flex flex-col justify-between hover:shadow-md cursor-pointer transition-all group"
                  onClick={() => {
                    setSelectedTable("Table 01");
                    setMainView("billing");
                    showToast("Table 01 is available. Created new walk-in.");
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1f2220] group-hover:text-[#2c694e]">Table 01</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2c694e]"></span>
                  </div>
                  <p className="text-[11px] text-[#6b7280] my-2">2 Seater • Ground Floor</p>
                  <span className="text-[10px] font-bold text-[#2c694e] uppercase tracking-wider bg-[#e8f5ee] px-2 py-0.5 rounded-md w-max">Available</span>
                </div>

                {/* Table 04 */}
                <div
                  className="p-4 rounded-2xl bg-white border border-[#ca8a04]/40 flex flex-col justify-between hover:shadow-md cursor-pointer transition-all group"
                  onClick={() => {
                    setSelectedTable("Table 04");
                    setSelectedOrderId("ORD-1047");
                    setMainView("billing");
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1f2220]">Table 04</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ca8a04]"></span>
                  </div>
                  <p className="text-[11px] text-[#6b7280] my-1">4 Seater • Priya M.</p>
                  <p className="text-xs font-bold font-mono text-[#1f2220]">₹510.00 (2 items)</p>
                  <span className="text-[10px] font-bold text-[#854d0e] bg-[#fef9c3] px-2 py-0.5 rounded-md w-max mt-1">Kitchen Ready</span>
                </div>

                {/* Table 08 */}
                <div
                  className="p-4 rounded-2xl bg-white border border-[#2c694e]/30 flex flex-col justify-between hover:shadow-md cursor-pointer transition-all group"
                  onClick={() => {
                    setSelectedTable("Table 08");
                    setSelectedOrderId("ORD-1045");
                    setMainView("billing");
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1f2220]">Table 08</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2c694e]"></span>
                  </div>
                  <p className="text-[11px] text-[#6b7280] my-1">6 Seater • Amit S.</p>
                  <p className="text-xs font-bold font-mono text-[#1f2220]">₹1,420.00 (5 items)</p>
                  <span className="text-[10px] font-bold text-[#2c694e] bg-[#e8f5ee] px-2 py-0.5 rounded-md w-max mt-1">KOT Active</span>
                </div>

                {/* Table 12 (Active) */}
                <div
                  className="p-4 rounded-2xl bg-white border-2 border-[#e05a47] flex flex-col justify-between hover:shadow-md cursor-pointer transition-all shadow-xs"
                  onClick={() => {
                    setSelectedTable("Table 12");
                    setMainView("billing");
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#e05a47]">Table 12</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#e05a47] animate-pulse"></span>
                  </div>
                  <p className="text-[11px] text-[#6b7280] my-1">4 Seater • David K.</p>
                  <p className="text-xs font-bold font-mono text-[#e05a47]">₹767.00 (4 items)</p>
                  <span className="text-[10px] font-bold text-white bg-[#e05a47] px-2 py-0.5 rounded-md w-max mt-1">Billing (Selected)</span>
                </div>

                {/* Table 14 (Reserved) */}
                <div
                  className="p-4 rounded-2xl bg-white border border-[#3b82f6]/30 flex flex-col justify-between hover:shadow-md cursor-pointer transition-all"
                  onClick={() => showToast("Table 14 reserved for Dr. Sen at 1:30 PM")}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1f2220]">Table 14</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#3b82f6]"></span>
                  </div>
                  <p className="text-[11px] text-[#6b7280] my-2">4 Seater • Dr. Sen (1:30 PM)</p>
                  <span className="text-[10px] font-bold text-[#1d4ed8] bg-[#eff6ff] px-2 py-0.5 rounded-md w-max">Reserved</span>
                </div>

                {/* Table 16 (Cleaning) */}
                <div className="p-4 rounded-2xl bg-white border border-[#e8e6e1] flex flex-col justify-between opacity-70">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#6b7280]">Table 16</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#9ca3af]"></span>
                  </div>
                  <p className="text-[11px] text-[#6b7280] my-2">2 Seater • Busboy assigned</p>
                  <span className="text-[10px] font-bold text-[#6b7280] bg-[#f4f3f0] px-2 py-0.5 rounded-md w-max">Sanitizing</span>
                </div>
              </div>
            </div>
          )}

          {/* ==================== VIEW 3: ORDER HISTORY (TAB) ==================== */}
          {mainView === "history" && (
            <div className="flex-1 flex flex-col p-6 xl:p-8 max-w-[1920px] w-full mx-auto overflow-y-auto" id="view-history">
              <div className="flex items-center justify-between pb-5 border-b border-[#e8e6e1] flex-wrap gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#1f2220] tracking-tight">Order History &amp; Audits</h2>
                  <p className="text-xs text-[#6b7280]">24 total orders processed on Shift #1084 today</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="px-3.5 py-2 rounded-xl bg-[#e05a47] text-white text-xs font-semibold shadow-xs cursor-pointer" type="button">Today (24)</button>
                  <button className="px-3.5 py-2 rounded-xl bg-white border border-[#e8e6e1] text-[#1f2220] text-xs font-medium hover:bg-[#f4f3f0] cursor-pointer" type="button">Yesterday (118)</button>
                  <button className="px-3.5 py-2 rounded-xl bg-white border border-[#e8e6e1] text-[#1f2220] text-xs font-medium hover:bg-[#f4f3f0] flex items-center gap-1.5 cursor-pointer" type="button">
                    <Calendar className="w-3.5 h-3.5 text-[#6b7280]" /> Custom Range
                  </button>
                </div>
              </div>

              {/* Orders Data Table */}
              <div className="mt-5 bg-white rounded-3xl border border-[#e8e6e1] overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f4f3f0] text-[#6b7280] font-semibold border-b border-[#e8e6e1]">
                    <tr>
                      <th className="p-4 font-mono">Order ID</th>
                      <th className="p-4">Time</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Table / Type</th>
                      <th className="p-4">Items</th>
                      <th className="p-4 text-right font-mono">Amount</th>
                      <th className="p-4 text-center">Payment</th>
                      <th className="p-4 text-center">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8e6e1] text-[#1f2220]">
                    {displayOrders
                      .filter((ord) => {
                        const no = ord.orderNo || ord.order_number || ord.id || "";
                        return !deletedOrderIds.includes(no) && !deletedOrderIds.includes(ord.id);
                      })
                      .map((ord, i) => (
                      <tr key={i} className="hover:bg-[#f4f3f0]/50 transition-colors">
                        <td className="p-4 font-mono font-bold text-[#e05a47]">#{ord.orderNo || ord.id}</td>
                        <td className="p-4 font-mono text-[#6b7280]">{ord.timestamp || "12:28 PM"}</td>
                        <td className="p-4 font-semibold">{ord.customerName || "Ananya Roy"}</td>
                        <td className="p-4">{ord.tableId || "Takeaway #09"}</td>
                        <td className="p-4 max-w-xs truncate">{ord.items?.map((it) => it.name).join(", ") || "Butter Chicken, Naan"}</td>
                        <td className="p-4 text-right font-mono font-bold">₹{ord.total?.toFixed(2) || "940.00"}</td>
                        <td className="p-4 text-center">
                          <span className="px-2.5 py-1 rounded-md bg-[#f4f3f0] text-[#1f2220] text-[10px] font-bold font-mono">
                            {ord.paymentMethod || "UPI"}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <span className="px-2.5 py-1 rounded-md bg-[#e8f5ee] text-[#2c694e] text-[10px] font-bold">
                            {ord.status || "Settled"}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onGenerateBill(ord);
                              showToast(`Reprinting Tax Invoice for #${ord.orderNo || ord.id}`);
                            }}
                            className="p-1.5 rounded-lg hover:bg-[#f4f3f0] text-[#6b7280] hover:text-[#e05a47] cursor-pointer transition-colors"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== VIEW 4: SHIFT DRAWER (TAB) ==================== */}
          {mainView === "drawer" && (
            <div className="flex-1 flex flex-col p-6 xl:p-8 max-w-[1920px] w-full mx-auto overflow-y-auto" id="view-drawer">
              <div className="flex items-center justify-between pb-5 border-b border-[#e8e6e1] flex-wrap gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#1f2220] tracking-tight">Shift Drawer &amp; Cash Management</h2>
                  <p className="text-xs text-[#6b7280]">Cashier {activeCashier.name} ({activeCashier.role}) • Shift #{activeCashier.shiftId}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => showToast("Cash drawer kicked open via RJ11")}
                    className="px-4 py-2.5 rounded-xl bg-[#e05a47] hover:bg-[#d14b38] text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <Lock className="w-4 h-4" /> Open Cash Drawer
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast("X-Report generated and printed to thermal printer")}
                    className="px-4 py-2.5 rounded-xl bg-white border border-[#e8e6e1] hover:bg-[#f4f3f0] text-[#1f2220] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all shadow-xs"
                  >
                    <Printer className="w-4 h-4 text-[#6b7280]" /> Print X-Report
                  </button>
                </div>
              </div>

              {/* Financial Breakdown Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-5">
                <div className="p-5 rounded-3xl bg-white border border-[#e8e6e1] shadow-xs">
                  <p className="text-xs text-[#6b7280] font-medium">Opening Float</p>
                  <p className="text-2xl font-bold font-mono text-[#1f2220] mt-1.5">₹5,000.00</p>
                  <span className="text-[11px] text-[#2c694e] font-medium mt-1 inline-block">Verified at 10:00 AM</span>
                </div>
                <div className="p-5 rounded-3xl bg-white border border-[#e8e6e1] shadow-xs">
                  <p className="text-xs text-[#6b7280] font-medium">Cash Sales</p>
                  <p className="text-2xl font-bold font-mono text-[#1f2220] mt-1.5">₹18,450.00</p>
                  <span className="text-[11px] text-[#6b7280] mt-1 inline-block">14 Cash transactions</span>
                </div>
                <div className="p-5 rounded-3xl bg-white border border-[#e8e6e1] shadow-xs">
                  <p className="text-xs text-[#6b7280] font-medium">Card / EDC Sales</p>
                  <p className="text-2xl font-bold font-mono text-[#1f2220] mt-1.5">₹16,200.00</p>
                  <span className="text-[11px] text-[#6b7280] mt-1 inline-block">Pax A920 Terminal</span>
                </div>
                <div className="p-5 rounded-3xl bg-white border border-[#e8e6e1] shadow-xs">
                  <p className="text-xs text-[#6b7280] font-medium">UPI / QR Sales</p>
                  <p className="text-2xl font-bold font-mono text-[#1f2220] mt-1.5">₹8,200.00</p>
                  <span className="text-[11px] text-[#2c694e] font-medium mt-1 inline-block">Soundbox Verified</span>
                </div>
                <div className="p-5 rounded-3xl bg-white border border-[#e8e6e1] shadow-xs">
                  <p className="text-xs text-[#6b7280] font-medium">Expected Drawer Cash</p>
                  <p className="text-2xl font-bold font-mono text-[#e05a47] mt-1.5">₹23,450.00</p>
                  <span className="text-[11px] text-[#2c694e] font-bold mt-1 inline-block">Balanced (₹0.00 Diff)</span>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* PAYMENT MODAL (ORDER SETTLEMENT) */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl flex flex-col gap-4 relative border border-[#e8e6e1]">
            <div className="flex items-center justify-between pb-3 border-b border-[#e8e6e1]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#e05a47] text-white flex items-center justify-center shadow-xs">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1f2220]">Order Settlement</h3>
                  <p className="text-xs text-[#6b7280] font-mono">
                    #{selectedOrderId || "ORD-1048"} • {selectedTable} • {selectedGuestName} (VIP)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f4f3f0] flex items-center justify-center text-[#6b7280] hover:text-[#1f2220] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Amount Payable Highlight */}
            <div className="bg-[#f4f3f0] p-4 rounded-2xl flex justify-between items-center border border-[#e8e6e1]">
              <div>
                <p className="text-xs text-[#6b7280] font-medium">Total Amount Payable</p>
                <p className="text-2xl font-bold text-[#e05a47] font-mono" id="modal-total-display">
                  ₹{grandTotal.toFixed(2)}
                </p>
              </div>
              <Banknote className="w-8 h-8 text-[#e05a47]" />
            </div>

            {/* Payment Type Selector */}
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setPaymentType("upi")}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl font-bold text-xs transition-all cursor-pointer ${
                  paymentType === "upi" ? "bg-[#e05a47] text-white shadow-xs" : "bg-[#f4f3f0] text-[#1f2220] hover:bg-[#e8e6e1]"
                }`}
              >
                <QrCode className="w-5 h-5" />
                <span>UPI / QR</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentType("cash")}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl font-bold text-xs transition-all cursor-pointer ${
                  paymentType === "cash" ? "bg-[#e05a47] text-white shadow-xs" : "bg-[#f4f3f0] text-[#1f2220] hover:bg-[#e8e6e1]"
                }`}
              >
                <Banknote className="w-5 h-5" />
                <span>Cash</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentType("card")}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl font-bold text-xs transition-all cursor-pointer ${
                  paymentType === "card" ? "bg-[#e05a47] text-white shadow-xs" : "bg-[#f4f3f0] text-[#1f2220] hover:bg-[#e8e6e1]"
                }`}
              >
                <CreditCard className="w-5 h-5" />
                <span>EDC Card</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentType("split")}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl font-bold text-xs transition-all cursor-pointer ${
                  paymentType === "split" ? "bg-[#e05a47] text-white shadow-xs" : "bg-[#f4f3f0] text-[#1f2220] hover:bg-[#e8e6e1]"
                }`}
              >
                <Split className="w-5 h-5" />
                <span>Split</span>
              </button>
            </div>

            {/* Dynamic Payment Details Area */}
            <div className="bg-[#f4f3f0] p-4 rounded-2xl flex flex-col gap-3 border border-[#e8e6e1] min-h-[170px] justify-center">
              {paymentType === "upi" && (
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="w-32 h-32 bg-white rounded-xl flex items-center justify-center border border-[#e8e6e1] p-2 shadow-inner">
                    <svg className="w-28 h-28" fill="currentColor" viewBox="0 0 100 100">
                      <rect className="text-[#1f2220]" height="26" rx="4" width="26" x="5" y="5"></rect>
                      <rect className="text-white" fill="#ffffff" height="18" rx="2" width="18" x="9" y="9"></rect>
                      <rect className="text-[#e05a47]" height="10" rx="1" width="10" x="13" y="13"></rect>
                      <rect className="text-[#1f2220]" height="26" rx="4" width="26" x="69" y="5"></rect>
                      <rect className="text-white" fill="#ffffff" height="18" rx="2" width="18" x="73" y="9"></rect>
                      <rect className="text-[#e05a47]" height="10" rx="1" width="10" x="77" y="13"></rect>
                      <rect className="text-[#1f2220]" height="26" rx="4" width="26" x="5" y="69"></rect>
                      <rect className="text-white" fill="#ffffff" height="18" rx="2" width="18" x="9" y="73"></rect>
                      <rect className="text-[#e05a47]" height="10" rx="1" width="10" x="13" y="77"></rect>
                      <rect className="text-[#1f2220]" height="6" width="6" x="36" y="8"></rect>
                      <rect className="text-[#1f2220]" height="8" width="8" x="36" y="24"></rect>
                      <rect className="text-[#e05a47]" height="6" width="6" x="48" y="20"></rect>
                      <rect className="text-[#1f2220]" height="6" width="10" x="22" y="46"></rect>
                      <rect className="text-[#e05a47]" height="6" width="6" x="36" y="40"></rect>
                      <rect className="text-[#1f2220]" height="8" width="8" x="74" y="54"></rect>
                      <rect className="text-[#1f2220]" height="6" width="8" x="36" y="66"></rect>
                      <rect className="text-[#e05a47]" height="6" width="6" x="58" y="70"></rect>
                    </svg>
                  </div>
                  <p className="text-xs text-[#1f2220] font-semibold font-mono">UPI: tableos@icici</p>
                  <p className="text-[11px] text-[#2c694e] flex items-center gap-1 font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#2c694e] animate-pulse"></span> Soundbox active • Awaiting customer scan...
                  </p>
                </div>
              )}

              {paymentType === "cash" && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-bold text-[#1f2220]">Cash Tendered</p>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      placeholder="Enter cash tendered"
                      className="bg-white rounded-xl px-4 py-2 text-sm text-[#1f2220] outline-none flex-1 border border-[#e8e6e1]"
                    />
                    <button
                      type="button"
                      onClick={() => setCashTendered(String(grandTotal))}
                      className="px-3.5 py-2 bg-white text-[#1f2220] border border-[#e8e6e1] rounded-xl text-xs font-semibold hover:bg-[#f4f3f0] cursor-pointer"
                    >
                      Exact
                    </button>
                  </div>
                  <div className="flex justify-between text-xs text-[#6b7280] pt-1">
                    <span>Change to Return:</span>
                    {Number(cashTendered || 0) >= grandTotal ? (
                      <span className="font-bold text-[#2c694e] font-mono">
                        ₹{(Number(cashTendered || 0) - grandTotal).toFixed(2)}
                      </span>
                    ) : (
                      <span className="font-bold text-[#ba1a1a] font-mono">
                        Short ₹{(grandTotal - Number(cashTendered || 0)).toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {paymentType === "card" && (
                <div className="flex flex-col items-center justify-center p-4 gap-2 text-center">
                  <CreditCard className="w-10 h-10 text-[#e05a47]" />
                  <p className="text-xs font-bold text-[#1f2220]">PineLabs Terminal #04 Ready</p>
                  <p className="text-[11px] text-[#6b7280]">Tap, insert or swipe customer card on terminal</p>
                </div>
              )}

              {paymentType === "split" && (
                <div className="flex flex-col gap-2 text-xs">
                  <p className="font-bold text-[#1f2220]">Split Amount Distribution</p>
                  <div className="flex justify-between gap-2">
                    <div className="flex-1">
                      <label className="text-[10px] text-[#6b7280]">Cash</label>
                      <input
                        type="number"
                        placeholder="₹0.00"
                        className="w-full bg-white rounded-lg p-1.5 border border-[#e8e6e1]"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] text-[#6b7280]">UPI</label>
                      <input
                        type="number"
                        placeholder="₹0.00"
                        className="w-full bg-white rounded-lg p-1.5 border border-[#e8e6e1]"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] text-[#6b7280]">Card</label>
                      <input
                        type="number"
                        placeholder="₹0.00"
                        className="w-full bg-white rounded-lg p-1.5 border border-[#e8e6e1]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="px-4 py-3 rounded-xl bg-[#f4f3f0] text-[#1f2220] text-xs font-semibold hover:bg-[#e8e6e1] transition-colors cursor-pointer"
              >
                Cancel (Esc)
              </button>
              <button
                type="button"
                onClick={handleCompleteCheckout}
                className="flex-1 py-3 bg-[#e05a47] text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#d14b38] transition-all shadow-md text-xs cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Complete &amp; Print Tax Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL WALK-IN MODAL */}
      {isManualWalkinModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl flex flex-col gap-4 border border-[#e8e6e1]">
            <div className="flex items-center justify-between pb-2 border-b border-[#e8e6e1]">
              <h3 className="text-base font-bold text-[#1f2220]">New Walk-in Bill Ticket</h3>
              <button
                type="button"
                onClick={() => setIsManualWalkinModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f4f3f0] flex items-center justify-center text-[#6b7280] hover:text-[#1f2220] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex flex-col gap-3 text-xs">
              <div>
                <label className="font-semibold text-[#1f2220] block mb-1.5">Order Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWalkinType("dine-in")}
                    className={`py-2.5 rounded-xl font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                      walkinType === "dine-in" ? "bg-[#e05a47] text-white shadow-xs" : "bg-[#f4f3f0] text-[#1f2220] hover:bg-[#e8e6e1]"
                    }`}
                  >
                    <span>🍽️ Dine-in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalkinType("takeaway")}
                    className={`py-2.5 rounded-xl font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                      walkinType === "takeaway" ? "bg-[#e05a47] text-white shadow-xs" : "bg-[#f4f3f0] text-[#1f2220] hover:bg-[#e8e6e1]"
                    }`}
                  >
                    <span>🥡 Takeaway</span>
                  </button>
                </div>
              </div>

              {walkinType === "dine-in" ? (
                <div>
                  <label className="font-semibold text-[#1f2220] block mb-1.5">Assign Table Number</label>
                  <select
                    value={walkinTable}
                    onChange={(e) => setWalkinTable(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] outline-none font-medium cursor-pointer"
                  >
                    {propTables.length > 0 ? (
                      propTables.map((t) => (
                        <option key={t.id} value={t.table_number.startsWith("Table") ? t.table_number : `Table ${t.table_number}`}>
                          {t.table_number.startsWith("Table") ? t.table_number : `Table ${t.table_number}`} {t.area || t.section ? `(${t.area || t.section})` : ""} {t.capacity ? `- ${t.capacity} Seats` : ""}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Table 01">Table 01 (Ground Floor - 2 Seats)</option>
                        <option value="Table 02">Table 02 (Ground Floor - 4 Seats)</option>
                        <option value="Table 04">Table 04 (Ground Floor - 4 Seats)</option>
                        <option value="Table 06">Table 06 (Ground Floor - 6 Seats)</option>
                        <option value="Table 08">Table 08 (First Floor - 6 Seats)</option>
                        <option value="Table 12">Table 12 (Outdoor Garden - 4 Seats)</option>
                        <option value="Table 16">Table 16 (Rooftop Lounge - 4 Seats)</option>
                      </>
                    )}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="font-semibold text-[#1f2220] block mb-1.5">Estimated Pickup / Ready Time</label>
                  <select
                    value={walkinPickupTime}
                    onChange={(e) => setWalkinPickupTime(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] outline-none font-medium cursor-pointer"
                  >
                    <option value="ASAP">ASAP (Immediate Prep)</option>
                    <option value="In 15–20 mins">In 15–20 mins</option>
                    <option value="In 30 mins">In 30 mins</option>
                    <option value="In 45 mins">In 45 mins</option>
                    <option value="In 1 hour">In 1 hour</option>
                    <option value="In 1.5 hours">In 1.5 hours</option>
                  </select>
                </div>
              )}

              <div>
                <label className="font-semibold text-[#1f2220] block mb-1.5">Customer Mobile / Guest Name (Optional)</label>
                <input
                  type="text"
                  value={walkinCustomer}
                  onChange={(e) => setWalkinCustomer(e.target.value)}
                  placeholder={walkinType === "dine-in" ? "e.g. Rahul / 9876543210 (or leave blank)" : "e.g. Priya S. / 9876543210"}
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] outline-none placeholder:text-[#6b7280]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsManualWalkinModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#f4f3f0] text-[#1f2220] text-xs font-semibold cursor-pointer hover:bg-[#e8e6e1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmManualWalkin}
                className="flex-1 py-2.5 rounded-xl bg-[#e05a47] text-white text-xs font-bold shadow-xs hover:bg-[#d14b38] cursor-pointer"
              >
                Open Bill Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL CUSTOM ITEM / CUSTOM BILL ENTRY MODAL */}
      {isManualItemModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl flex flex-col gap-4 border border-[#e8e6e1] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#e8e6e1]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#2c694e] flex items-center justify-center text-white shadow-xs">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1f2220]">Add Custom Bill Item</h3>
                  <p className="text-[11px] text-[#6b7280]">Manual pricing, custom dish, or service charge</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManualItemModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f4f3f0] flex items-center justify-center text-[#6b7280] hover:text-[#1f2220] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomManualItem} className="flex flex-col gap-3.5 text-xs">
              <div>
                <label className="font-bold text-[#1f2220] block mb-1">Item / Dish Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={manualItemName}
                  onChange={(e) => setManualItemName(e.target.value)}
                  placeholder="e.g. Special Chef Platter, Corkage, Mineral Water 1L"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] text-xs font-medium outline-none focus:border-[#e05a47] placeholder:text-[#6b7280]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#1f2220] block mb-1">Price per Item (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={manualItemPrice}
                    onChange={(e) => setManualItemPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] text-xs font-mono font-bold outline-none focus:border-[#e05a47] placeholder:text-[#6b7280]"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#1f2220] block mb-1">Quantity *</label>
                  <div className="flex items-center h-10 bg-[#f4f3f0] rounded-xl border border-[#e8e6e1] px-2 justify-between">
                    <button
                      type="button"
                      onClick={() => setManualItemQty((q) => Math.max(1, q - 1))}
                      className="w-7 h-7 flex items-center justify-center bg-white rounded-lg text-[#1f2220] font-bold hover:bg-[#e8e6e1] cursor-pointer shadow-xs"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono font-bold text-xs">{manualItemQty}</span>
                    <button
                      type="button"
                      onClick={() => setManualItemQty((q) => q + 1)}
                      className="w-7 h-7 flex items-center justify-center bg-white rounded-lg text-[#1f2220] font-bold hover:bg-[#e8e6e1] cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-[#1f2220] block mb-1">Category</label>
                <select
                  value={manualItemCategory}
                  onChange={(e) => setManualItemCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] outline-none"
                >
                  <option value="mains">Main Course</option>
                  <option value="starters">Starters / Appetizers</option>
                  <option value="breads">Breads &amp; Rotis</option>
                  <option value="beverages">Beverages &amp; Drinks</option>
                  <option value="desserts">Desserts</option>
                  <option value="custom">Custom / Service Fee</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-[#6b7280] block mb-1">Kitchen / Bill Notes (Optional)</label>
                <input
                  type="text"
                  value={manualItemNotes}
                  onChange={(e) => setManualItemNotes(e.target.value)}
                  placeholder="e.g. Mild spice, pack separately, urgent"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] text-xs outline-none focus:border-[#e05a47] placeholder:text-[#6b7280]"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1]">
                <span className="text-xs text-[#6b7280] font-medium">Estimated Item Subtotal:</span>
                <span className="text-sm font-bold text-[#e05a47] font-mono">
                  ₹{((Number(manualItemPrice) || 0) * (manualItemQty || 1)).toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsManualItemModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#f4f3f0] text-[#1f2220] text-xs font-semibold hover:bg-[#e8e6e1] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#2c694e] text-white text-xs font-bold shadow-xs hover:bg-[#23533e] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Insert to Bill</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGER: EDIT CASHIER DETAILS MODAL */}
      {isEditCashierModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[70] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl flex flex-col gap-4 border border-[#e8e6e1] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#e8e6e1]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#e05a47] flex items-center justify-center text-white shadow-xs">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1f2220]">Manager: Edit Cashier Details</h3>
                  <p className="text-[11px] text-[#6b7280]">Update active cashier profile &amp; terminal assignment</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditCashierModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f4f3f0] flex items-center justify-center text-[#6b7280] hover:text-[#1f2220] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveCashier(editCashierForm);
                setIsEditCashierModalOpen(false);
                showToast(`Manager updated Cashier to "${editCashierForm.name}" (${editCashierForm.role})`);
              }}
              className="flex flex-col gap-3.5 text-xs"
            >
              <div>
                <label className="font-bold text-[#1f2220] block mb-1">Cashier Full Name *</label>
                <input
                  type="text"
                  required
                  value={editCashierForm.name}
                  onChange={(e) => setEditCashierForm({ ...editCashierForm, name: e.target.value })}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] text-xs font-medium outline-none focus:border-[#e05a47] placeholder:text-[#6b7280]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#1f2220] block mb-1">Role / Designation</label>
                  <select
                    value={editCashierForm.role}
                    onChange={(e) => setEditCashierForm({ ...editCashierForm, role: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] outline-none"
                  >
                    <option value="Senior Cashier">Senior Cashier</option>
                    <option value="Head Cashier">Head Cashier</option>
                    <option value="Junior Cashier">Junior Cashier</option>
                    <option value="Shift Supervisor">Shift Supervisor</option>
                    <option value="Store Manager">Store Manager</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#1f2220] block mb-1">Employee ID</label>
                  <input
                    type="text"
                    value={editCashierForm.employeeId}
                    onChange={(e) => setEditCashierForm({ ...editCashierForm, employeeId: e.target.value })}
                    placeholder="EMP-8021"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] text-xs font-mono outline-none focus:border-[#e05a47]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#1f2220] block mb-1">Active Station</label>
                  <input
                    type="text"
                    value={editCashierForm.stationId}
                    onChange={(e) => setEditCashierForm({ ...editCashierForm, stationId: e.target.value })}
                    placeholder="Station #01"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] text-xs outline-none focus:border-[#e05a47]"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#1f2220] block mb-1">Shift Number</label>
                  <input
                    type="text"
                    value={editCashierForm.shiftId}
                    onChange={(e) => setEditCashierForm({ ...editCashierForm, shiftId: e.target.value })}
                    placeholder="1084"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] text-xs font-mono outline-none focus:border-[#e05a47]"
                  />
                </div>
              </div>

              <div>
                <label className="font-medium text-[#6b7280] block mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={editCashierForm.phone}
                  onChange={(e) => setEditCashierForm({ ...editCashierForm, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#f4f3f0] border border-[#e8e6e1] text-[#1f2220] text-xs outline-none focus:border-[#e05a47]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditCashierModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#f4f3f0] text-[#1f2220] text-xs font-semibold hover:bg-[#e8e6e1] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#e05a47] text-white text-xs font-bold shadow-xs hover:bg-[#d14b38] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Cashier Details</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
