import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, Calculator, CreditCard, Banknote, QrCode, Receipt, CheckCircle2, 
  Search, Percent, Tag, DollarSign, Printer, ShieldCheck, RefreshCw, 
  Clock, ArrowRight, Wallet, TrendingUp, AlertCircle, FileText, Check, ChevronRight, User, Utensils,
  Package, Truck, SlidersHorizontal, Settings2, PlusCircle, ToggleLeft, ToggleRight,
  Edit3, Plus, Minus, Trash2, RotateCcw, Sparkles, ShoppingCart, Coffee, CheckSquare, Layers
} from "lucide-react";
import { PlacedOrder } from "./EditOrderModal";
import { MenuItem, RestaurantTable } from "../types";
import CashierOrderHistory from "./CashierOrderHistory";
import TableManagementView from "./TableManagementView";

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
}

interface CashierPosModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PlacedOrder[];
  menuItems?: MenuItem[];
  tables?: RestaurantTable[];
  settlements?: Record<string, SettlementRecord>;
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

// Fallback catalog in case menu items are loading
const DEFAULT_MENU_CATALOG: MenuItem[] = [
  { id: "def-1", name: "Hyderabadi Chicken Dum Biryani", price: 280, category: "Biryani", description: "Aromatic basmati rice cooked with tender spiced chicken", stockQuantity: 20, isAvailable: true },
  { id: "def-2", name: "Special Mutton Biryani", price: 380, category: "Biryani", description: "Traditional spiced lamb with long grain basmati rice", stockQuantity: 15, isAvailable: true },
  { id: "def-3", name: "Paneer Butter Masala", price: 220, category: "Curries", description: "Cottage cheese cubes in rich velvety tomato gravy", stockQuantity: 25, isAvailable: true },
  { id: "def-4", name: "Butter Chicken Masala", price: 260, category: "Curries", description: "Tandoori chicken simmered in rich creamy butter sauce", stockQuantity: 20, isAvailable: true },
  { id: "def-5", name: "Garlic Butter Naan", price: 50, category: "Breads", description: "Fresh clay oven baked naan infused with minced garlic", stockQuantity: 50, isAvailable: true },
  { id: "def-6", name: "Butter Roti (Tandoori)", price: 30, category: "Breads", description: "Whole wheat flatbread brushed with fresh butter", stockQuantity: 60, isAvailable: true },
  { id: "def-7", name: "Chicken Tikka (6 Pcs)", price: 240, category: "Starters", description: "Boneless chicken marinated in yogurt and clay oven roasted", stockQuantity: 15, isAvailable: true },
  { id: "def-8", name: "Paneer Tikka (6 Pcs)", price: 210, category: "Starters", description: "Spiced chargrilled cottage cheese with peppers & onion", stockQuantity: 15, isAvailable: true },
  { id: "def-9", name: "Gulab Jamun with Rabri", price: 90, category: "Desserts", description: "Warm reduced milk dumplings soaked in cardamom syrup", stockQuantity: 30, isAvailable: true },
  { id: "def-10", name: "Royal Mango Lassi", price: 80, category: "Beverages", description: "Chilled yogurt smoothie with fresh Alphonso mango pulp", stockQuantity: 25, isAvailable: true },
  { id: "def-11", name: "Mineral Water (1 Litre)", price: 20, category: "Beverages", description: "Packaged purified mineral water bottle", stockQuantity: 100, isAvailable: true },
  { id: "def-12", name: "Fresh Lime Soda", price: 50, category: "Beverages", description: "Refreshing sweet and salted sparkling lime drink", stockQuantity: 40, isAvailable: true }
];

export default function CashierPosModal({
  isOpen,
  onClose,
  orders,
  menuItems = [],
  tables: propTables = [],
  settlements: propsSettlements,
  onCreateManualOrder,
  onSettleOrder,
  onGenerateBill,
  onUpdateTable
}: CashierPosModalProps) {
  const [activeTab, setActiveTab] = useState<"settlement" | "manual_billing" | "order_history" | "tables" | "shift_reconciliation">("settlement");
  const [selectedTableForPos, setSelectedTableForPos] = useState<string>("1");
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "settled">("pending");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    orders.length > 0 ? orders[0].id : null
  );

  // Available dishes combining prop items and default catalog
  const catalogDishes = useMemo(() => {
    if (menuItems && menuItems.length > 0) return menuItems;
    return DEFAULT_MENU_CATALOG;
  }, [menuItems]);

  // Per-Order Cashier Item & Food Price Adjustments State (For Tab 1)
  const [orderCustomItems, setOrderCustomItems] = useState<
    Record<string, { name: string; qty: number; price: number; originalPrice?: number }[]>
  >({});
  const [isAddingDish, setIsAddingDish] = useState<boolean>(false);
  const [newDishName, setNewDishName] = useState<string>("");
  const [newDishPrice, setNewDishPrice] = useState<string>("");
  const [newDishQty, setNewDishQty] = useState<number>(1);

  // Settlement Form State (For Tab 1)
  const [discountType, setDiscountType] = useState<"none" | "percent" | "flat">("none");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<"cash" | "card" | "upi">("cash");

  // GST & Tax Options State (For Tab 1)
  const [isGstEnabled, setIsGstEnabled] = useState<boolean>(true);
  const [gstPreset, setGstPreset] = useState<number>(5); // Default 5% Restaurant GST
  const [customGstRate, setCustomGstRate] = useState<string>("");

  // Additional Charges State (For Tab 1)
  const [serviceChargeType, setServiceChargeType] = useState<"none" | "percent" | "flat">("none");
  const [serviceChargeValue, setServiceChargeValue] = useState<number>(0);
  const [packagingCharge, setPackagingCharge] = useState<number>(0);
  const [deliveryCharge, setDeliveryCharge] = useState<number>(0);

  // Cash Payment State (For Tab 1)
  const [cashTendered, setCashTendered] = useState<string>("");
  // Card Payment State (For Tab 1)
  const [cardRefNumber, setCardRefNumber] = useState<string>("");
  // UPI Payment State (For Tab 1)
  const [upiPaid, setUpiPaid] = useState<boolean>(false);

  // Completed Settlement Records State (Synced with Firestore)
  const [settlements, setSettlements] = useState<Record<string, SettlementRecord>>(propsSettlements || {});

  // Update settlements if prop changes
  useEffect(() => {
    if (propsSettlements) {
      setSettlements(propsSettlements);
    }
  }, [propsSettlements]);

  // ==========================================
  // MANUAL BILLING STATE (TAB 2: DIRECT POS)
  // ==========================================
  const [manualServiceType, setManualServiceType] = useState<"dine-in" | "take-away">("dine-in");
  const [manualTableNumber, setManualTableNumber] = useState<string>("1");
  const [manualCustomerName, setManualCustomerName] = useState<string>("Walk-In Guest");
  const [manualCustomerPhone, setManualCustomerPhone] = useState<string>("");
  const [manualSpecialNotes, setManualSpecialNotes] = useState<string>("");
  const [manualItems, setManualItems] = useState<ManualOrderItem[]>([
    { name: "Hyderabadi Chicken Dum Biryani", qty: 1, price: 280, originalPrice: 280 },
    { name: "Garlic Butter Naan", qty: 2, price: 50, originalPrice: 50 }
  ]);
  const [manualMenuSearch, setManualMenuSearch] = useState<string>("");
  const [manualSelectedCategory, setManualSelectedCategory] = useState<string>("All");

  // Manual custom item entry state
  const [manualCustomItemName, setManualCustomItemName] = useState<string>("");
  const [manualCustomItemPrice, setManualCustomItemPrice] = useState<string>("");
  const [manualCustomItemQty, setManualCustomItemQty] = useState<number>(1);

  // Manual discount & tax
  const [manualDiscountType, setManualDiscountType] = useState<"none" | "percent" | "flat">("none");
  const [manualDiscountValue, setManualDiscountValue] = useState<number>(0);
  const [manualIsGstEnabled, setManualIsGstEnabled] = useState<boolean>(true);
  const [manualGstPreset, setManualGstPreset] = useState<number>(5);
  const [manualCustomGstRate, setManualCustomGstRate] = useState<string>("");

  // Manual charges
  const [manualServiceChargeType, setManualServiceChargeType] = useState<"none" | "percent" | "flat">("none");
  const [manualServiceChargeValue, setManualServiceChargeValue] = useState<number>(0);
  const [manualPackagingCharge, setManualPackagingCharge] = useState<number>(0);
  const [manualDeliveryCharge, setManualDeliveryCharge] = useState<number>(0);

  // Manual payment state
  const [manualPaymentMethod, setManualPaymentMethod] = useState<"cash" | "card" | "upi">("cash");
  const [manualCashTendered, setManualCashTendered] = useState<string>("");
  const [manualCardRefNumber, setManualCardRefNumber] = useState<string>("");
  const [manualUpiPaid, setManualUpiPaid] = useState<boolean>(false);

  // Cash Drawer & Shift Balance State
  const [startingCashFloat, setStartingCashFloat] = useState<number>(2000);
  const [actualCashCounted, setActualCashCounted] = useState<string>("2000");
  const [shiftNotes, setShiftNotes] = useState<string>("");

  // ==========================================
  // TAB 1: LIVE ORDER SELECTION & CALCULATIONS
  // ==========================================
  const selectedOrder = useMemo(() => {
    return orders.find(o => o.id === selectedOrderId) || (orders.length > 0 ? orders[0] : null);
  }, [orders, selectedOrderId]);

  // Current Order Items (with cashier price overrides)
  const currentOrderItems = useMemo(() => {
    if (!selectedOrder) return [];
    if (orderCustomItems[selectedOrder.id]) {
      return orderCustomItems[selectedOrder.id];
    }
    const map = new Map<string, { name: string; qty: number; price: number; originalPrice: number }>();
    for (const it of selectedOrder.items) {
      const p = Number(it.price !== undefined ? it.price : 0);
      const origP = Number(it.originalPrice !== undefined ? it.originalPrice : p);
      const key = `${(it.name || "").trim().toLowerCase()}_${p}`;
      const existing = map.get(key);
      if (existing) {
        map.set(key, {
          ...existing,
          qty: (Number(existing.qty) || 1) + (Number(it.qty) || 1)
        });
      } else {
        map.set(key, {
          name: it.name,
          qty: Number(it.qty) || 1,
          price: p,
          originalPrice: origP
        });
      }
    }
    return Array.from(map.values());
  }, [selectedOrder, orderCustomItems]);

  // Handlers for modifying food prices & items in Tab 1
  const handleUpdateItemPrice = (index: number, newPrice: number) => {
    if (!selectedOrder) return;
    const updated = [...currentOrderItems];
    if (updated[index]) {
      updated[index] = {
        ...updated[index],
        price: Math.max(0, newPrice)
      };
      setOrderCustomItems(prev => ({ ...prev, [selectedOrder.id]: updated }));
    }
  };

  const handleStepItemPrice = (index: number, delta: number) => {
    if (!selectedOrder) return;
    const updated = [...currentOrderItems];
    if (updated[index]) {
      updated[index] = {
        ...updated[index],
        price: Math.max(0, Number((updated[index].price + delta).toFixed(2)))
      };
      setOrderCustomItems(prev => ({ ...prev, [selectedOrder.id]: updated }));
    }
  };

  const handleUpdateItemQty = (index: number, newQty: number) => {
    if (!selectedOrder) return;
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    const updated = [...currentOrderItems];
    if (updated[index]) {
      updated[index] = {
        ...updated[index],
        qty: newQty
      };
      setOrderCustomItems(prev => ({ ...prev, [selectedOrder.id]: updated }));
    }
  };

  const handleResetItemPrice = (index: number) => {
    if (!selectedOrder) return;
    const updated = [...currentOrderItems];
    if (updated[index] && updated[index].originalPrice !== undefined) {
      updated[index] = {
        ...updated[index],
        price: updated[index].originalPrice!
      };
      setOrderCustomItems(prev => ({ ...prev, [selectedOrder.id]: updated }));
    }
  };

  const handleRemoveItem = (index: number) => {
    if (!selectedOrder) return;
    const updated = currentOrderItems.filter((_, idx) => idx !== index);
    setOrderCustomItems(prev => ({ ...prev, [selectedOrder.id]: updated }));
  };

  const handleResetAllItems = () => {
    if (!selectedOrder) return;
    setOrderCustomItems(prev => {
      const copy = { ...prev };
      delete copy[selectedOrder.id];
      return copy;
    });
  };

  const handleAddNewDish = () => {
    if (!selectedOrder || !newDishName.trim()) return;
    const priceNum = parseFloat(newDishPrice) || 0;
    const qtyNum = Math.max(1, newDishQty || 1);
    const existingIdx = currentOrderItems.findIndex(
      it => it.name.trim().toLowerCase() === newDishName.trim().toLowerCase()
    );
    let updated;
    if (existingIdx >= 0) {
      updated = [...currentOrderItems];
      updated[existingIdx] = {
        ...updated[existingIdx],
        qty: updated[existingIdx].qty + qtyNum,
        price: priceNum > 0 ? priceNum : updated[existingIdx].price
      };
    } else {
      const itemToAdd = {
        name: newDishName.trim(),
        qty: qtyNum,
        price: Math.max(0, priceNum),
        originalPrice: Math.max(0, priceNum)
      };
      updated = [...currentOrderItems, itemToAdd];
    }
    setOrderCustomItems(prev => ({ ...prev, [selectedOrder.id]: updated }));
    setNewDishName("");
    setNewDishPrice("");
    setNewDishQty(1);
    setIsAddingDish(false);
  };

  const hasModifiedItems = useMemo(() => {
    if (!selectedOrder) return false;
    if (orderCustomItems[selectedOrder.id]) return true;
    return currentOrderItems.some(it => it.originalPrice !== undefined && it.price !== it.originalPrice);
  }, [selectedOrder, orderCustomItems, currentOrderItems]);

  // Calculations for Tab 1 selected order
  const subtotal = useMemo(() => {
    return currentOrderItems.reduce((acc, it) => acc + (it.price || 0) * (it.qty || 0), 0);
  }, [currentOrderItems]);

  const discountAmount = useMemo(() => {
    if (discountType === "none" || !discountValue) return 0;
    if (discountType === "percent") {
      return (subtotal * discountValue) / 100;
    }
    return Math.min(discountValue, subtotal);
  }, [subtotal, discountType, discountValue]);

  const taxableAmount = useMemo(() => {
    return Math.max(0, subtotal - discountAmount);
  }, [subtotal, discountAmount]);

  const effectiveGstRate = useMemo(() => {
    if (!isGstEnabled) return 0;
    if (customGstRate !== "") {
      const parsed = parseFloat(customGstRate);
      return isNaN(parsed) ? 0 : parsed;
    }
    return gstPreset;
  }, [isGstEnabled, gstPreset, customGstRate]);

  const totalGstAmount = useMemo(() => {
    if (!isGstEnabled || effectiveGstRate <= 0) return 0;
    return (taxableAmount * effectiveGstRate) / 100;
  }, [taxableAmount, isGstEnabled, effectiveGstRate]);

  const cgst = useMemo(() => totalGstAmount / 2, [totalGstAmount]);
  const sgst = useMemo(() => totalGstAmount / 2, [totalGstAmount]);
  const halfGstRate = useMemo(() => effectiveGstRate / 2, [effectiveGstRate]);

  const serviceChargeAmount = useMemo(() => {
    if (serviceChargeType === "none" || !serviceChargeValue) return 0;
    if (serviceChargeType === "percent") {
      return (taxableAmount * serviceChargeValue) / 100;
    }
    return serviceChargeValue;
  }, [taxableAmount, serviceChargeType, serviceChargeValue]);

  const netPayable = useMemo(() => {
    return taxableAmount + totalGstAmount + serviceChargeAmount + packagingCharge + deliveryCharge;
  }, [taxableAmount, totalGstAmount, serviceChargeAmount, packagingCharge, deliveryCharge]);

  const changeToReturn = useMemo(() => {
    if (selectedPaymentMethod !== "cash" || !cashTendered) return 0;
    const tendered = parseFloat(cashTendered) || 0;
    return Math.max(0, tendered - netPayable);
  }, [selectedPaymentMethod, cashTendered, netPayable]);

  const isCashSufficient = useMemo(() => {
    if (selectedPaymentMethod !== "cash") return true;
    const tendered = parseFloat(cashTendered) || 0;
    return tendered >= netPayable;
  }, [selectedPaymentMethod, cashTendered, netPayable]);

  // Tab 1 Order Filter
  const filteredOrders = useMemo(() => {
    return orders.filter(ord => {
      const isSettled = Boolean(settlements[ord.id]);
      if (filterStatus === "pending" && isSettled) return false;
      if (filterStatus === "settled" && !isSettled) return false;

      if (searchTerm.trim() !== "") {
        const term = searchTerm.toLowerCase();
        const matchesId = ord.id.toLowerCase().includes(term);
        const matchesName = (ord.details.customerName || "").toLowerCase().includes(term);
        const matchesTable = (ord.details.tableNumber || "").toString().includes(term);
        return matchesId || matchesName || matchesTable;
      }
      return true;
    });
  }, [orders, settlements, filterStatus, searchTerm]);

  const currentSettlement = useMemo(() => {
    if (!selectedOrder) return null;
    return settlements[selectedOrder.id] || null;
  }, [selectedOrder, settlements]);

  // ==========================================
  // MANUAL BILLING CALCULATIONS (TAB 2)
  // ==========================================
  const manualSubtotal = useMemo(() => {
    return manualItems.reduce((acc, it) => acc + (it.price || 0) * (it.qty || 0), 0);
  }, [manualItems]);

  const manualDiscountAmount = useMemo(() => {
    if (manualDiscountType === "none" || !manualDiscountValue) return 0;
    if (manualDiscountType === "percent") {
      return (manualSubtotal * manualDiscountValue) / 100;
    }
    return Math.min(manualDiscountValue, manualSubtotal);
  }, [manualSubtotal, manualDiscountType, manualDiscountValue]);

  const manualTaxableAmount = useMemo(() => {
    return Math.max(0, manualSubtotal - manualDiscountAmount);
  }, [manualSubtotal, manualDiscountAmount]);

  const manualEffectiveGstRate = useMemo(() => {
    if (!manualIsGstEnabled) return 0;
    if (manualCustomGstRate !== "") {
      const parsed = parseFloat(manualCustomGstRate);
      return isNaN(parsed) ? 0 : parsed;
    }
    return manualGstPreset;
  }, [manualIsGstEnabled, manualGstPreset, manualCustomGstRate]);

  const manualTotalGstAmount = useMemo(() => {
    if (!manualIsGstEnabled || manualEffectiveGstRate <= 0) return 0;
    return (manualTaxableAmount * manualEffectiveGstRate) / 100;
  }, [manualTaxableAmount, manualIsGstEnabled, manualEffectiveGstRate]);

  const manualCgst = useMemo(() => manualTotalGstAmount / 2, [manualTotalGstAmount]);
  const manualSgst = useMemo(() => manualTotalGstAmount / 2, [manualTotalGstAmount]);
  const manualHalfGstRate = useMemo(() => manualEffectiveGstRate / 2, [manualEffectiveGstRate]);

  const manualServiceChargeAmount = useMemo(() => {
    if (manualServiceChargeType === "none" || !manualServiceChargeValue) return 0;
    if (manualServiceChargeType === "percent") {
      return (manualTaxableAmount * manualServiceChargeValue) / 100;
    }
    return manualServiceChargeValue;
  }, [manualTaxableAmount, manualServiceChargeType, manualServiceChargeValue]);

  const manualNetPayable = useMemo(() => {
    return manualTaxableAmount + manualTotalGstAmount + manualServiceChargeAmount + manualPackagingCharge + manualDeliveryCharge;
  }, [manualTaxableAmount, manualTotalGstAmount, manualServiceChargeAmount, manualPackagingCharge, manualDeliveryCharge]);

  const manualChangeToReturn = useMemo(() => {
    if (manualPaymentMethod !== "cash" || !manualCashTendered) return 0;
    const tendered = parseFloat(manualCashTendered) || 0;
    return Math.max(0, tendered - manualNetPayable);
  }, [manualPaymentMethod, manualCashTendered, manualNetPayable]);

  const isManualCashSufficient = useMemo(() => {
    if (manualPaymentMethod !== "cash") return true;
    const tendered = parseFloat(manualCashTendered) || 0;
    return tendered >= manualNetPayable;
  }, [manualPaymentMethod, manualCashTendered, manualNetPayable]);

  // Categories for Menu
  const menuCategories = useMemo(() => {
    const cats = new Set<string>();
    catalogDishes.forEach(d => {
      if (d.category) cats.add(d.category);
    });
    return ["All", ...Array.from(cats)];
  }, [catalogDishes]);

  // Filtered dishes for manual menu selection
  const filteredCatalogDishes = useMemo(() => {
    return catalogDishes.filter(d => {
      const matchesCat = manualSelectedCategory === "All" || d.category === manualSelectedCategory;
      const matchesSearch = manualMenuSearch === "" || 
        d.name.toLowerCase().includes(manualMenuSearch.toLowerCase()) ||
        (d.category && d.category.toLowerCase().includes(manualMenuSearch.toLowerCase()));
      return matchesCat && matchesSearch;
    });
  }, [catalogDishes, manualSelectedCategory, manualMenuSearch]);

  // Manual Billing Item Actions
  const handleAddDishToManualBill = (dish: MenuItem) => {
    setManualItems(prev => {
      const existingIdx = prev.findIndex(it => it.name.toLowerCase() === dish.name.toLowerCase());
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          qty: updated[existingIdx].qty + 1
        };
        return updated;
      } else {
        return [
          ...prev,
          {
            id: dish.id,
            name: dish.name,
            qty: 1,
            price: dish.price,
            originalPrice: dish.price,
            category: dish.category
          }
        ];
      }
    });
  };

  const handleUpdateManualItemPrice = (index: number, newPrice: number) => {
    setManualItems(prev => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = { ...updated[index], price: Math.max(0, newPrice) };
      }
      return updated;
    });
  };

  const handleStepManualItemPrice = (index: number, delta: number) => {
    setManualItems(prev => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = { 
          ...updated[index], 
          price: Math.max(0, Number((updated[index].price + delta).toFixed(2))) 
        };
      }
      return updated;
    });
  };

  const handleUpdateManualItemQty = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveManualItem(index);
      return;
    }
    setManualItems(prev => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = { ...updated[index], qty: newQty };
      }
      return updated;
    });
  };

  const handleRemoveManualItem = (index: number) => {
    setManualItems(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleAddCustomManualItem = () => {
    if (!manualCustomItemName.trim()) return;
    const priceNum = parseFloat(manualCustomItemPrice) || 0;
    const qtyNum = Math.max(1, manualCustomItemQty || 1);
    const itemToAdd: ManualOrderItem = {
      name: manualCustomItemName.trim(),
      qty: qtyNum,
      price: Math.max(0, priceNum),
      originalPrice: Math.max(0, priceNum)
    };
    setManualItems(prev => [...prev, itemToAdd]);
    setManualCustomItemName("");
    setManualCustomItemPrice("");
    setManualCustomItemQty(1);
  };

  // Generate & Settle Manual Order
  const handleProcessManualOrder = (autoSettle: boolean = true) => {
    if (manualItems.length === 0) {
      alert("Please add at least one dish item to generate the manual bill.");
      return;
    }

    const orderId = `POS-${Date.now().toString().slice(-4)}`;
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newOrder: PlacedOrder = {
      id: orderId,
      timestamp: timeNow,
      items: manualItems.map(it => ({
        name: it.name,
        qty: it.qty,
        price: it.price,
        originalPrice: it.originalPrice
      })),
      total: manualNetPayable,
      status: autoSettle ? "Delivered" : "Being Prepared",
      serviceType: manualServiceType,
      details: {
        serviceType: manualServiceType,
        paymentMethod: manualPaymentMethod === "cash" ? "counter" : "scanner",
        tableNumber: manualServiceType === "dine-in" ? manualTableNumber : undefined,
        customerName: manualCustomerName || "Walk-In Guest",
        contactNumber: manualCustomerPhone || undefined
      },
      specialNotes: manualSpecialNotes || undefined,
      discountAmount: manualDiscountAmount,
      isGstEnabled: manualIsGstEnabled,
      gstRatePercent: manualEffectiveGstRate,
      cgst: manualCgst,
      sgst: manualSgst,
      serviceCharge: manualServiceChargeAmount,
      packagingCharge: manualPackagingCharge,
      deliveryCharge: manualDeliveryCharge
    };

    let settlementRecord: SettlementRecord | undefined;

    if (autoSettle) {
      settlementRecord = {
        orderId,
        customerName: manualCustomerName || "Walk-In Guest",
        tableNumber: manualServiceType === "dine-in" ? manualTableNumber : undefined,
        serviceType: manualServiceType,
        subtotal: manualSubtotal,
        discountType: manualDiscountType,
        discountValue: manualDiscountValue,
        discountAmount: manualDiscountAmount,
        taxableAmount: manualTaxableAmount,
        isGstEnabled: manualIsGstEnabled,
        gstRatePercent: manualEffectiveGstRate,
        cgst: manualCgst,
        sgst: manualSgst,
        serviceCharge: manualServiceChargeAmount,
        packagingCharge: manualPackagingCharge,
        deliveryCharge: manualDeliveryCharge,
        netPayable: manualNetPayable,
        paymentMethod: manualPaymentMethod,
        cashTendered: manualPaymentMethod === "cash" ? parseFloat(manualCashTendered) || manualNetPayable : undefined,
        changeReturned: manualPaymentMethod === "cash" ? manualChangeToReturn : undefined,
        cardRefNumber: manualPaymentMethod === "card" ? manualCardRefNumber || `CRD-${Date.now().toString().slice(-4)}` : undefined,
        upiTxnId: manualPaymentMethod === "upi" ? `UPI-${Date.now().toString().slice(-6)}` : undefined,
        settledAt: new Date().toLocaleTimeString()
      };

      setSettlements(prev => ({ ...prev, [orderId]: settlementRecord! }));
    }

    if (onCreateManualOrder) {
      onCreateManualOrder(newOrder, autoSettle, settlementRecord);
    }

    // Print Receipt directly
    if (autoSettle) {
      onGenerateBill(newOrder);
    }

    // Reset manual form or switch to settlement tab
    setSelectedOrderId(orderId);
    setActiveTab("settlement");
  };

  // Process Settlement for Existing Live Order (Tab 1)
  const handleProcessSettlement = () => {
    if (!selectedOrder) return;

    const record: SettlementRecord = {
      orderId: selectedOrder.id,
      customerName: selectedOrder.details.customerName || "Walk-In Guest",
      tableNumber: selectedOrder.details.tableNumber,
      serviceType: selectedOrder.serviceType,
      subtotal,
      discountType,
      discountValue,
      discountAmount,
      taxableAmount,
      isGstEnabled,
      gstRatePercent: effectiveGstRate,
      cgst,
      sgst,
      serviceCharge: serviceChargeAmount,
      packagingCharge,
      deliveryCharge,
      netPayable,
      paymentMethod: selectedPaymentMethod,
      cashTendered: selectedPaymentMethod === "cash" ? parseFloat(cashTendered) || netPayable : undefined,
      changeReturned: selectedPaymentMethod === "cash" ? changeToReturn : undefined,
      cardRefNumber: selectedPaymentMethod === "card" ? cardRefNumber || `CRD-${Date.now().toString().slice(-4)}` : undefined,
      upiTxnId: selectedPaymentMethod === "upi" ? `UPI-${Date.now().toString().slice(-6)}` : undefined,
      settledAt: new Date().toLocaleTimeString()
    };

    setSettlements(prev => ({ ...prev, [selectedOrder.id]: record }));
    onSettleOrder(selectedOrder.id, record, currentOrderItems);

    // Print Receipt
    onGenerateBill({
      ...selectedOrder,
      items: currentOrderItems,
      total: netPayable,
      discountAmount,
      isGstEnabled,
      gstRatePercent: effectiveGstRate,
      cgst,
      sgst,
      serviceCharge: serviceChargeAmount,
      packagingCharge,
      deliveryCharge
    });
  };

  const handlePreviewBill = () => {
    if (!selectedOrder) return;
    onGenerateBill({
      ...selectedOrder,
      items: currentOrderItems,
      total: netPayable,
      discountAmount,
      isGstEnabled,
      gstRatePercent: effectiveGstRate,
      cgst,
      sgst,
      serviceCharge: serviceChargeAmount,
      packagingCharge,
      deliveryCharge
    });
  };

  // Shift & Drawer Summary Statistics
  const shiftStats = useMemo(() => {
    const settledList = Object.values(settlements) as SettlementRecord[];
    let cashSales = 0;
    let cardSales = 0;
    let upiSales = 0;
    let totalRevenue = 0;
    let totalTax = 0;
    let totalDiscounts = 0;

    settledList.forEach(rec => {
      totalRevenue += rec.netPayable;
      totalTax += (rec.cgst + rec.sgst);
      totalDiscounts += rec.discountAmount;

      if (rec.paymentMethod === "cash") cashSales += rec.netPayable;
      if (rec.paymentMethod === "card") cardSales += rec.netPayable;
      if (rec.paymentMethod === "upi") upiSales += rec.netPayable;
    });

    const expectedCashInDrawer = startingCashFloat + cashSales;
    const counted = parseFloat(actualCashCounted) || 0;
    const cashVariance = counted - expectedCashInDrawer;

    return {
      totalOrdersSettled: settledList.length,
      totalRevenue,
      cashSales,
      cardSales,
      upiSales,
      totalTax,
      totalDiscounts,
      expectedCashInDrawer,
      cashVariance
    };
  }, [settlements, startingCashFloat, actualCashCounted]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto" id="cashier-pos-modal">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
        />

        <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-6xl w-full flex flex-col h-[94vh] max-h-[920px] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500 text-slate-950 rounded-xl font-bold shadow-xs">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base tracking-tight text-white">
                      Cashier & POS Billing Terminal
                    </h3>
                    <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                      Live POS Active
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Direct Manual Billing, Order Verification, Multi-Mode Settlement & Tax Invoices
                  </p>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex items-center gap-2">
                <div className="bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-slate-700">
                  {/* TAB 1: Live Order Settlement */}
                  <button
                    onClick={() => setActiveTab("settlement")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTab === "settlement"
                        ? "bg-emerald-500 text-slate-950 shadow-xs"
                        : "text-slate-300 hover:text-white"
                    }`}
                    id="pos-tab-settlement-btn"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    <span>Live Settlement ({orders.filter(o => !settlements[o.id]).length})</span>
                  </button>

                  {/* TAB 2: Direct Manual Billing */}
                  <button
                    onClick={() => setActiveTab("manual_billing")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTab === "manual_billing"
                        ? "bg-emerald-400 text-slate-950 shadow-md ring-2 ring-emerald-300"
                        : "text-emerald-400 hover:text-emerald-300 bg-emerald-950/40 border border-emerald-800/50"
                    }`}
                    id="pos-tab-manual-billing-btn"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>+ Manual Billing</span>
                  </button>

                  {/* TAB 3: Database Order History */}
                  <button
                    onClick={() => setActiveTab("order_history")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTab === "order_history"
                        ? "bg-emerald-500 text-slate-950 shadow-xs"
                        : "text-slate-300 hover:text-white"
                    }`}
                    id="pos-tab-order-history-btn"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Order History</span>
                  </button>

                  {/* TAB 4: Floor Tables */}
                  <button
                    onClick={() => setActiveTab("tables")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTab === "tables"
                        ? "bg-emerald-500 text-slate-950 shadow-xs"
                        : "text-slate-300 hover:text-white"
                    }`}
                    id="pos-tab-tables-btn"
                  >
                    <Coffee className="h-3.5 w-3.5" />
                    <span>Floor Tables</span>
                  </button>

                  {/* TAB 5: Shift Balance */}
                  <button
                    onClick={() => setActiveTab("shift_reconciliation")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTab === "shift_reconciliation"
                        ? "bg-emerald-500 text-slate-950 shadow-xs"
                        : "text-slate-300 hover:text-white"
                    }`}
                    id="pos-tab-reconciliation-btn"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Shift Drawer</span>
                  </button>
                </div>

                <button
                  onClick={onClose}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  id="close-pos-modal-btn"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* ======================================================== */}
            {/* TAB 2: MANUAL BILLING (DIRECT POS / WALK-IN)             */}
            {/* ======================================================== */}
            {activeTab === "manual_billing" && (
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-100">
                {/* LEFT: Menu Selector & Fast Catalog */}
                <div className="w-full md:w-5/12 border-r border-slate-200 bg-white flex flex-col shrink-0 overflow-hidden">
                  {/* Customer & Order Setup Header */}
                  <div className="p-3.5 border-b border-slate-200 bg-slate-50 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-emerald-600" />
                        Order Type & Customer Info
                      </span>
                      <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                        Direct POS
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex rounded-xl bg-slate-200 p-0.5">
                        <button
                          type="button"
                          onClick={() => setManualServiceType("dine-in")}
                          className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                            manualServiceType === "dine-in"
                              ? "bg-white text-emerald-900 shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          🍽️ Dine-In
                        </button>
                        <button
                          type="button"
                          onClick={() => setManualServiceType("take-away")}
                          className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                            manualServiceType === "take-away"
                              ? "bg-white text-emerald-900 shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          🥡 Takeaway
                        </button>
                      </div>

                      {manualServiceType === "dine-in" ? (
                        <div className="flex items-center bg-white border border-slate-300 rounded-xl px-2 py-1">
                          <span className="text-[11px] font-bold text-slate-500 mr-1.5">Table:</span>
                          <select
                            value={manualTableNumber}
                            onChange={(e) => setManualTableNumber(e.target.value)}
                            className="w-full text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(t => (
                              <option key={t} value={t.toString()}>Table #{t}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="flex items-center bg-white border border-slate-300 rounded-xl px-2 py-1">
                          <span className="text-[11px] font-bold text-slate-500 mr-1.5">Counter:</span>
                          <span className="text-xs font-bold text-slate-800">Express Pickup</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Customer Name (e.g. Walk-In Guest)"
                        value={manualCustomerName}
                        onChange={(e) => setManualCustomerName(e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-emerald-500"
                      />
                      <input
                        type="text"
                        placeholder="Phone Number (Optional)"
                        value={manualCustomerPhone}
                        onChange={(e) => setManualCustomerPhone(e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Menu Search & Category Filter */}
                  <div className="p-3 border-b border-slate-200 bg-white space-y-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search menu dishes by name or category..."
                        value={manualMenuSearch}
                        onChange={(e) => setManualMenuSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/20 font-medium"
                      />
                    </div>

                    {/* Category Scroll Filter */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                      {menuCategories.map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setManualSelectedCategory(cat)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                            manualSelectedCategory === cat
                              ? "bg-slate-900 text-white shadow-xs"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Custom Item Adder */}
                  <div className="p-2.5 bg-emerald-50/70 border-b border-emerald-200 space-y-1.5">
                    <span className="text-[11px] font-bold text-emerald-950 flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-emerald-600" />
                      Quick Custom / Non-Menu Food Item
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Item Name (e.g. Extra Butter Roti)"
                        value={manualCustomItemName}
                        onChange={(e) => setManualCustomItemName(e.target.value)}
                        className="flex-1 px-2 py-1 bg-white border border-emerald-300 rounded-lg text-xs font-medium"
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={manualCustomItemQty}
                        onChange={(e) => setManualCustomItemQty(parseInt(e.target.value) || 1)}
                        className="w-12 px-1.5 py-1 bg-white border border-emerald-300 rounded-lg text-xs font-bold font-mono text-center"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="₹ Price"
                        value={manualCustomItemPrice}
                        onChange={(e) => setManualCustomItemPrice(e.target.value)}
                        className="w-16 px-1.5 py-1 bg-white border border-emerald-300 rounded-lg text-xs font-bold font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomManualItem}
                        disabled={!manualCustomItemName.trim()}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold cursor-pointer"
                      >
                        + Add
                      </button>
                    </div>
                  </div>

                  {/* Menu Dishes List */}
                  <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                    {filteredCatalogDishes.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        No dishes match &quot;{manualMenuSearch}&quot;
                      </div>
                    ) : (
                      filteredCatalogDishes.map(dish => {
                        const inBill = manualItems.find(it => it.name.toLowerCase() === dish.name.toLowerCase());
                        return (
                          <div
                            key={dish.id}
                            className="p-2.5 bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 transition-all"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-xs text-slate-900 truncate">{dish.name}</div>
                              <div className="flex items-center gap-2 text-[10px] text-slate-500">
                                <span className="bg-slate-200 px-1.5 py-0.2 rounded font-medium">{dish.category || "Main"}</span>
                                <span className="font-mono font-bold text-emerald-700 text-xs">₹{dish.price.toFixed(2)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {inBill && (
                                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-emerald-600 text-white">
                                  {inBill.qty}x in bill
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleAddDishToManualBill(dish)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs transition-colors"
                              >
                                <Plus className="h-3 w-3" />
                                Add
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* RIGHT: Manual Bill Items & Live Price Details Workbench */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                  {/* Bill Items Breakdown with On-the-Fly Price Editing */}
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShoppingCart className="h-4 w-4 text-emerald-400" />
                        <h4 className="text-xs font-bold uppercase tracking-wider">
                          Bill Food Items ({manualItems.length})
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => setManualItems([])}
                        disabled={manualItems.length === 0}
                        className="text-[11px] font-bold text-rose-300 hover:text-rose-200 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" /> Clear Bill
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                            <th className="py-2.5 px-4 font-bold">Dish Item Name</th>
                            <th className="py-2.5 px-2 text-center font-bold min-w-[90px]">Qty</th>
                            <th className="py-2.5 px-3 text-center font-bold min-w-[170px]">Price (₹) [Cashier Editable]</th>
                            <th className="py-2.5 px-4 text-right font-bold">Total (₹)</th>
                            <th className="py-2.5 px-3 text-center font-bold w-12">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {manualItems.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-slate-400">
                                <Utensils className="h-8 w-8 mx-auto text-slate-300 mb-1" />
                                <p className="font-bold text-slate-600">Bill is empty</p>
                                <p className="text-[11px]">Click items on the left menu or add a custom dish above.</p>
                              </td>
                            </tr>
                          ) : (
                            manualItems.map((it, idx) => {
                              const isEdited = it.originalPrice !== undefined && it.price !== it.originalPrice;
                              return (
                                <tr key={idx} className={`hover:bg-slate-50/50 ${isEdited ? "bg-amber-50/30" : ""}`}>
                                  <td className="py-2.5 px-4">
                                    <div className="font-bold text-slate-800">{it.name}</div>
                                    {isEdited && (
                                      <div className="text-[10px] text-amber-700">
                                        <span className="line-through text-slate-400">₹{it.originalPrice}</span>
                                        <span className="font-bold ml-1">→ ₹{it.price}</span>
                                      </div>
                                    )}
                                  </td>

                                  {/* QTY */}
                                  <td className="py-2.5 px-2 text-center">
                                    <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateManualItemQty(idx, it.qty - 1)}
                                        className="w-5 h-5 flex items-center justify-center text-slate-600 hover:bg-white rounded hover:text-slate-900 font-bold"
                                      >
                                        <Minus className="h-3 w-3" />
                                      </button>
                                      <input
                                        type="number"
                                        min="1"
                                        value={it.qty}
                                        onChange={(e) => handleUpdateManualItemQty(idx, parseInt(e.target.value) || 1)}
                                        className="w-8 text-center bg-transparent font-mono font-bold text-xs text-slate-800 focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateManualItemQty(idx, it.qty + 1)}
                                        className="w-5 h-5 flex items-center justify-center text-slate-600 hover:bg-white rounded hover:text-slate-900 font-bold"
                                      >
                                        <Plus className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </td>

                                  {/* CASHIER PRICE OVERRIDE */}
                                  <td className="py-2.5 px-3 text-center">
                                    <div className="flex items-center justify-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleStepManualItemPrice(idx, -10)}
                                        className="px-1.5 py-1 text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md border border-slate-200 cursor-pointer"
                                        title="Decrease price by ₹10"
                                      >
                                        -10
                                      </button>
                                      <div className="flex items-center bg-white border border-slate-300 rounded-lg px-2 py-0.5 shadow-2xs">
                                        <span className="text-[11px] text-slate-400 font-bold mr-0.5">₹</span>
                                        <input
                                          type="number"
                                          min="0"
                                          value={it.price}
                                          onChange={(e) => handleUpdateManualItemPrice(idx, parseFloat(e.target.value) || 0)}
                                          className="w-16 font-mono font-bold text-xs text-slate-900 text-right focus:outline-none"
                                        />
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleStepManualItemPrice(idx, 10)}
                                        className="px-1.5 py-1 text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md border border-slate-200 cursor-pointer"
                                        title="Increase price by ₹10"
                                      >
                                        +10
                                      </button>
                                    </div>
                                  </td>

                                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                                    ₹{(it.price * it.qty).toFixed(2)}
                                  </td>

                                  <td className="py-2.5 px-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveManualItem(idx)}
                                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Discounts, Tax & Additional Surcharges Bar */}
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                    {/* 1. Discounts */}
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2 shadow-xs">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-800 uppercase flex items-center gap-1">
                          <Tag className="h-3.5 w-3.5 text-amber-500" />
                          Discount
                        </label>
                        {manualDiscountAmount > 0 && (
                          <span className="text-xs font-bold text-emerald-700 font-mono">
                            -₹{manualDiscountAmount.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          onClick={() => { setManualDiscountType("none"); setManualDiscountValue(0); }}
                          className={`py-1 rounded-lg text-[11px] font-bold border ${
                            manualDiscountType === "none" ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-600"
                          }`}
                        >
                          None
                        </button>
                        <button
                          type="button"
                          onClick={() => { setManualDiscountType("percent"); setManualDiscountValue(10); }}
                          className={`py-1 rounded-lg text-[11px] font-bold border ${
                            manualDiscountType === "percent" ? "bg-amber-500 text-slate-950 font-bold" : "bg-slate-50 text-slate-600"
                          }`}
                        >
                          % Off
                        </button>
                        <button
                          type="button"
                          onClick={() => { setManualDiscountType("flat"); setManualDiscountValue(50); }}
                          className={`py-1 rounded-lg text-[11px] font-bold border ${
                            manualDiscountType === "flat" ? "bg-amber-500 text-slate-950 font-bold" : "bg-slate-50 text-slate-600"
                          }`}
                        >
                          Flat ₹
                        </button>
                      </div>
                      {manualDiscountType !== "none" && (
                        <div className="flex gap-1.5 pt-1">
                          {(manualDiscountType === "percent" ? [5, 10, 15, 20] : [20, 50, 100, 200]).map(v => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setManualDiscountValue(v)}
                              className={`flex-1 py-0.5 rounded text-[10px] font-bold ${
                                manualDiscountValue === v ? "bg-amber-100 text-amber-900 border border-amber-300" : "bg-slate-100"
                              }`}
                            >
                              {manualDiscountType === "percent" ? `${v}%` : `₹${v}`}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 2. GST & Tax */}
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2 shadow-xs">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-800 uppercase flex items-center gap-1">
                          <Percent className="h-3.5 w-3.5 text-blue-600" />
                          GST Rate ({manualEffectiveGstRate}%)
                        </label>
                        <button
                          type="button"
                          onClick={() => setManualIsGstEnabled(!manualIsGstEnabled)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer ${
                            manualIsGstEnabled ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {manualIsGstEnabled ? "GST Active" : "GST Waived"}
                        </button>
                      </div>
                      {manualIsGstEnabled && (
                        <div className="grid grid-cols-4 gap-1">
                          {[0, 5, 12, 18].map(r => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => { setManualGstPreset(r); setManualCustomGstRate(""); }}
                              className={`py-1 rounded-lg text-[10px] font-bold border ${
                                manualEffectiveGstRate === r ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-600"
                              }`}
                            >
                              {r}%
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 3. Additional Charges */}
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2 shadow-xs">
                      <label className="text-[11px] font-bold text-slate-800 uppercase flex items-center gap-1">
                        <Package className="h-3.5 w-3.5 text-purple-600" />
                        Packaging / Service Fee
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <span className="text-[10px] text-slate-500 font-bold block">Packing (₹)</span>
                          <div className="flex gap-1 mt-0.5">
                            {[0, 20, 40].map(p => (
                              <button
                                key={p}
                                type="button"
                                onClick={() => setManualPackagingCharge(p)}
                                className={`flex-1 py-0.5 rounded text-[10px] font-bold ${
                                  manualPackagingCharge === p ? "bg-purple-600 text-white" : "bg-slate-100"
                                }`}
                              >
                                ₹{p}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] text-slate-500 font-bold block">Service (₹)</span>
                          <div className="flex gap-1 mt-0.5">
                            {[0, 30, 50].map(s => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => { setManualServiceChargeType(s > 0 ? "flat" : "none"); setManualServiceChargeValue(s); }}
                                className={`flex-1 py-0.5 rounded text-[10px] font-bold ${
                                  manualServiceChargeValue === s ? "bg-purple-600 text-white" : "bg-slate-100"
                                }`}
                              >
                                ₹{s}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ======================================================== */}
                  {/* LIVE PRICE DETAILS & TAX BREAKDOWN (USER HIGHLIGHT)     */}
                  {/* ======================================================== */}
                  <div className="bg-slate-950 text-white p-4 sm:p-5 rounded-2xl space-y-3 shadow-lg border border-slate-800">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Calculator className="h-4 w-4 text-emerald-400" />
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
                          Live Price Details & Tax Invoice Breakdown
                        </h4>
                      </div>
                      <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                        {manualIsGstEnabled ? `GST Tax @ ${manualEffectiveGstRate}%` : "GST Exempted (0%)"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>Gross Items Subtotal ({manualItems.length} items):</span>
                        <span className="font-mono font-bold">₹{manualSubtotal.toFixed(2)}</span>
                      </div>

                      {manualDiscountAmount > 0 ? (
                        <div className="flex justify-between text-amber-400 font-bold">
                          <span>Discount Applied:</span>
                          <span className="font-mono">-₹{manualDiscountAmount.toFixed(2)}</span>
                        </div>
                      ) : (
                        <div className="flex justify-between text-slate-400 text-[11px]">
                          <span>Discount Applied:</span>
                          <span>₹0.00</span>
                        </div>
                      )}

                      <div className="flex justify-between text-slate-300">
                        <span>Net Taxable Base Amount:</span>
                        <span className="font-mono font-bold">₹{manualTaxableAmount.toFixed(2)}</span>
                      </div>

                      {manualIsGstEnabled ? (
                        <>
                          <div className="flex justify-between text-slate-400 text-[11px]">
                            <span>CGST ({manualHalfGstRate.toFixed(1)}%):</span>
                            <span className="font-mono">₹{manualCgst.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-slate-400 text-[11px]">
                            <span>SGST ({manualHalfGstRate.toFixed(1)}%):</span>
                            <span className="font-mono">₹{manualSgst.toFixed(2)}</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between text-rose-400 text-[11px] font-semibold">
                          <span>GST Tax:</span>
                          <span>WAIVED (0%)</span>
                        </div>
                      )}

                      {manualPackagingCharge > 0 && (
                        <div className="flex justify-between text-purple-300 text-[11px]">
                          <span>Packaging Surcharge:</span>
                          <span className="font-mono">+₹{manualPackagingCharge.toFixed(2)}</span>
                        </div>
                      )}

                      {manualServiceChargeAmount > 0 && (
                        <div className="flex justify-between text-purple-300 text-[11px]">
                          <span>Service Charge:</span>
                          <span className="font-mono">+₹{manualServiceChargeAmount.toFixed(2)}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
                      <div>
                        <span className="text-xs font-bold text-slate-300 block">FINAL NET PAYABLE TOTAL</span>
                        <span className="text-[10px] text-slate-400">All Taxes & Custom Food Prices Included</span>
                      </div>
                      <span className="text-3xl font-extrabold font-mono text-emerald-400">
                        ₹{manualNetPayable.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Payment Selection & Settlement Action */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3.5 shadow-xs">
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Select Payment Mode
                    </label>

                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setManualPaymentMethod("cash")}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${
                          manualPaymentMethod === "cash"
                            ? "border-emerald-600 bg-emerald-50/70 text-emerald-950 ring-2 ring-emerald-500/20"
                            : "border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        <Banknote className="h-4 w-4 text-emerald-600" />
                        <div>
                          <div className="font-bold text-xs">Cash</div>
                          <div className="text-[10px] text-slate-500">Tender & Change</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setManualPaymentMethod("card")}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${
                          manualPaymentMethod === "card"
                            ? "border-blue-600 bg-blue-50/70 text-blue-950 ring-2 ring-blue-500/20"
                            : "border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        <CreditCard className="h-4 w-4 text-blue-600" />
                        <div>
                          <div className="font-bold text-xs">Card (POS)</div>
                          <div className="text-[10px] text-slate-500">Debit / Credit</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setManualPaymentMethod("upi")}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${
                          manualPaymentMethod === "upi"
                            ? "border-purple-600 bg-purple-50/70 text-purple-950 ring-2 ring-purple-500/20"
                            : "border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        <QrCode className="h-4 w-4 text-purple-600" />
                        <div>
                          <div className="font-bold text-xs">UPI QR</div>
                          <div className="text-[10px] text-slate-500">GPay / PhonePe</div>
                        </div>
                      </button>
                    </div>

                    {/* Cash Tendered Calculator */}
                    {manualPaymentMethod === "cash" && (
                      <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-950">Cash Received from Customer:</span>
                          {manualChangeToReturn > 0 && (
                            <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                              Change to Return: ₹{manualChangeToReturn.toFixed(2)}
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <div className="flex items-center bg-white border border-emerald-300 rounded-xl px-3 py-1.5 flex-1">
                            <span className="text-sm font-bold text-slate-500 mr-1.5">₹</span>
                            <input
                              type="number"
                              placeholder={manualNetPayable.toFixed(2)}
                              value={manualCashTendered}
                              onChange={(e) => setManualCashTendered(e.target.value)}
                              className="w-full font-mono font-bold text-sm text-slate-900 focus:outline-none"
                            />
                          </div>
                          {[100, 200, 500, 1000, 2000].map(amt => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => setManualCashTendered(amt.toString())}
                              className="px-2.5 py-1.5 bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 font-mono font-bold text-xs rounded-xl cursor-pointer"
                            >
                              ₹{amt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Execution Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleProcessManualOrder(false)}
                        disabled={manualItems.length === 0}
                        className="py-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 transition-all cursor-pointer flex items-center justify-center gap-2"
                        id="save-kitchen-manual-order-btn"
                      >
                        <Utensils className="h-4 w-4 text-amber-600" />
                        <span>Send to Kitchen Queue (Hold Bill)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleProcessManualOrder(true)}
                        disabled={manualItems.length === 0}
                        className="py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                        id="settle-print-manual-order-btn"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Settle & Print Receipt (₹{manualNetPayable.toFixed(2)})</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 1: LIVE ORDER SETTLEMENT                             */}
            {/* ======================================================== */}
            {activeTab === "settlement" && (
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-50">
                {/* LEFT SIDEBAR: Orders Queue */}
                <div className="w-full md:w-80 border-r border-slate-200 bg-white flex flex-col shrink-0">
                  {/* Top Action & Search */}
                  <div className="p-3 border-b border-slate-200 space-y-2 bg-slate-50/50">
                    <button
                      type="button"
                      onClick={() => setActiveTab("manual_billing")}
                      className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>+ Create Manual Walk-In Bill</span>
                    </button>

                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search order ID, table, or name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl text-[11px] font-bold">
                      <button
                        onClick={() => setFilterStatus("pending")}
                        className={`py-1 rounded-lg transition-all text-center cursor-pointer ${
                          filterStatus === "pending"
                            ? "bg-white text-emerald-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Pending ({orders.filter(o => !settlements[o.id]).length})
                      </button>
                      <button
                        onClick={() => setFilterStatus("settled")}
                        className={`py-1 rounded-lg transition-all text-center cursor-pointer ${
                          filterStatus === "settled"
                            ? "bg-white text-emerald-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Settled ({Object.keys(settlements).length})
                      </button>
                      <button
                        onClick={() => setFilterStatus("all")}
                        className={`py-1 rounded-lg transition-all text-center cursor-pointer ${
                          filterStatus === "all"
                            ? "bg-white text-emerald-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        All ({orders.length})
                      </button>
                    </div>
                  </div>

                  {/* Orders List */}
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                    {filteredOrders.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 space-y-3">
                        <Receipt className="h-10 w-10 mx-auto text-slate-300" />
                        <div>
                          <p className="text-xs font-bold text-slate-700">No active orders in queue</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Click below to start direct manual billing.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("manual_billing")}
                          className="px-3.5 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Plus className="h-3.5 w-3.5" /> Start Manual Bill
                        </button>
                      </div>
                    ) : (
                      filteredOrders.map(ord => {
                        const isSelected = selectedOrder?.id === ord.id;
                        const isSettled = Boolean(settlements[ord.id]);
                        const settlementRec = settlements[ord.id];

                        return (
                          <div
                            key={ord.id}
                            onClick={() => setSelectedOrderId(ord.id)}
                            className={`p-3.5 transition-all cursor-pointer border-l-4 ${
                              isSelected
                                ? "bg-emerald-50/60 border-l-emerald-600"
                                : "hover:bg-slate-50 border-l-transparent"
                            }`}
                            id={`pos-order-item-${ord.id}`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-mono text-xs font-extrabold text-slate-900">
                                {ord.id}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {ord.timestamp}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                              <span className="font-bold text-slate-800">
                                {ord.serviceType === "dine-in" ? `Table #${ord.details?.tableNumber || "1"}` : "Takeaway"}
                              </span>
                              <span className="text-slate-500 font-medium truncate max-w-[110px]">
                                {ord.details?.customerName || "Guest"}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-bold text-emerald-800">
                                ₹{(ord.total || 0).toFixed(2)}
                              </span>

                              {isSettled ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                                  <Check className="h-3 w-3" />
                                  Settled ({settlementRec?.paymentMethod.toUpperCase()})
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                                  <Clock className="h-3 w-3 animate-pulse" />
                                  Unsettled
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* RIGHT PANEL: Order Settlement Workbench */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                  {!selectedOrder ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 p-8">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                        <Calculator className="h-8 w-8" />
                      </div>
                      <div className="text-center max-w-sm space-y-1">
                        <p className="text-sm font-bold text-slate-800">No Order Selected</p>
                        <p className="text-xs text-slate-500">
                          Select an order from the queue on the left or create a new manual bill for walk-in dining or counter pickup.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("manual_billing")}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2 cursor-pointer"
                      >
                        <PlusCircle className="h-4 w-4" />
                        <span>Start Manual Walk-In Billing</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Top Order Summary Card */}
                      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-lg font-extrabold text-slate-900 font-mono">
                              {selectedOrder.id}
                            </h4>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                              {selectedOrder.serviceType === "dine-in" ? `Dine-In • Table #${selectedOrder.details?.tableNumber || "1"}` : "Takeaway Order"}
                            </span>
                            {currentSettlement && (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
                                ✓ Paid via {currentSettlement.paymentMethod.toUpperCase()}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                            <span>Customer: <strong className="text-slate-800">{selectedOrder.details?.customerName || "Walk-in Guest"}</strong></span>
                            {selectedOrder.details?.contactNumber && (
                              <span>Phone: <strong className="text-slate-800">{selectedOrder.details.contactNumber}</strong></span>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onGenerateBill(selectedOrder)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            <Printer className="h-3.5 w-3.5 text-slate-600" />
                            <span>Reprint Thermal Bill</span>
                          </button>
                        </div>
                      </div>

                      {/* Items Breakdown Table with Cashier Price & Qty Override */}
                      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Utensils className="h-3.5 w-3.5 text-emerald-600" />
                              Order Food Items ({currentOrderItems.length})
                            </h5>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                              <Edit3 className="h-2.5 w-2.5" />
                              Cashier Price & Item Override Active
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {hasModifiedItems && (
                              <button
                                type="button"
                                onClick={handleResetAllItems}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Reset Original Prices
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setIsAddingDish(!isAddingDish)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                            >
                              <Plus className="h-3 w-3" />
                              {isAddingDish ? "Close Item Form" : "Add Extra Dish"}
                            </button>
                          </div>
                        </div>

                        {/* Expandable Add Custom Dish / Food Item Form */}
                        {isAddingDish && (
                          <div className="p-3.5 bg-emerald-50/70 border-b border-emerald-200 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                                Add Custom Food Item or Extra Dish to Bill
                              </span>
                              <span className="text-[10px] text-emerald-700 font-medium">Instant calculation into subtotal & tax</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                              <div className="sm:col-span-6">
                                <input
                                  type="text"
                                  placeholder="Item Name (e.g. Extra Butter Roti, Cold Drink, Special Dessert)"
                                  value={newDishName}
                                  onChange={(e) => setNewDishName(e.target.value)}
                                  className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-emerald-500"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <div className="flex items-center bg-white border border-emerald-300 rounded-xl px-2 py-1">
                                  <span className="text-[11px] text-slate-500 font-bold mr-1">Qty:</span>
                                  <input
                                    type="number"
                                    min="1"
                                    value={newDishQty}
                                    onChange={(e) => setNewDishQty(Math.max(1, parseInt(e.target.value) || 1))}
                                    className="w-full bg-transparent text-xs font-mono font-bold text-slate-800 text-center focus:outline-none"
                                  />
                                </div>
                              </div>
                              <div className="sm:col-span-2">
                                <div className="flex items-center bg-white border border-emerald-300 rounded-xl px-2 py-1">
                                  <span className="text-[11px] text-slate-500 font-bold mr-1">₹</span>
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    placeholder="Price"
                                    value={newDishPrice}
                                    onChange={(e) => setNewDishPrice(e.target.value)}
                                    className="w-full bg-transparent text-xs font-mono font-bold text-slate-800 focus:outline-none"
                                  />
                                </div>
                              </div>
                              <div className="sm:col-span-2 flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={handleAddNewDish}
                                  disabled={!newDishName.trim()}
                                  className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer text-center"
                                >
                                  + Add
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                                <th className="py-2.5 px-4 font-bold">Dish Item & Customization</th>
                                <th className="py-2.5 px-2 text-center font-bold min-w-[100px]">Qty</th>
                                <th className="py-2.5 px-3 text-center font-bold min-w-[170px]">Unit Price (₹)</th>
                                <th className="py-2.5 px-4 text-right font-bold">Item Total</th>
                                <th className="py-2.5 px-3 text-center font-bold w-12">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {currentOrderItems.length === 0 ? (
                                <tr>
                                  <td colSpan={5} className="py-6 text-center text-slate-400">
                                    No items in bill. Click &quot;Add Extra Dish&quot; above to add items.
                                  </td>
                                </tr>
                              ) : (
                                currentOrderItems.map((it, idx) => {
                                  const isPriceEdited = it.originalPrice !== undefined && it.price !== it.originalPrice;
                                  return (
                                    <tr key={idx} className={`hover:bg-slate-50/50 transition-colors ${isPriceEdited ? "bg-amber-50/30" : ""}`}>
                                      <td className="py-2.5 px-4">
                                        <div className="font-semibold text-slate-800">{it.name}</div>
                                        {isPriceEdited && (
                                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-amber-700">
                                            <span className="line-through text-slate-400">Orig: ₹{it.originalPrice?.toFixed(2)}</span>
                                            <span className="font-bold">→ Modified: ₹{it.price.toFixed(2)}</span>
                                            <button
                                              type="button"
                                              onClick={() => handleResetItemPrice(idx)}
                                              className="text-amber-800 hover:underline font-bold ml-1 cursor-pointer flex items-center gap-0.5"
                                            >
                                              <RotateCcw className="h-2.5 w-2.5" /> Revert
                                            </button>
                                          </div>
                                        )}
                                      </td>

                                      {/* QTY CONTROLS */}
                                      <td className="py-2.5 px-2 text-center">
                                        <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                                          <button
                                            type="button"
                                            onClick={() => handleUpdateItemQty(idx, it.qty - 1)}
                                            className="w-5 h-5 flex items-center justify-center text-slate-600 hover:bg-white rounded hover:text-slate-900 cursor-pointer font-bold"
                                          >
                                            <Minus className="h-3 w-3" />
                                          </button>
                                          <input
                                            type="number"
                                            min="1"
                                            value={it.qty}
                                            onChange={(e) => handleUpdateItemQty(idx, parseInt(e.target.value) || 1)}
                                            className="w-8 text-center bg-transparent font-mono font-bold text-xs text-slate-800 focus:outline-none"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => handleUpdateItemQty(idx, it.qty + 1)}
                                            className="w-5 h-5 flex items-center justify-center text-slate-600 hover:bg-white rounded hover:text-slate-900 cursor-pointer font-bold"
                                          >
                                            <Plus className="h-3 w-3" />
                                          </button>
                                        </div>
                                      </td>

                                      {/* CASHIER EDITABLE FOOD PRICE */}
                                      <td className="py-2.5 px-3 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() => handleStepItemPrice(idx, -10)}
                                            className="px-1.5 py-1 text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md border border-slate-200 cursor-pointer transition-colors"
                                          >
                                            -10
                                          </button>

                                          <div className="flex items-center bg-white border border-slate-300 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500 rounded-lg px-2 py-0.5 shadow-2xs">
                                            <span className="text-[11px] text-slate-400 font-bold mr-0.5">₹</span>
                                            <input
                                              type="number"
                                              min="0"
                                              step="1"
                                              value={it.price}
                                              onChange={(e) => handleUpdateItemPrice(idx, parseFloat(e.target.value) || 0)}
                                              className="w-16 font-mono font-bold text-xs text-slate-900 text-right focus:outline-none"
                                            />
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => handleStepItemPrice(idx, 10)}
                                            className="px-1.5 py-1 text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md border border-slate-200 cursor-pointer transition-colors"
                                          >
                                            +10
                                          </button>
                                        </div>
                                      </td>

                                      <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                                        ₹{(it.price * it.qty).toFixed(2)}
                                      </td>

                                      <td className="py-2.5 px-3 text-center">
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveItem(idx)}
                                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Discount, GST Rate & Additional Charges Control */}
                      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                        {/* 1. Discount Module */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 shadow-xs">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Tag className="h-4 w-4 text-amber-500" />
                              Apply Discount
                            </label>
                            {discountAmount > 0 && (
                              <span className="text-xs font-bold text-emerald-700 font-mono">
                                -₹{discountAmount.toFixed(2)}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={() => { setDiscountType("none"); setDiscountValue(0); }}
                              className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                discountType === "none"
                                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                              }`}
                            >
                              None
                            </button>
                            <button
                              type="button"
                              onClick={() => { setDiscountType("percent"); setDiscountValue(10); }}
                              className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                                discountType === "percent"
                                  ? "bg-amber-500 text-slate-950 border-amber-600 shadow-xs"
                                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                              }`}
                            >
                              <Percent className="h-3 w-3" />
                              Percent (%)
                            </button>
                            <button
                              type="button"
                              onClick={() => { setDiscountType("flat"); setDiscountValue(50); }}
                              className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                                discountType === "flat"
                                  ? "bg-amber-500 text-slate-950 border-amber-600 shadow-xs"
                                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                              }`}
                            >
                              Flat (₹)
                            </button>
                          </div>

                          {discountType !== "none" && (
                            <div className="pt-1 space-y-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] text-slate-500 font-bold uppercase">Presets:</span>
                                {discountType === "percent" ? (
                                  [5, 10, 15, 20].map(p => (
                                    <button
                                      key={p}
                                      type="button"
                                      onClick={() => setDiscountValue(p)}
                                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                                        discountValue === p
                                          ? "bg-amber-100 text-amber-900 border border-amber-300"
                                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                      }`}
                                    >
                                      {p}%
                                    </button>
                                  ))
                                ) : (
                                  [20, 50, 100, 200].map(v => (
                                    <button
                                      key={v}
                                      type="button"
                                      onClick={() => setDiscountValue(v)}
                                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                                        discountValue === v
                                          ? "bg-amber-100 text-amber-900 border border-amber-300"
                                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                      }`}
                                    >
                                      ₹{v}
                                    </button>
                                  ))
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* 2. GST / Tax Rate Configuration */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 shadow-xs">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Percent className="h-4 w-4 text-blue-600" />
                              GST Tax Settings
                            </label>
                            <button
                              type="button"
                              onClick={() => setIsGstEnabled(!isGstEnabled)}
                              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold cursor-pointer transition-all ${
                                isGstEnabled 
                                  ? "bg-emerald-100 text-emerald-900 border border-emerald-300" 
                                  : "bg-rose-100 text-rose-800 border border-rose-300"
                              }`}
                            >
                              {isGstEnabled ? <ToggleRight className="h-4 w-4 text-emerald-700" /> : <ToggleLeft className="h-4 w-4 text-rose-700" />}
                              <span>{isGstEnabled ? "GST Active" : "GST Waived (0%)"}</span>
                            </button>
                          </div>

                          {isGstEnabled && (
                            <div className="grid grid-cols-4 gap-1.5">
                              {[
                                { rate: 0, label: "0% (Exempt)" },
                                { rate: 5, label: "5% (Rest.)" },
                                { rate: 12, label: "12% (AC)" },
                                { rate: 18, label: "18% (Lux)" }
                              ].map(item => (
                                <button
                                  key={item.rate}
                                  type="button"
                                  onClick={() => {
                                    setGstPreset(item.rate);
                                    setCustomGstRate("");
                                  }}
                                  className={`py-1.5 px-1 rounded-xl text-center text-xs font-bold border transition-all cursor-pointer ${
                                    customGstRate === "" && gstPreset === item.rate
                                      ? "bg-blue-600 text-white border-blue-700 shadow-xs"
                                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                                  }`}
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 3. Additional Surcharges & Fees */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 shadow-xs">
                          <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <SlidersHorizontal className="h-4 w-4 text-purple-600" />
                            Additional Charges
                          </label>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 block mb-1">Packaging (₹)</span>
                              <div className="flex gap-1">
                                {[0, 20, 50].map(v => (
                                  <button
                                    key={v}
                                    type="button"
                                    onClick={() => setPackagingCharge(v)}
                                    className={`flex-1 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                      packagingCharge === v ? "bg-purple-600 text-white" : "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    ₹{v}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <span className="text-[10px] font-bold text-slate-500 block mb-1">Service (₹)</span>
                              <div className="flex gap-1">
                                {[0, 30, 50].map(v => (
                                  <button
                                    key={v}
                                    type="button"
                                    onClick={() => { setServiceChargeType(v > 0 ? "flat" : "none"); setServiceChargeValue(v); }}
                                    className={`flex-1 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                      serviceChargeValue === v ? "bg-purple-600 text-white" : "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    ₹{v}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Tax Invoice Live Calculation & Summary Card */}
                      <div className="bg-slate-950 text-white p-5 rounded-2xl space-y-2.5 shadow-lg border border-slate-800">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                            Live Price Details & Tax Invoice Breakdown
                          </h5>
                          <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                            {isGstEnabled ? `GST Tax @ ${effectiveGstRate}%` : "GST Exempted (0%)"}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                          <div className="flex justify-between text-slate-300">
                            <span>Food Subtotal ({currentOrderItems.length} items):</span>
                            <span className="font-mono font-bold">₹{subtotal.toFixed(2)}</span>
                          </div>

                          {discountAmount > 0 && (
                            <div className="flex justify-between text-amber-400 font-bold">
                              <span>Discount Applied:</span>
                              <span className="font-mono">-₹{discountAmount.toFixed(2)}</span>
                            </div>
                          )}

                          <div className="flex justify-between text-slate-300">
                            <span>Taxable Base:</span>
                            <span className="font-mono">₹{taxableAmount.toFixed(2)}</span>
                          </div>

                          {isGstEnabled ? (
                            <>
                              <div className="flex justify-between text-slate-400 text-[11px]">
                                <span>CGST ({halfGstRate.toFixed(1)}%):</span>
                                <span className="font-mono">₹{cgst.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between text-slate-400 text-[11px]">
                                <span>SGST ({halfGstRate.toFixed(1)}%):</span>
                                <span className="font-mono">₹{sgst.toFixed(2)}</span>
                              </div>
                            </>
                          ) : (
                            <div className="flex justify-between text-rose-400 text-[11px] font-semibold italic">
                              <span>GST Tax:</span>
                              <span>WAIVED (0%)</span>
                            </div>
                          )}

                          {packagingCharge > 0 && (
                            <div className="flex justify-between text-purple-300 text-[11px]">
                              <span>Packaging Charge:</span>
                              <span className="font-mono">+₹{packagingCharge.toFixed(2)}</span>
                            </div>
                          )}

                          {serviceChargeAmount > 0 && (
                            <div className="flex justify-between text-purple-300 text-[11px]">
                              <span>Service Charge:</span>
                              <span className="font-mono">+₹{serviceChargeAmount.toFixed(2)}</span>
                            </div>
                          )}

                          {deliveryCharge > 0 && (
                            <div className="flex justify-between text-purple-300 text-[11px]">
                              <span>Delivery Fee:</span>
                              <span className="font-mono">+₹{deliveryCharge.toFixed(2)}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
                          <div>
                            <span className="text-xs font-bold text-slate-300 block">NET PAYABLE TOTAL AMOUNT</span>
                            <span className="text-[10px] text-slate-400 font-normal">Includes Food, GST, Discounts & Charges</span>
                          </div>
                          <span className="text-3xl font-extrabold font-mono text-emerald-400">
                            ₹{netPayable.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Multi-Mode Payment Settlement Section */}
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-xs">
                        <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Select Multi-Mode Payment Settlement Method
                        </label>

                        <div className="grid grid-cols-3 gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedPaymentMethod("cash")}
                            className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                              selectedPaymentMethod === "cash"
                                ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20"
                                : "border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            <Banknote className="h-5 w-5 text-emerald-600 shrink-0" />
                            <div>
                              <div className="font-bold text-xs">Cash Desk</div>
                              <div className="text-[10px] text-slate-500">Tender & Change</div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedPaymentMethod("card")}
                            className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                              selectedPaymentMethod === "card"
                                ? "border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-500/20"
                                : "border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            <CreditCard className="h-5 w-5 text-blue-600 shrink-0" />
                            <div>
                              <div className="font-bold text-xs">Credit/Debit Card</div>
                              <div className="text-[10px] text-slate-500">Swipe/Chip POS</div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedPaymentMethod("upi")}
                            className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                              selectedPaymentMethod === "upi"
                                ? "border-purple-600 bg-purple-50 text-purple-950 ring-2 ring-purple-500/20"
                                : "border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            <QrCode className="h-5 w-5 text-purple-600 shrink-0" />
                            <div>
                              <div className="font-bold text-xs">UPI Digital QR</div>
                              <div className="text-[10px] text-slate-500">GPay/PhonePe</div>
                            </div>
                          </button>
                        </div>

                        {/* Cash Payment Details */}
                        {selectedPaymentMethod === "cash" && (
                          <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-emerald-950">Cash Received from Customer:</span>
                              {changeToReturn > 0 && (
                                <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-lg border border-emerald-300">
                                  Change to Return: ₹{changeToReturn.toFixed(2)}
                                </span>
                              )}
                            </div>

                            <div className="flex gap-2">
                              <div className="flex items-center bg-white border border-emerald-300 rounded-xl px-3 py-1.5 flex-1 shadow-2xs">
                                <span className="text-sm font-bold text-slate-500 mr-2">₹</span>
                                <input
                                  type="number"
                                  placeholder={netPayable.toFixed(2)}
                                  value={cashTendered}
                                  onChange={(e) => setCashTendered(e.target.value)}
                                  className="w-full font-mono font-bold text-sm text-slate-900 focus:outline-none"
                                />
                              </div>
                              {[100, 200, 500, 1000, 2000].map(amt => (
                                <button
                                  key={amt}
                                  type="button"
                                  onClick={() => setCashTendered(amt.toString())}
                                  className="px-3 py-1.5 bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 font-mono font-bold text-xs rounded-xl cursor-pointer"
                                >
                                  ₹{amt}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Final Settlement Execution Action Buttons */}
                        <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <button
                            type="button"
                            onClick={handlePreviewBill}
                            className="sm:col-span-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 transition-all cursor-pointer flex items-center justify-center gap-2"
                            id="preview-bill-btn"
                          >
                            <Printer className="h-4 w-4 text-slate-600" />
                            <span>Preview / Print Bill</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleProcessSettlement}
                            className="sm:col-span-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                            id="process-settlement-btn"
                          >
                            <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                            <span>Complete Settlement (₹{netPayable.toFixed(2)})</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 3: SHIFT BALANCE & RECONCILIATION                   */}
            {/* ======================================================== */}
            {activeTab === "shift_reconciliation" && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Settled Invoices
                    </span>
                    <span className="text-2xl font-black text-slate-900 mt-1 block">
                      {shiftStats.totalOrdersSettled}
                    </span>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">
                      Total Cash Sales
                    </span>
                    <span className="text-2xl font-black text-emerald-700 font-mono mt-1 block">
                      ₹{shiftStats.cashSales.toFixed(2)}
                    </span>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                      Card / Digital Sales
                    </span>
                    <span className="text-2xl font-black text-blue-700 font-mono mt-1 block">
                      ₹{(shiftStats.cardSales + shiftStats.upiSales).toFixed(2)}
                    </span>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">
                      Gross Settlement
                    </span>
                    <span className="text-2xl font-black text-purple-700 font-mono mt-1 block">
                      ₹{shiftStats.totalRevenue.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Drawer Balancing Card */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-xs">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Wallet className="h-4.5 w-4.5 text-emerald-600" />
                      Physical Cash Drawer Audit
                    </h4>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                          Opening Shift Cash Float (₹)
                        </label>
                        <input
                          type="number"
                          value={startingCashFloat}
                          onChange={(e) => setStartingCashFloat(parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-xs"
                        />
                      </div>

                      <div className="flex justify-between py-2 border-y border-slate-100 font-semibold text-slate-700">
                        <span>Expected Cash in Drawer:</span>
                        <span className="font-mono font-bold text-slate-900">
                          ₹{shiftStats.expectedCashInDrawer.toFixed(2)}
                        </span>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                          Actual Physical Cash Counted (₹)
                        </label>
                        <input
                          type="number"
                          value={actualCashCounted}
                          onChange={(e) => setActualCashCounted(e.target.value)}
                          className="w-full px-3 py-2 bg-emerald-50/50 border border-emerald-300 rounded-xl font-mono font-bold text-sm text-emerald-950 focus:outline-emerald-500"
                        />
                      </div>

                      {shiftStats.cashVariance !== 0 && (
                        <div className={`p-3 rounded-xl border flex items-center justify-between ${
                          shiftStats.cashVariance > 0 
                            ? "bg-emerald-50 border-emerald-200 text-emerald-900" 
                            : "bg-rose-50 border-rose-200 text-rose-900"
                        }`}>
                          <span className="font-bold text-xs">
                            {shiftStats.cashVariance > 0 ? "Cash Surplus (+)" : "Cash Shortage (-)"}
                          </span>
                          <span className="font-mono font-extrabold text-sm">
                            ₹{Math.abs(shiftStats.cashVariance).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Shift Summary Report & Print */}
                  <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-4 shadow-md flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                        <h4 className="font-bold text-white text-sm flex items-center gap-2">
                          <FileText className="h-4.5 w-4.5 text-emerald-400" />
                          Daily Shift Balance Summary Report
                        </h4>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date().toLocaleDateString()}
                        </span>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between text-slate-300">
                          <span>Total Orders Processed</span>
                          <span className="font-bold text-white">{shiftStats.totalOrdersSettled}</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span>Gross Sales Revenue</span>
                          <span className="font-mono text-emerald-400 font-bold">₹{shiftStats.totalRevenue.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span>Total Discounts Given</span>
                          <span className="font-mono text-amber-400">₹{shiftStats.totalDiscounts.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span>Total Taxes Collected (GST)</span>
                          <span className="font-mono text-slate-300">₹{shiftStats.totalTax.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          window.print();
                        }}
                        className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                        id="print-shift-report-btn"
                      >
                        <Printer className="h-4 w-4" />
                        <span>Print Shift Balance & Reconciliation Report</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 3: ORDER HISTORY (SEARCH, PAGINATION & TAX AUDIT)     */}
            {/* ======================================================== */}
            {activeTab === "order_history" && (
              <CashierOrderHistory
                orders={orders}
                settlements={settlements}
                onViewBill={(ord) => onGenerateBill(ord)}
              />
            )}

            {/* ======================================================== */}
            {/* TAB 4: FLOOR TABLES MANAGEMENT & LIVE OCCUPANCY          */}
            {/* ======================================================== */}
            {activeTab === "tables" && (
              <TableManagementView
                tables={propTables && propTables.length > 0 ? propTables : Array.from({ length: 20 }, (_, i) => {
                  const num = (i + 1).toString();
                  const section = i < 8 ? "Main Hall" : (i < 12 ? "Garden Patio" : (i < 16 ? "Terrace Lounge" : "VIP Cabin"));
                  return {
                    id: `table-${num}`,
                    table_number: num,
                    name: `Table ${num} (${section})`,
                    capacity: i % 3 === 0 ? 6 : (i % 2 === 0 ? 4 : 2),
                    status: "AVAILABLE",
                    area: section,
                    section: section,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                  } as RestaurantTable;
                })}
                orders={orders}
                settlements={settlements}
                onSelectTableForBilling={(tableNum, activeOrder) => {
                  if (activeOrder) {
                    setSelectedOrderId(activeOrder.id);
                    setActiveTab("settlement");
                  } else {
                    setManualTableNumber(tableNum);
                    setManualServiceType("dine-in");
                    setActiveTab("manual_billing");
                  }
                }}
                onViewBillReceipt={(ord) => onGenerateBill(ord)}
              />
            )}
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
