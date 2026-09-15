import { useState, useEffect, useCallback, useMemo, FormEvent, useRef } from "react";
import { MenuItem, ApiLog, RestaurantTable, ShiftCashDrawer, CashierProfile } from "./types";
import StatsDashboard from "./components/StatsDashboard";
import DishCard from "./components/DishCard";
import DishFormModal from "./components/DishFormModal";
import OrderDetailsModal, { OrderDetails } from "./components/OrderDetailsModal";
import CustomerLoginModal, { CustomerProfile } from "./components/CustomerLoginModal";
import BookTableModal, { TableBooking } from "./components/BookTableModal";
import BillReceiptModal, { BillOrder } from "./components/BillReceiptModal";
import EditOrderModal, { PlacedOrder, OrderStatus } from "./components/EditOrderModal";
import CashierPosModal, { SettlementRecord } from "./components/CashierPosModal";
import CustomerOrderHistoryModal from "./components/CustomerOrderHistoryModal";
import KitchenHistoryModal from "./components/KitchenHistoryModal";
import ManagerAnalyticsModal from "./components/ManagerAnalyticsModal";
import ManagerDashboardView from "./components/ManagerDashboardView";
import ManagerAuthModal from "./components/ManagerAuthModal";
import AuthPage from "./components/AuthPage";
import BistroApp from "./components/bistro/BistroApp";
import { signInWithGoogle, logOutCustomer } from "./lib/authService";
import { 
  subscribeToMenuItems, 
  subscribeToOrders, 
  subscribeToBookings, 
  subscribeToSettlements,
  subscribeToTables,
  subscribeToShiftDrawers,
  saveMenuItemToFirestore,
  deleteMenuItemFromFirestore,
  saveOrderToFirestore,
  updateOrderStatusInFirestore,
  saveBookingToFirestore,
  saveSettlementToFirestore,
  deleteSettlementFromFirestore,
  saveShiftDrawerToFirestore,
  saveTableToFirestore,
  clearAllDatabaseDataFromFirestore,
  clearAllOrdersFromDatabase,
  normalizeOrderData,
  deduplicateOrders
} from "./lib/firebaseDb";
import { 
  Plus, 
  Search, 
  Server, 
  CheckCircle,
  AlertCircle,
  X,
  Coffee,
  ChevronDown,
  ShoppingBag,
  ChefHat,
  User,
  LogIn,
  LogOut,
  Receipt,
  Utensils,
  Calendar,
  FileText,
  UtensilsCrossed,
  Printer,
  Edit3,
  Clock,
  BellRing,
  CheckCircle2,
  Sparkles,
  Calculator,
  Banknote,
  CreditCard,
  Cloud,
  Database,
  Radio,
  TrendingUp,
  BarChart2,
  Coins,
  Scale,
  ShieldCheck,
  Shield,
  Lock
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const CATEGORIES = ["All", "Biryani", "Starters", "Mains", "Curries", "Breads", "Fried Rice", "Noodles", "Snacks", "Desserts", "Beverages", "Sides"];

export default function App() {
  // Core states
  const [isKitchen, setIsKitchen] = useState(false); // Customer View by default
  const [tray, setTray] = useState<Record<string, number>>({}); // Customer tray
  const [items, setItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "price-asc" | "price-desc" | "stock">("name");
  
  const [loading, setLoading] = useState(true);
  const [apiLogs, setApiLogs] = useState<ApiLog[]>([]);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Customer Authentication state
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(() => {
    try {
      const saved = localStorage.getItem("customer_profile");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isCustomerLoginOpen, setIsCustomerLoginOpen] = useState(false);
  const [isAuthPageActive, setIsAuthPageActive] = useState(false);
  const [authPageMode, setAuthPageMode] = useState<"signin" | "signup">("signin");
  const [isBookTableOpen, setIsBookTableOpen] = useState(false);
  const [tableBookings, setTableBookings] = useState<TableBooking[]>([]);
  const [activeBillOrder, setActiveBillOrder] = useState<BillOrder | null>(null);
  const [isBillReceiptOpen, setIsBillReceiptOpen] = useState(false);

  const isPlacingOrderRef = useRef(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [placedOrders, setPlacedOrders] = useState<PlacedOrder[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [settlements, setSettlements] = useState<Record<string, SettlementRecord>>({});
  const [showOrderHistory, setShowOrderHistory] = useState(false);
  const [isCustomerHistoryOpen, setIsCustomerHistoryOpen] = useState(false);
  const [isKitchenHistoryOpen, setIsKitchenHistoryOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<PlacedOrder | null>(null);
  const [isEditOrderOpen, setIsEditOrderOpen] = useState(false);
  const [isCashierPosOpen, setIsCashierPosOpen] = useState(false);
  const [shiftDrawers, setShiftDrawers] = useState<ShiftCashDrawer[]>([]);
  const [isManagerAnalyticsOpen, setIsManagerAnalyticsOpen] = useState(false);
  const [isPrepaidOnly, setIsPrepaidOnly] = useState(false);
  const [myCustomerOrderIds, setMyCustomerOrderIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("my_customer_order_ids");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // URL / Path Manager, Kitchen & Cashier Guard states
  const [isManagerPath, setIsManagerPath] = useState(false);
  const [isManagerAuthenticated, setIsManagerAuthenticated] = useState(() => {
    return sessionStorage.getItem("manager_authenticated") === "true" ||
           sessionStorage.getItem("admin_authenticated") === "true";
  });
  const [isManager, setIsManager] = useState(false);
  const [isManagerLoginModalOpen, setIsManagerLoginModalOpen] = useState(false);
  const [managerLoginId, setManagerLoginId] = useState("");
  const [managerLoginPass, setManagerLoginPass] = useState("");

  const [isKitchenPath, setIsKitchenPath] = useState(false);
  const [isKitchenAuthenticated, setIsKitchenAuthenticated] = useState(() => {
    return sessionStorage.getItem("kitchen_authenticated") === "true" ||
           sessionStorage.getItem("admin_authenticated") === "true";
  });
  const [loginId, setLoginId] = useState("");
  const [loginPass, setLoginPass] = useState("");

  const [isCashierPath, setIsCashierPath] = useState(false);
  const [isCashierAuthenticated, setIsCashierAuthenticated] = useState(() => {
    return sessionStorage.getItem("cashier_authenticated") === "true" ||
           sessionStorage.getItem("admin_authenticated") === "true";
  });
  const [cashierLoginId, setCashierLoginId] = useState("");
  const [cashierLoginPass, setCashierLoginPass] = useState("");

  // Cashier Operator Profile (Manager can edit)
  const [cashierProfile, setCashierProfile] = useState<CashierProfile>(() => {
    try {
      const saved = localStorage.getItem("tableos_cashier_profile");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // ignore
    }
    return {
      name: "Rahul Sharma",
      stationId: "Station 01",
      role: "Lead Cashier & Billing Officer",
      employeeId: "EMP-4091",
      shift: "Morning / General (10:00 AM - 06:00 PM)",
      phone: "+91 98765 43210",
      email: "cashier@tableos.internal",
      assignedTables: "Ground Floor (T01 - T18)"
    };
  });

  const handleUpdateCashierProfile = (newProfile: CashierProfile) => {
    setCashierProfile(newProfile);
    try {
      localStorage.setItem("tableos_cashier_profile", JSON.stringify(newProfile));
    } catch (e) {
      // ignore
    }
    showToast(`Cashier profile updated for ${newProfile.name}`, "success");
  };

  // Active unsettled bill for current customer (for same bill consolidation)
  const activeExistingBill = useMemo(() => {
    return placedOrders.find(ord => {
      const isSettled = Boolean(settlements[ord.id] || ord.payment_status === "PAID" || ord.status === "Delivered");
      if (isSettled) return false;

      const phone = customerProfile?.phone;
      if (phone && phone.length >= 7 && (ord.details?.contactNumber === phone || ord.contactNumber === phone)) {
        return true;
      }

      const name = customerProfile?.name;
      if (name && name.toLowerCase() !== "guest" && name.toLowerCase() !== "walk-in guest" &&
          (ord.details?.customerName?.toLowerCase() === name.toLowerCase() || ord.customerName?.toLowerCase() === name.toLowerCase())) {
        return true;
      }

      return false;
    }) || null;
  }, [placedOrders, settlements, customerProfile]);

  const customerActiveBill = useMemo(() => {
    return placedOrders.find(ord => {
      const isSettled = Boolean(settlements[ord.id] || ord.payment_status === "PAID" || ord.status === "Delivered");
      if (isSettled) return false;

      const phone = customerProfile?.phone;
      if (phone && phone.length >= 7 && (ord.details?.contactNumber === phone || ord.contactNumber === phone)) {
        return true;
      }

      const name = customerProfile?.name;
      if (name && name.toLowerCase() !== "guest" && (ord.details?.customerName?.toLowerCase() === name.toLowerCase() || ord.customerName?.toLowerCase() === name.toLowerCase())) {
        return true;
      }

      return false;
    }) || null;
  }, [placedOrders, settlements, customerProfile]);

  // Customer Orders Tracking: Filter customer's placed orders, fallback to all placed orders if none match so invoice is always viewable
  const myOrdersForCustomer = useMemo(() => {
    const phone = customerProfile?.phone || (customerProfile as any)?.contactNumber;
    const name = customerProfile?.name;
    const custId = customerProfile?.id;

    const filtered = placedOrders.filter(ord => {
      // 1. Order ID in session/local storage
      if (myCustomerOrderIds.includes(ord.id) || (ord.order_number && myCustomerOrderIds.includes(ord.order_number))) {
        return true;
      }
      // 2. Customer ID match
      if (custId && (ord.customer_id === custId || (ord as any).customerId === custId)) {
        return true;
      }
      // 3. Contact phone match
      const ordPhone = ord.details?.contactNumber || ord.contactNumber;
      if (phone && phone.length >= 7 && ordPhone && ordPhone.replace(/\D/g, '').includes(phone.replace(/\D/g, ''))) {
        return true;
      }
      // 4. Customer Name match (non-generic)
      const ordName = ord.details?.customerName || ord.customerName;
      if (name && name.toLowerCase() !== "guest" && name.toLowerCase() !== "walk-in guest" &&
          ordName && ordName.toLowerCase() === name.toLowerCase()) {
        return true;
      }
      return false;
    });

    if (filtered.length > 0) return filtered;
    return placedOrders;
  }, [placedOrders, myCustomerOrderIds, customerProfile]);

  // Form modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Helper: Create a custom log entry
  const logApiActivity = (
    method: "GET" | "POST" | "PUT" | "DELETE",
    url: string,
    payload: any,
    status: number,
    response: any,
    durationMs: number
  ) => {
    const newLog: ApiLog = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      method,
      url,
      payload,
      status,
      response,
      durationMs: Math.round(durationMs)
    };
    setApiLogs(prev => [newLog, ...prev]);
  };

  // Helper: Trigger visual toast feedback
  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  };

  // Listen to URL changes for `/manager`, `/kitchen`, `/admin`, `/cashier`, `/casier`
  useEffect(() => {
    const checkPath = () => {
      const pathValue = window.location.pathname.toLowerCase();
      const hashValue = window.location.hash.toLowerCase();
      const searchValue = window.location.search.toLowerCase();

      const hasManager = pathValue.includes("/manager") || 
                         hashValue.includes("manager") || 
                         searchValue.includes("manager") ||
                         pathValue.includes("/executive") ||
                         hashValue.includes("executive") ||
                         searchValue.includes("executive") ||
                         pathValue.includes("/admin") || 
                         hashValue.includes("admin") || 
                         searchValue.includes("admin");
      
      const hasKitchen = !hasManager && (
                         pathValue.includes("/kitchen") || 
                         pathValue.includes("/kithen") ||
                         hashValue.includes("kitchen") || 
                         hashValue.includes("kithen") || 
                         searchValue.includes("kitchen") ||
                         searchValue.includes("kithen") ||
                         pathValue.includes("/chef") ||
                         hashValue.includes("chef") ||
                         pathValue.includes("/cook") ||
                         hashValue.includes("cook") ||
                         pathValue.includes("/kot") ||
                         hashValue.includes("kot")
      );

      const hasCashier = !hasManager && !hasKitchen && (
                         pathValue.includes("/cashier") || 
                         pathValue.includes("/casier") || 
                         hashValue.includes("cashier") || 
                         hashValue.includes("casier") || 
                         searchValue.includes("cashier") ||
                         searchValue.includes("casier") ||
                         pathValue.includes("/pos") ||
                         hashValue.includes("pos") ||
                         pathValue.includes("/billing") ||
                         hashValue.includes("billing")
      );
                        
      setIsManagerPath(hasManager);
      setIsKitchenPath(hasKitchen);
      setIsCashierPath(hasCashier);
      
      const managerAuth = sessionStorage.getItem("manager_authenticated") === "true" ||
                          sessionStorage.getItem("admin_authenticated") === "true";
      const kitchenAuth = sessionStorage.getItem("kitchen_authenticated") === "true" ||
                          sessionStorage.getItem("admin_authenticated") === "true";
      const cashierAuth = sessionStorage.getItem("cashier_authenticated") === "true" ||
                          sessionStorage.getItem("admin_authenticated") === "true";

      if (hasManager) {
        if (managerAuth) {
          setIsAuthPageActive(false);
          setIsManager(true);
          setIsKitchen(false);
          setIsCashierPosOpen(false);
        } else {
          setIsAuthPageActive(true);
          setAuthPageMode("signin");
          setIsManager(false);
          setIsKitchen(false);
          setIsCashierPosOpen(false);
        }
      } else if (hasKitchen) {
        if (kitchenAuth) {
          setIsAuthPageActive(false);
          setIsKitchen(true);
          setIsManager(false);
          setIsCashierPosOpen(false);
        } else {
          setIsAuthPageActive(true);
          setAuthPageMode("signin");
          setIsKitchen(false);
          setIsManager(false);
          setIsCashierPosOpen(false);
        }
      } else if (hasCashier) {
        if (cashierAuth) {
          setIsAuthPageActive(false);
          setIsCashierPosOpen(true);
          setIsManager(false);
          setIsKitchen(false);
        } else {
          setIsAuthPageActive(true);
          setAuthPageMode("signin");
          setIsCashierPosOpen(false);
          setIsManager(false);
          setIsKitchen(false);
        }
      } else {
        const hasAuth = pathValue.includes("/login") || 
                        pathValue.includes("/signin") || 
                        pathValue.includes("/signup") || 
                        pathValue.includes("/register") || 
                        hashValue.includes("login") || 
                        hashValue.includes("signin") || 
                        hashValue.includes("signup") || 
                        hashValue.includes("register") || 
                        searchValue.includes("login") || 
                        searchValue.includes("signin") || 
                        searchValue.includes("signup") || 
                        searchValue.includes("register") || 
                        searchValue.includes("page=auth");

        const isSignUpIntent = pathValue.includes("/signup") || 
                               pathValue.includes("/register") || 
                               hashValue.includes("signup") || 
                               hashValue.includes("register") || 
                               searchValue.includes("signup") || 
                               searchValue.includes("register");

        const hasProfileIntent = pathValue.includes("/profile") || 
                                 pathValue.includes("/account") || 
                                 hashValue.includes("profile") || 
                                 hashValue.includes("account") || 
                                 searchValue.includes("profile") || 
                                 searchValue.includes("account");

        setIsManager(false);
        setIsKitchen(false);
        setIsCashierPosOpen(false);
        sessionStorage.removeItem("manager_active");

        const savedCust = localStorage.getItem("customer_profile");
        const hasSavedCustomer = Boolean(savedCust && savedCust !== "null");

        if (hasAuth) {
          setIsAuthPageActive(true);
          setAuthPageMode(isSignUpIntent ? "signup" : "signin");
        } else if (hasProfileIntent && !hasSavedCustomer) {
          setIsAuthPageActive(true);
          setAuthPageMode("signup");
        } else {
          setIsAuthPageActive(false);
        }
      }
    };

    checkPath();

    window.addEventListener("popstate", checkPath);
    window.addEventListener("hashchange", checkPath);
    
    // Also listen to pushState intercept to update react state reactively
    const originalPushState = window.history.pushState;
    window.history.pushState = function(...args) {
      originalPushState.apply(this, args);
      checkPath();
    };

    return () => {
      window.removeEventListener("popstate", checkPath);
      window.removeEventListener("hashchange", checkPath);
      window.history.pushState = originalPushState;
    };
  }, []);

  const handleManagerLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const id = managerLoginId.trim().toLowerCase();
    const pass = managerLoginPass.trim();
    if ((id === "manager" || id === "admin" || id === "1234") && (pass === "manager123" || pass === "admin123" || pass === "1234")) {
      sessionStorage.setItem("manager_authenticated", "true");
      sessionStorage.setItem("manager_active", "true");
      setIsManagerAuthenticated(true);
      setIsManager(true);
      setIsKitchen(false);
      setIsManagerLoginModalOpen(false);
      setIsManagerAnalyticsOpen(true);
      showToast("Executive Authorization Granted! Welcome, General Manager.", "success");
    } else {
      showToast("Invalid Manager Credentials (ID: manager, Passcode: manager123 or 1234).", "error");
    }
  };

  const handleKitchenLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const id = loginId.trim().toLowerCase();
    const pass = loginPass.trim();
    if ((id === "kitchen" || id === "kithen" || id === "admin" || id === "1234") && (pass === "kitchen123" || pass === "admin123" || pass === "1234")) {
      sessionStorage.setItem("kitchen_authenticated", "true");
      setIsKitchenAuthenticated(true);
      setIsKitchen(true);
      setIsManager(false);
      showToast("Authorized successfully! Welcome, Kitchen Portal.", "success");
    } else {
      showToast("Invalid Kitchen ID or Passcode (Passcode: 1234 or kitchen123).", "error");
    }
  };

  const handleCashierLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const id = cashierLoginId.trim().toLowerCase();
    const pass = cashierLoginPass.trim();
    if ((id === "cashier" || id === "casier" || id === "admin" || id === "1234") && (pass === "cashier123" || pass === "casier123" || pass === "admin123" || pass === "1234")) {
      sessionStorage.setItem("cashier_authenticated", "true");
      setIsCashierAuthenticated(true);
      setIsCashierPosOpen(true);
      showToast("Authorized successfully! Welcome, Cashier / POS Billing Terminal.", "success");
    } else {
      showToast("Invalid Cashier ID or Passcode (Passcode: 1234 or cashier123).", "error");
    }
  };

  const handleExitManagerMode = () => {
    sessionStorage.removeItem("manager_authenticated");
    sessionStorage.removeItem("manager_active");
    setIsManagerAuthenticated(false);
    setIsManager(false);
    setIsManagerPath(false);
    setIsManagerAnalyticsOpen(false);
    window.location.hash = "";
    window.history.pushState({}, "", "/");
    showToast("Returned to Customer Menu View.");
  };

  const handleExitKitchenMode = () => {
    sessionStorage.removeItem("kitchen_authenticated");
    sessionStorage.removeItem("admin_authenticated");
    setIsKitchenAuthenticated(false);
    setIsKitchen(false);
    setIsKitchenPath(false);
    window.location.hash = "";
    window.history.pushState({}, "", "/");
    showToast("Returned to Customer Menu View.");
  };

  const handleExitCashierMode = () => {
    sessionStorage.removeItem("cashier_authenticated");
    setIsCashierAuthenticated(false);
    setIsCashierPosOpen(false);
    setIsCashierPath(false);
    window.location.hash = "";
    window.history.pushState({}, "", "/");
    showToast("Returned to Customer Menu View.");
  };

  // Open Manager Analytics: strictly check manager authentication
  const handleOpenManagerAnalyticsClick = () => {
    const isAuth = sessionStorage.getItem("manager_authenticated") === "true" ||
                   sessionStorage.getItem("admin_authenticated") === "true";
    if (isAuth) {
      setIsManager(true);
      setIsManagerAnalyticsOpen(true);
    } else {
      setIsManagerLoginModalOpen(true);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // READ: Fetch dishes from Express API
  // READ: Fetch dishes from Express API
  const fetchDishes = useCallback(async (category: string = "All") => {
    setLoading(true);
    const start = performance.now();
    const isFiltered = category !== "All";
    const url = isFiltered ? `/api/menu?category=${encodeURIComponent(category)}&all=true` : "/api/menu?all=true";

    try {
      const res = await fetch(url);
      const data = await res.json();
      const end = performance.now();

      logApiActivity("GET", url, null, res.status, data, end - start);

      if (res.ok) {
        const itemsArray: MenuItem[] = Array.isArray(data) ? data : (data.data || data.items || []);
        setItems(itemsArray);
      }
    } catch (err) {
      const end = performance.now();
      logApiActivity("GET", url, null, 500, { error: "Network/Server offline" }, end - start);
    } finally {
      setLoading(false);
    }
  }, []);

  // Determine Active User Role for Access Control:
  // - "kitchen": Kitchen Portal (Kitchen cook sees ALL orders & tickets across all tables)
  // - "cashier": Cashier POS (Cashier sees ALL orders, tables, settlements, bills)
  // - "manager": Manager Desk (Manager sees ALL analytics, reports, fleet orders)
  // - "customer": Customer (Customer strictly sees ONLY their own orders)
  const activeStaffRole = useMemo<"kitchen" | "cashier" | "manager" | "customer">(() => {
    if (isKitchen || isKitchenPath) return "kitchen";
    if (isCashierPosOpen || isCashierPath) return "cashier";
    if (isManager || isManagerPath) return "manager";
    return "customer";
  }, [isKitchen, isKitchenPath, isCashierPosOpen, isCashierPath, isManager, isManagerPath]);

  // Fetch initial list with strict role-based access control
  const fetchOrders = useCallback(async () => {
    try {
      const isStaffUser = (isKitchen || isKitchenPath) || (isCashierPosOpen || isCashierPath) || (isManager || isManagerPath);
      const role = (isKitchen || isKitchenPath) ? "kitchen" : (isCashierPosOpen || isCashierPath) ? "cashier" : (isManager || isManagerPath) ? "manager" : "customer";

      const headers: Record<string, string> = {
        "x-staff-role": role
      };

      let url = isStaffUser ? `/api/orders?role=${role}` : "/api/orders";

      if (!isStaffUser) {
        const params = new URLSearchParams();
        if (customerProfile?.id) {
          headers["x-customer-id"] = customerProfile.id;
          params.set("customerId", customerProfile.id);
        }
        if (customerProfile?.phone) {
          headers["x-customer-phone"] = customerProfile.phone;
          params.set("phone", customerProfile.phone);
        }
        if (myCustomerOrderIds.length > 0) {
          headers["x-order-ids"] = myCustomerOrderIds.join(",");
          params.set("orderIds", myCustomerOrderIds.join(","));
        }
        if (customerProfile?.name) {
          headers["x-customer-name"] = customerProfile.name;
          params.set("name", customerProfile.name);
        }
        const qs = params.toString();
        if (qs) url += `?${qs}`;
      }

      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const normalized = data.map((o: any) => normalizeOrderData(o));
          setPlacedOrders(deduplicateOrders(normalized));
        }
      }
    } catch (err) {
      console.warn("Failed to fetch orders from backend:", err);
    }
  }, [isKitchen, isKitchenPath, isCashierPosOpen, isCashierPath, isManager, isManagerPath, customerProfile, myCustomerOrderIds]);

  // Dedicated Real-time Order Subscription responding to role shifts & customer identity
  useEffect(() => {
    fetchOrders();

    const unsubOrders = subscribeToOrders(
      (firebaseOrders) => {
        if (firebaseOrders) {
          setPlacedOrders(deduplicateOrders(firebaseOrders));
        }
      },
      {
        role: activeStaffRole,
        customerId: customerProfile?.id,
        phone: customerProfile?.phone,
        orderIds: myCustomerOrderIds,
        customerName: customerProfile?.name
      }
    );

    return () => {
      unsubOrders();
    };
  }, [activeStaffRole, customerProfile?.id, customerProfile?.phone, customerProfile?.name, myCustomerOrderIds, fetchOrders]);

  useEffect(() => {
    fetchDishes();

    // Initial fetch of tables from Express Backend
    fetch("/api/tables")
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setTables(data.data);
        }
      })
      .catch(err => console.warn("Failed to fetch tables from backend:", err));

    // 1. Subscribe to real-time Menu Items in Firestore
    const unsubItems = subscribeToMenuItems((firebaseItems) => {
      if (firebaseItems && firebaseItems.length > 0) {
        setItems(firebaseItems);
      }
    });

    // 2. Subscribe to real-time Table Bookings
    const unsubBookings = subscribeToBookings((firebaseBookings) => {
      if (firebaseBookings) {
        setTableBookings(firebaseBookings);
      }
    });

    // 4. Subscribe to real-time Cashier Settlements
    const unsubSettlements = subscribeToSettlements((firebaseSettlements) => {
      if (firebaseSettlements) {
        setSettlements(firebaseSettlements);
      }
    });

    // 5. Subscribe to real-time Restaurant Floor Tables
    const unsubTables = subscribeToTables((firebaseTables) => {
      if (firebaseTables && firebaseTables.length > 0) {
        setTables(firebaseTables);
      }
    });

    // 6. Subscribe to real-time Shift Drawers
    const unsubDrawers = subscribeToShiftDrawers((firebaseDrawers) => {
      if (firebaseDrawers) {
        setShiftDrawers(firebaseDrawers);
      }
    });

    // Fetch initial shift drawers from Express backend
    fetch("/api/shift-drawers")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setShiftDrawers(data);
        }
      })
      .catch(err => console.warn("Failed to fetch shift drawers from backend:", err));

    // Fetch initial global restaurant settings (prepaid_only policy)
    fetch("/api/settings")
      .then(res => res.json())
      .then(data => {
        if (data && typeof data.prepaid_only === "boolean") {
          setIsPrepaidOnly(data.prepaid_only);
        }
      })
      .catch(err => console.warn("Failed to fetch settings from backend:", err));

    return () => {
      unsubItems();
      unsubBookings();
      unsubSettlements();
      unsubTables();
      unsubDrawers();
    };
  }, [fetchDishes, fetchOrders]);

  // Manager: Toggle Prepaid Dining Mode Policy
  const handleTogglePrepaidMode = async (enabled?: boolean) => {
    const nextVal = enabled !== undefined ? enabled : !isPrepaidOnly;
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prepaid_only: nextVal })
      });
      if (res.ok) {
        const data = await res.json();
        setIsPrepaidOnly(data.prepaid_only);
        showToast(
          data.prepaid_only
            ? "Prepaid Dining Enabled: Dine-In tables must now pay upfront before food preparation."
            : "Prepaid Dining Disabled: Dine-In tables can now pay after meal.",
          "success"
        );
      }
    } catch (e) {
      console.error("Failed to update prepaid settings:", e);
      showToast("Failed to update prepaid policy settings.", "error");
    }
  };

  // Category switch trigger (fetches via category parameter as explained by the user)
  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    fetchDishes(category);
  };

  // CREATE / UPDATE Submission Handler (Syncs with Express Backend & Firebase Firestore)
  const handleFormSubmit = async (formData: Partial<MenuItem>) => {
    const isEditing = !!editingItem;
    const method = isEditing ? "PUT" : "POST";
    const url = isEditing ? `/api/menu/${editingItem.id}` : "/api/menu";
    const start = performance.now();

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      const end = performance.now();

      logApiActivity(method, url, formData, res.status, data, end - start);

      if (res.ok) {
        const savedItem: MenuItem = data.item || data.data || {
          id: isEditing ? editingItem.id : `dish-${Date.now()}`,
          ...formData
        } as MenuItem;

        // Immediately update React State so changes appear on screen at once
        setItems(prev => {
          const exists = prev.some(i => i.id === savedItem.id);
          if (exists) {
            return prev.map(i => i.id === savedItem.id ? savedItem : i);
          }
          return [savedItem, ...prev];
        });

        // Ensure category and search don't hide the new item
        if (!isEditing) {
          if (selectedCategory !== "All" && selectedCategory.toLowerCase() !== (savedItem.category || "").toLowerCase()) {
            setSelectedCategory("All");
          }
          if (searchQuery) {
            setSearchQuery("");
          }
        }

        // Persist real-time into Firebase Firestore asynchronously
        saveMenuItemToFirestore(savedItem).catch(e => console.warn("Firestore menu save error:", e));

        showToast(data.message || (isEditing ? `"${savedItem.name}" updated successfully!` : `"${savedItem.name}" added to menu!`), "success");
        setIsModalOpen(false);
        setEditingItem(null);
      } else {
        showToast(data.error || "Failed to save dish.", "error");
      }
    } catch (err) {
      const end = performance.now();
      logApiActivity(method, url, formData, 500, { error: "Network fault" }, end - start);

      // Fallback: Add to local state anyway so user is never blocked
      const fallbackItem: MenuItem = {
        id: isEditing && editingItem ? editingItem.id : `dish-${Date.now()}`,
        name: formData.name || "New Dish",
        description: formData.description || "",
        price: formData.price || 100,
        category: formData.category || "Biryani",
        stockQuantity: formData.stockQuantity ?? 30,
        isAvailable: formData.isAvailable ?? true,
        is_available: formData.isAvailable ?? true,
        imageUrl: formData.imageUrl || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80",
        preparation_time: formData.preparation_time || 15,
        veg_or_nonveg: formData.veg_or_nonveg || "veg"
      };

      setItems(prev => [fallbackItem, ...prev.filter(i => i.id !== fallbackItem.id)]);
      saveMenuItemToFirestore(fallbackItem).catch(e => console.warn("Firestore menu fallback save:", e));
      setSelectedCategory("All");
      setSearchQuery("");
      showToast(`"${fallbackItem.name}" added locally and synced.`, "success");
      setIsModalOpen(false);
      setEditingItem(null);
    }
  };

  // UPDATE: Quick toggle availability (PUT /api/menu/:id + Firestore sync)
  const handleToggleAvailability = async (item: MenuItem) => {
    const nextAvailable = !item.isAvailable;
    const url = `/api/menu/${item.id}`;
    const payload = { isAvailable: nextAvailable, is_available: nextAvailable };
    const start = performance.now();

    // Optimistically update local state immediately
    setItems(prev => 
      prev.map(d => d.id === item.id ? { ...d, isAvailable: nextAvailable, is_available: nextAvailable } : d)
    );

    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      const end = performance.now();

      logApiActivity("PUT", url, payload, res.status, data, end - start);

      // Persist real-time into Firebase Firestore
      saveMenuItemToFirestore({ ...item, isAvailable: nextAvailable, is_available: nextAvailable }).catch(e => console.warn("Firestore toggle error:", e));

      if (res.ok) {
        showToast(
          `"${item.name}" is now marked as ${nextAvailable ? "Available" : "Sold Out"}.`
        );
      } else {
        showToast(data.error || "Failed to toggle status.", "error");
      }
    } catch (err) {
      const end = performance.now();
      logApiActivity("PUT", url, payload, 500, { error: "Network error" }, end - start);
      showToast("Backend connection issue.", "error");
    }
  };

  // DELETE: Remove item (DELETE /api/menu/:id + Firestore sync)
  const handleDeleteItem = async (id: string) => {
    const itemToDelete = items.find(i => i.id === id);
    if (!itemToDelete) return;

    if (!window.confirm(`Are you sure you want to permanently remove "${itemToDelete.name}"?`)) {
      return;
    }

    // Optimistically remove from state
    setItems(prev => prev.filter(item => item.id !== id));

    const url = `/api/menu/${id}`;
    const start = performance.now();

    try {
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json();
      const end = performance.now();

      logApiActivity("DELETE", url, null, res.status, data, end - start);

      // Remove from Firebase Firestore
      deleteMenuItemFromFirestore(id).catch(e => console.warn("Firestore delete error:", e));

      if (res.ok) {
        showToast(data.message || "Dish deleted successfully.");
      } else {
        showToast(data.error || "Failed to delete dish.", "error");
      }
    } catch (err) {
      const end = performance.now();
      logApiActivity("DELETE", url, null, 500, { error: "Network error" }, end - start);
      showToast("Backend communication issue.", "error");
    }
  };

  // FULL DATABASE RESET: Wipe all menu items, orders, settlements, bookings from both Backend and Firestore
  const handleResetDatabase = async () => {
    if (!window.confirm("⚠️ ARE YOU SURE? This will permanently delete ALL menu items, wipe all orders & settlements, and reset all tables in the database.")) {
      return;
    }

    const start = performance.now();
    try {
      // 1. Reset backend in-memory database
      const res = await fetch("/api/database/reset", { method: "POST" });
      const data = await res.json();
      const end = performance.now();
      logApiActivity("POST", "/api/database/reset", null, res.status, data, end - start);

      // 2. Wipe Firestore collections
      await clearAllDatabaseDataFromFirestore();

      // 3. Clear local state
      setItems([]);
      setTray({});
      setPlacedOrders([]);
      setSettlements({});
      setTableBookings([]);

      showToast("Database reset successfully: all menu items and orders deleted.");
    } catch (err) {
      const end = performance.now();
      logApiActivity("POST", "/api/database/reset", null, 500, { error: "Reset failed" }, end - start);
      showToast("Failed to reset database completely.", "error");
    }
  };

  // FULL ORDERS RESET: Wipe all orders, items, settlements, and reset tables to AVAILABLE
  const handleClearAllOrders = async () => {
    if (!window.confirm("⚠️ Are you sure you want to permanently clear and wipe ALL orders from the database? Tables will be reset to AVAILABLE.")) {
      return;
    }

    const start = performance.now();
    try {
      await clearAllOrdersFromDatabase();
      setPlacedOrders([]);
      setSettlements({});
      setMyCustomerOrderIds([]);
      try {
        localStorage.removeItem("my_customer_order_ids");
      } catch {}

      // Reset floor tables to AVAILABLE
      setTables(prev => prev.map(t => ({
        ...t,
        status: "AVAILABLE",
        current_order_id: undefined,
        current_order_number: undefined,
        current_order_total: undefined
      })));

      const end = performance.now();
      logApiActivity("POST", "/api/orders/reset", null, 200, { success: true }, end - start);
      showToast("All orders have been removed and tables reset to AVAILABLE.", "success");
    } catch (err) {
      const end = performance.now();
      logApiActivity("POST", "/api/orders/reset", null, 500, { error: "Reset orders failed" }, end - start);
      showToast("Failed to clear all orders.", "error");
    }
  };

  const handleEditClick = (item: MenuItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleAddNewClick = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  // Tray management for customer view
  const handleAddToTray = (item: MenuItem) => {
    if (isManager) {
      showToast("Manager account is in view-only catalog mode and cannot place orders.", "error");
      return;
    }
    const currentQty = tray[item.id] || 0;
    if (currentQty >= item.stockQuantity) {
      showToast(`Cannot add more "${item.name}". Only ${item.stockQuantity} items in stock.`, "error");
      return;
    }
    setTray(prev => ({
      ...prev,
      [item.id]: currentQty + 1
    }));
    showToast(`"${item.name}" added to tray!`);
  };

  const handleRemoveFromTray = (item: MenuItem) => {
    const currentQty = tray[item.id] || 0;
    if (currentQty <= 1) {
      const updated = { ...tray };
      delete updated[item.id];
      setTray(updated);
    } else {
      setTray(prev => ({
        ...prev,
        [item.id]: currentQty - 1
      }));
    }
    showToast(`"${item.name}" quantity decreased.`);
  };

  const handlePlaceOrderClick = () => {
    const trayItems = Object.entries(tray);
    if (trayItems.length === 0) return;

    if (!customerProfile || !customerProfile.isLoggedIn) {
      showToast("Please sign in or register your customer account to place an order.", "error");
      setIsCustomerLoginOpen(true);
      return;
    }

    setIsOrderModalOpen(true);
  };

  const handleCommonGenerateBill = () => {
    if (placedOrders.length > 0) {
      setActiveBillOrder(placedOrders[0]);
      setIsBillReceiptOpen(true);
      showToast("Generated bill receipt for latest order.", "success");
    } else if (trayItemsDetails.length > 0) {
      const draftOrder: BillOrder = {
        id: `BILL-${Math.floor(1000 + Math.random() * 9000)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        items: trayItemsDetails.map(t => ({ name: t.item.name, qty: t.qty, price: t.item.price })),
        total: total,
        serviceType: "dine-in",
        details: {
          tableNumber: "1",
          customerName: customerProfile?.name || "Nedumaran",
          contactNumber: customerProfile?.phone || "9876543210"
        }
      };
      setActiveBillOrder(draftOrder);
      setIsBillReceiptOpen(true);
      showToast("Generated draft bill for current tray items.", "success");
    } else {
      showToast("Please select items or place an order to generate a bill.", "error");
    }
  };

  const consolidateAppOrderItems = (existing: { name: string; qty: number; price: number; round?: number; ordered_at?: string }[], incoming: { name: string; qty: number; price: number; round?: number; ordered_at?: string }[]) => {
    const map = new Map<string, { name: string; qty: number; price: number; round?: number; ordered_at?: string }>();
    for (const it of existing) {
      const p = Number(it.price || 0);
      const key = `${(it.name || "").trim().toLowerCase()}_${p}`;
      map.set(key, { ...it, price: p, qty: Number(it.qty) || 1 });
    }
    for (const it of incoming) {
      const p = Number(it.price || 0);
      const key = `${(it.name || "").trim().toLowerCase()}_${p}`;
      const prev = map.get(key);
      if (prev) {
        map.set(key, {
          ...prev,
          qty: (Number(prev.qty) || 1) + (Number(it.qty) || 1),
          round: it.round || prev.round,
          ordered_at: it.ordered_at || prev.ordered_at
        });
      } else {
        map.set(key, { ...it, price: p, qty: Number(it.qty) || 1 });
      }
    }
    return Array.from(map.values());
  };

  const handleConfirmOrder = async (details: OrderDetails) => {
    if (isPlacingOrderRef.current) return;

    // Strict requirement: Phone number is necessary for placing the order
    const phoneToValidate = details.contactNumber || customerProfile?.phone || "";
    const cleanPhone = phoneToValidate.trim().replace(/\D/g, "");
    if (!phoneToValidate.trim() || cleanPhone.length < 10) {
      showToast("Phone number is necessary to place your order (minimum 10 digits required).", "error");
      setIsOrderModalOpen(true);
      return;
    }

    isPlacingOrderRef.current = true;
    setIsPlacingOrder(true);

    setIsOrderModalOpen(false);
    const trayItems = Object.entries(tray);
    if (trayItems.length === 0) {
      isPlacingOrderRef.current = false;
      setIsPlacingOrder(false);
      return;
    }

    // Snapshot tray items and clear tray immediately to prevent duplicate submissions
    const currentTrayDetails = [...trayItemsDetails];
    const currentTotal = total;
    setTray({});

    // Check if there is an active unsettled bill for the same table or customer
    const activeBill = placedOrders.find(ord => {
      const isSettled = Boolean(settlements[ord.id] || ord.payment_status === "PAID" || ord.status === "Delivered");
      if (isSettled) return false;

      // Same Dine-in table
      if (details.serviceType === "dine-in" && details.tableNumber && 
          (ord.details?.tableNumber === details.tableNumber || ord.tableNumber === details.tableNumber)) {
        return true;
      }

      // Same Phone
      const phone = details.contactNumber || customerProfile?.phone;
      if (phone && phone.length >= 7 && (ord.details?.contactNumber === phone || ord.contactNumber === phone)) {
        return true;
      }

      // Same Customer Name (non-generic)
      const name = details.customerName || customerProfile?.name;
      if (name && name.toLowerCase() !== "guest" && name.toLowerCase() !== "walk-in guest" &&
          (ord.details?.customerName?.toLowerCase() === name.toLowerCase() || ord.customerName?.toLowerCase() === name.toLowerCase())) {
        return true;
      }

      return false;
    });

    showToast(activeBill ? "Adding new items to your active bill..." : "Sending order to server & kitchen queue...", "success");

    const clientOrderId = activeBill ? activeBill.id : `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const orderPayload = {
      id: clientOrderId,
      client_order_id: clientOrderId,
      active_bill_id: activeBill?.id,
      order_type: details.serviceType === "take-away" ? "TAKEAWAY" : "DINE_IN",
      serviceType: details.serviceType,
      tableNumber: details.tableNumber,
      customerName: details.customerName || customerProfile?.name || "Guest Customer",
      contactNumber: details.contactNumber || customerProfile?.phone || "9876543210",
      pickupTime: details.pickupTime,
      paymentMethod: details.paymentMethod,
      items: currentTrayDetails.map(t => ({
        menu_item_id: t.item.id,
        id: t.item.id,
        name: t.item.name,
        qty: t.qty,
        quantity: t.qty,
        price: t.item.price,
        special_instruction: ""
      })),
      details: details
    };

    try {
      // 1. Submit to Backend API (Single Source of Truth)
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const rawServerOrder = data.order || data.data;
        const savedOrder: PlacedOrder = normalizeOrderData(rawServerOrder || {
          id: clientOrderId,
          timestamp: activeBill ? activeBill.timestamp : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          items: currentTrayDetails.map(t => ({ name: t.item.name, qty: t.qty, price: t.item.price })),
          total: currentTotal,
          serviceType: details.serviceType,
          paymentMethod: details.paymentMethod,
          status: "Being Prepared",
          details: details
        });

        // 2. Update local state (replacing any merged order with the consolidated bill & deduplicating)
        setPlacedOrders(prev => deduplicateOrders([
          savedOrder, 
          ...prev.filter(o => 
            o.id !== savedOrder.id && 
            (!savedOrder.order_number || o.order_number !== savedOrder.order_number) &&
            (activeBill ? (o.id !== activeBill.id && (!activeBill.order_number || o.order_number !== activeBill.order_number)) : true)
          )
        ]));

        // 2.5 Record in customer's own order IDs for private viewing
        setMyCustomerOrderIds(prev => {
          const updated = Array.from(new Set([savedOrder.id, ...(savedOrder.order_number ? [savedOrder.order_number] : []), ...prev]));
          localStorage.setItem("my_customer_order_ids", JSON.stringify(updated));
          return updated;
        });

        // 3. Real-time broadcast to Firestore
        saveOrderToFirestore(savedOrder).catch(e => console.warn("Firestore order broadcast:", e));

        // 4. Update Floor Table Occupancy if Dine-In
        if (details.serviceType === "dine-in" && details.tableNumber) {
          const matchedTable = tables.find(t => t.table_number === details.tableNumber || t.id === `table-${details.tableNumber}`);
          if (matchedTable) {
            const updatedTbl: RestaurantTable = {
              ...matchedTable,
              status: "OCCUPIED",
              current_order_id: savedOrder.id,
              current_order_number: savedOrder.order_number || savedOrder.id,
              current_order_total: savedOrder.total
            };
            setTables(prev => prev.map(t => t.id === updatedTbl.id ? updatedTbl : t));
            saveTableToFirestore(updatedTbl).catch(e => console.warn("Firestore table sync:", e));
          }
        }

        const isMerged = Boolean(data.isMerged || (activeBill && savedOrder.id === activeBill.id));
        const roundNum = data.round || (activeBill ? (activeBill.rounds?.length || 1) + 1 : 1);

        const successMsg = isMerged
          ? `🎉 Added to your active Bill #${savedOrder.order_number || savedOrder.id} (Round ${roundNum})! All items combined into the same bill.`
          : (details.serviceType === "dine-in"
              ? `🎉 Order #${savedOrder.order_number || savedOrder.id} placed! Kitchen is preparing dishes for Table ${details.tableNumber}.`
              : `🎉 Order #${savedOrder.order_number || savedOrder.id} placed! Takeaway ready in ${details.pickupTime} for ${details.customerName || "Customer"}.`);

        showToast(successMsg, "success");
        fetchDishes(selectedCategory);
      } else {
        // Fallback: merge locally into existing active bill if present
        if (activeBill) {
          const nextRound = (activeBill.rounds?.length || 1) + 1;
          const newItems = currentTrayDetails.map(t => ({
            name: t.item.name,
            qty: t.qty,
            price: t.item.price,
            round: nextRound,
            ordered_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }));
          const combinedItems = consolidateAppOrderItems(activeBill.items, newItems);
          const combinedSubtotal = combinedItems.reduce((s, it) => s + (it.price * it.qty), 0);
          const taxRate = activeBill.isGstEnabled !== false ? (activeBill.gstRatePercent ?? 5) : 0;
          const tax = Number((combinedSubtotal * (taxRate / 100)).toFixed(2));
          const newTotal = Number((combinedSubtotal + tax).toFixed(2));

          const mergedLocalOrder: PlacedOrder = {
            ...activeBill,
            items: combinedItems,
            rounds: [
              ...(activeBill.rounds || [{ round: 1, timestamp: activeBill.timestamp, items: activeBill.items.map(it => ({ ...it, round: 1 })) }]),
              {
                round: nextRound,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                items: newItems
              }
            ],
            subtotal: combinedSubtotal,
            tax: tax,
            cgst: tax / 2,
            sgst: tax / 2,
            total: newTotal,
            status: "Being Prepared",
            updated_at: new Date().toISOString()
          };

          setPlacedOrders(prev => deduplicateOrders(prev.map(o => o.id === activeBill.id ? mergedLocalOrder : o)));
          setMyCustomerOrderIds(prev => {
            const updated = Array.from(new Set([mergedLocalOrder.id, ...(mergedLocalOrder.order_number ? [mergedLocalOrder.order_number] : []), ...prev]));
            localStorage.setItem("my_customer_order_ids", JSON.stringify(updated));
            return updated;
          });
          saveOrderToFirestore(mergedLocalOrder).catch(e => console.warn("Firestore fallback order broadcast:", e));
          showToast(`🎉 Added to your active Bill #${mergedLocalOrder.order_number || mergedLocalOrder.id} (Round ${nextRound})! Combined in same bill.`, "success");
        } else {
          const fallbackOrder: PlacedOrder = normalizeOrderData({
            id: clientOrderId,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            items: currentTrayDetails.map(t => ({ name: t.item.name, qty: t.qty, price: t.item.price })),
            total: currentTotal,
            serviceType: details.serviceType,
            paymentMethod: details.paymentMethod,
            status: "Being Prepared",
            details: details
          });
          setPlacedOrders(prev => deduplicateOrders([fallbackOrder, ...prev.filter(o => o.id !== fallbackOrder.id)]));
          setMyCustomerOrderIds(prev => {
            const updated = Array.from(new Set([fallbackOrder.id, ...(fallbackOrder.order_number ? [fallbackOrder.order_number] : []), ...prev]));
            localStorage.setItem("my_customer_order_ids", JSON.stringify(updated));
            return updated;
          });
          saveOrderToFirestore(fallbackOrder).catch(e => console.warn("Firestore fallback order broadcast:", e));
          showToast(data.error ? `Order placed locally: ${data.error}` : "Order placed & queued for Kitchen!", "success");
        }
      }
    } catch (err) {
      console.error("Order placement network fault:", err);
      if (activeBill) {
        const nextRound = (activeBill.rounds?.length || 1) + 1;
        const newItems = currentTrayDetails.map(t => ({
          name: t.item.name,
          qty: t.qty,
          price: t.item.price,
          round: nextRound,
          ordered_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }));
        const combinedItems = consolidateAppOrderItems(activeBill.items, newItems);
        const combinedSubtotal = combinedItems.reduce((s, it) => s + (it.price * it.qty), 0);
        const taxRate = activeBill.isGstEnabled !== false ? (activeBill.gstRatePercent ?? 5) : 0;
        const tax = Number((combinedSubtotal * (taxRate / 100)).toFixed(2));
        const newTotal = Number((combinedSubtotal + tax).toFixed(2));

        const mergedLocalOrder: PlacedOrder = {
          ...activeBill,
          items: combinedItems,
          rounds: [
            ...(activeBill.rounds || [{ round: 1, timestamp: activeBill.timestamp, items: activeBill.items.map(it => ({ ...it, round: 1 })) }]),
            {
              round: nextRound,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              items: newItems
            }
          ],
          subtotal: combinedSubtotal,
          tax: tax,
          cgst: tax / 2,
          sgst: tax / 2,
          total: newTotal,
          status: "Being Prepared",
          updated_at: new Date().toISOString()
        };

        setPlacedOrders(prev => deduplicateOrders(prev.map(o => o.id === activeBill.id ? mergedLocalOrder : o)));
        setMyCustomerOrderIds(prev => {
          const updated = Array.from(new Set([mergedLocalOrder.id, ...(mergedLocalOrder.order_number ? [mergedLocalOrder.order_number] : []), ...prev]));
          localStorage.setItem("my_customer_order_ids", JSON.stringify(updated));
          return updated;
        });
        saveOrderToFirestore(mergedLocalOrder).catch(e => console.warn("Firestore fallback order broadcast:", e));
        showToast(`🎉 Added to your active Bill #${mergedLocalOrder.order_number || mergedLocalOrder.id} (Round ${nextRound})! Combined in same bill.`, "success");
      } else {
        const fallbackOrder: PlacedOrder = normalizeOrderData({
          id: clientOrderId,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          items: currentTrayDetails.map(t => ({ name: t.item.name, qty: t.qty, price: t.item.price })),
          total: currentTotal,
          serviceType: details.serviceType,
          paymentMethod: details.paymentMethod,
          status: "Being Prepared",
          details: details
        });
        setPlacedOrders(prev => deduplicateOrders([fallbackOrder, ...prev.filter(o => o.id !== fallbackOrder.id)]));
        setMyCustomerOrderIds(prev => {
          const updated = Array.from(new Set([fallbackOrder.id, ...(fallbackOrder.order_number ? [fallbackOrder.order_number] : []), ...prev]));
          localStorage.setItem("my_customer_order_ids", JSON.stringify(updated));
          return updated;
        });
        saveOrderToFirestore(fallbackOrder).catch(e => console.warn("Firestore fallback order broadcast:", e));
        showToast("Order saved and queued for Kitchen & Cashier!", "success");
      }
    } finally {
      isPlacingOrderRef.current = false;
      setIsPlacingOrder(false);
    }
  };

  const handleSaveEditedOrder = (updatedOrder: PlacedOrder) => {
    setPlacedOrders(prev => prev.map(ord => ord.id === updatedOrder.id ? updatedOrder : ord));
    
    // Sync to Firestore & Backend
    saveOrderToFirestore(updatedOrder).catch(e => console.warn("Firestore edit sync failed:", e));
    fetch(`/api/orders/${updatedOrder.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedOrder)
    }).catch(e => console.warn("Backend edit sync failed:", e));

    showToast(`Order #${updatedOrder.id} updated! Status: "${updatedOrder.status}"`);
  };

  const handleQuickStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setPlacedOrders(prev => prev.map(ord => ord.id === orderId ? { ...ord, status: newStatus } : ord));
    
    // 1. Sync to Firestore Real-Time
    updateOrderStatusInFirestore(orderId, newStatus).catch(e => console.warn("Firestore status sync failed:", e));

    // 2. Sync to Backend REST API (Database & Status Audit History)
    fetch(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        status: newStatus, 
        changed_by: isKitchen ? "Kitchen Staff" : "Cashier Staff",
        notes: `Status changed to ${newStatus}`
      })
    }).catch(() => {
      // Fallback to PUT
      fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      }).catch(e => console.warn("Backend status sync fallback failed:", e));
    });

    showToast(`Order #${orderId} status set to "${newStatus}"`);
  };

  const handleCreateManualOrder = (
    newOrder: PlacedOrder, 
    autoSettle?: boolean, 
    settlement?: SettlementRecord
  ) => {
    setPlacedOrders(prev => {
      const matchIdx = prev.findIndex(
        o => o.id === newOrder.id || 
             (newOrder.orderNo && (o.id === newOrder.orderNo || o.orderNo === newOrder.orderNo)) ||
             (newOrder.order_number && (o.id === newOrder.order_number || o.order_number === newOrder.order_number))
      );
      if (matchIdx !== -1) {
        const copy = [...prev];
        copy[matchIdx] = newOrder;
        return copy;
      }
      return deduplicateOrders([newOrder, ...prev]);
    });

    setMyCustomerOrderIds(prev => {
      const updated = Array.from(new Set([newOrder.id, ...(newOrder.orderNo ? [newOrder.orderNo] : []), ...(newOrder.order_number ? [newOrder.order_number] : []), ...prev]));
      localStorage.setItem("my_customer_order_ids", JSON.stringify(updated));
      return updated;
    });

    // Sync to Firestore & Backend (saveOrderToFirestore saves to Supabase and syncs to backend)
    saveOrderToFirestore(newOrder).catch(e => console.warn("Firestore manual order sync failed:", e));

    if (autoSettle && settlement) {
      setSettlements(prev => ({
        ...prev,
        [newOrder.id]: settlement,
        ...(newOrder.orderNo ? { [newOrder.orderNo]: settlement } : {}),
        ...(newOrder.order_number ? { [newOrder.order_number]: settlement } : {})
      }));
      saveSettlementToFirestore(settlement).catch(e => console.warn("Firestore settlement sync failed:", e));
      fetch("/api/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settlement)
      }).catch(e => console.warn("Backend settlement sync failed:", e));

      showToast(`Manual Bill #${newOrder.id} generated & settled via ${settlement.paymentMethod.toUpperCase()} (₹${settlement.netPayable.toFixed(2)})`, "success");
    } else {
      showToast(`Manual Order #${newOrder.id} added and sent to kitchen queue!`, "success");
    }
  };

  const handlePlaceBistroOrder = async (orderPayload: any) => {
    const generatedId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const isPaidOnline = 
      orderPayload.paymentMethod === "UPI" || 
      orderPayload.paymentMethod === "scanner" || 
      orderPayload.paymentMethod === "online" || 
      (orderPayload.specialNotes && orderPayload.specialNotes.includes("UPI Paid"));

    const newOrder: PlacedOrder = {
      id: generatedId,
      orderNo: orderPayload.orderNo,
      customerName: orderPayload.customerName || customerProfile?.name || "TableOs Guest",
      contactNumber: orderPayload.customerContact || customerProfile?.phone || "",
      customerEmail: orderPayload.customerEmail || customerProfile?.email || "",
      customerAddress: orderPayload.customerAddress || "",
      tableId: orderPayload.tableId || "Table 4",
      deliveryType: orderPayload.deliveryType || "delivery",
      items: orderPayload.items.map((it: any) => ({
        id: it.id,
        name: it.name,
        price: it.price,
        qty: it.qty,
        spiceLevel: it.spiceLevel || "Medium",
      })),
      subtotal: orderPayload.subtotal,
      tax: orderPayload.gst,
      deliveryFee: orderPayload.deliveryFee,
      discount: orderPayload.discount,
      total: orderPayload.total,
      paymentMethod: orderPayload.paymentMethod,
      serviceType: orderPayload.deliveryType === "dine_in" ? "dine-in" : "delivery",
      details: {
        customerName: orderPayload.customerName || customerProfile?.name || "TableOs Guest",
        contactNumber: orderPayload.customerContact || customerProfile?.phone || "",
        serviceType: orderPayload.deliveryType === "dine_in" ? "dine-in" : "delivery",
        tableNumber: orderPayload.tableId || "Table 4",
        paymentMethod: isPaidOnline ? "scanner" : "counter",
      },
      status: "in_kitchen",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      settled: isPaidOnline,
      payment_status: isPaidOnline ? "PAID" : "PENDING",
    };

    if (isPaidOnline) {
      const settlementRec: SettlementRecord = {
        orderId: generatedId,
        customerName: newOrder.customerName,
        tableNumber: newOrder.tableId,
        serviceType: (newOrder.serviceType === "dine-in" ? "dine-in" : "take-away"),
        subtotal: newOrder.subtotal || newOrder.total,
        discountType: newOrder.discount ? "flat" : "none",
        discountValue: newOrder.discount || 0,
        discountAmount: newOrder.discount || 0,
        taxableAmount: (newOrder.subtotal || newOrder.total) - (newOrder.discount || 0),
        isGstEnabled: true,
        gstRatePercent: 5,
        cgst: (newOrder.tax || 0) / 2,
        sgst: (newOrder.tax || 0) / 2,
        serviceCharge: 0,
        packagingCharge: 0,
        deliveryCharge: newOrder.deliveryFee || 0,
        netPayable: newOrder.total,
        paymentMethod: "upi",
        upiTxnId: `UPI-${Date.now().toString().slice(-6)}`,
        settledAt: new Date().toISOString(),
      };

      setSettlements((prev) => ({
        ...prev,
        [generatedId]: settlementRec,
        ...(orderPayload.orderNo ? { [orderPayload.orderNo]: settlementRec } : {}),
      }));

      saveSettlementToFirestore(settlementRec).catch((e) => console.warn("Firestore settlement sync failed:", e));
      fetch("/api/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settlementRec),
      }).catch((e) => console.warn("Backend settlement sync failed:", e));
    }

    setPlacedOrders((prev) => deduplicateOrders([newOrder, ...prev]));

    setMyCustomerOrderIds((prev) => {
      const updated = [newOrder.id, ...prev];
      try {
        localStorage.setItem("my_customer_order_ids", JSON.stringify(updated));
      } catch {}
      return updated;
    });

    try {
      await saveOrderToFirestore(newOrder);
    } catch (e) {
      console.warn("Firestore save order:", e);
    }

    try {
      await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-staff-role": "customer",
          "x-customer-phone": customerProfile?.phone || "",
        },
        body: JSON.stringify(newOrder),
      });
    } catch (e) {
      console.warn("Backend order post:", e);
    }

    return newOrder;
  };

  const handleSettleOrder = (
    orderId: string, 
    settlement: SettlementRecord,
    updatedItems?: { name: string; qty: number; price: number; originalPrice?: number }[]
  ) => {
    const existingOrder = placedOrders.find(ord => ord.id === orderId || ord.orderNo === orderId || ord.order_number === orderId);
    const updatedOrder: PlacedOrder = {
      ...(existingOrder || {
        id: orderId,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        details: {
          serviceType: settlement.serviceType,
          paymentMethod: settlement.paymentMethod === "cash" ? "counter" : "scanner",
          customerName: settlement.customerName,
          tableNumber: settlement.tableNumber
        },
        serviceType: settlement.serviceType
      }),
      items: updatedItems && updatedItems.length > 0 ? updatedItems : (existingOrder?.items || []),
      total: settlement.netPayable,
      discountAmount: settlement.discountAmount,
      isGstEnabled: settlement.isGstEnabled,
      gstRatePercent: settlement.gstRatePercent,
      cgst: settlement.cgst,
      sgst: settlement.sgst,
      serviceCharge: settlement.serviceCharge,
      packagingCharge: settlement.packagingCharge,
      deliveryCharge: settlement.deliveryCharge,
      status: "Delivered"
    };

    // 1. Immediately update React local states for instant UI reactivity across Cashier, Customer, Kitchen
    setPlacedOrders(prev => {
      const exists = prev.some(o => o.id === orderId || o.orderNo === orderId || o.order_number === orderId || (existingOrder && o.id === existingOrder.id));
      if (exists) {
        return prev.map(o => (o.id === orderId || o.orderNo === orderId || o.order_number === orderId || (existingOrder && o.id === existingOrder.id)) ? updatedOrder : o);
      }
      return [updatedOrder, ...prev];
    });
    setSettlements(prev => ({
      ...prev,
      [orderId]: settlement,
      [updatedOrder.id]: settlement,
      ...(updatedOrder.orderNo ? { [updatedOrder.orderNo]: settlement } : {}),
      ...(updatedOrder.order_number ? { [updatedOrder.order_number]: settlement } : {})
    }));

    if (activeBillOrder && (activeBillOrder.id === orderId || activeBillOrder.orderNo === orderId || activeBillOrder.order_number === orderId)) {
      setActiveBillOrder(updatedOrder);
    }

    // 2. Free Table to AVAILABLE if dine-in
    const tableNumber = settlement.tableNumber || existingOrder?.details?.tableNumber || existingOrder?.tableNumber;
    if (tableNumber) {
      const matchedTable = tables.find(t => t.table_number === tableNumber || t.id === `table-${tableNumber}`);
      if (matchedTable) {
        const freedTable: RestaurantTable = {
          ...matchedTable,
          status: "AVAILABLE",
          current_order_id: undefined,
          current_order_number: undefined,
          current_order_total: undefined
        };
        setTables(prev => prev.map(t => t.id === freedTable.id ? freedTable : t));
        saveTableToFirestore(freedTable).catch(e => console.warn("Firestore table free sync:", e));
        fetch(`/api/tables/${matchedTable.id}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "AVAILABLE" })
        }).catch(e => console.warn("Backend table free status:", e));
      }
    }

    // 3. Persist Settlement & Settled Order in Real-Time to Firestore
    saveSettlementToFirestore(settlement).catch(e => console.warn("Firestore settlement sync failed:", e));
    saveOrderToFirestore(updatedOrder).catch(e => console.warn("Firestore order settle sync failed:", e));

    // 4. Persist Settlement & Settled Order to Express Backend (Single Source of Truth)
    fetch("/api/settlements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settlement)
    }).catch(e => console.warn("Backend settlement sync failed:", e));

    fetch(`/api/cashier/orders/${orderId}/payment`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        payment_method: settlement.paymentMethod.toUpperCase(),
        paymentMethod: settlement.paymentMethod,
        payment_status: "PAID",
        settlement
      })
    }).catch(() => {
      fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedOrder)
      }).catch(e => console.warn("Backend order settle sync failed:", e));
    });

    showToast(`Order #${orderId} settled via ${settlement.paymentMethod.toUpperCase()} (₹${settlement.netPayable.toFixed(2)})`, "success");
  };

  const handleUpdateBillStatus = (orderId: string, isPaid: boolean) => {
    let targetOrder = placedOrders.find(o => o.id === orderId);
    if (!targetOrder && activeBillOrder && activeBillOrder.id === orderId) {
      targetOrder = activeBillOrder as PlacedOrder;
    }
    if (!targetOrder) return;

    if (isPaid) {
      const itemsList = targetOrder.items || [];
      const subtotal = itemsList.reduce((acc, it) => acc + (it.price || 0) * (it.qty || 1), 0);
      const discount = targetOrder.discountAmount || 0;
      const taxable = Math.max(0, subtotal - discount);
      const gstRate = targetOrder.isGstEnabled !== false ? (targetOrder.gstRatePercent ?? 8) : 0;
      const cgst = targetOrder.cgst ?? (taxable * (gstRate / 2) / 100);
      const sgst = targetOrder.sgst ?? (taxable * (gstRate / 2) / 100);

      const calculatedNet = targetOrder.total || Number((taxable + cgst + sgst + (targetOrder.packagingCharge || 0) + (targetOrder.serviceCharge || 0) + (targetOrder.deliveryCharge || 0)).toFixed(2));

      const settlementRecord: SettlementRecord = {
        orderId: targetOrder.id,
        serviceType: targetOrder.serviceType || "dine-in",
        customerName: targetOrder.details?.customerName || "Customer",
        tableNumber: targetOrder.details?.tableNumber || "",
        subtotal: subtotal,
        discountType: "flat",
        discountValue: discount,
        discountAmount: discount,
        taxableAmount: taxable,
        isGstEnabled: targetOrder.isGstEnabled !== false,
        gstRatePercent: gstRate,
        cgst: cgst,
        sgst: sgst,
        serviceCharge: targetOrder.serviceCharge || 0,
        packagingCharge: targetOrder.packagingCharge || 0,
        deliveryCharge: targetOrder.deliveryCharge || 0,
        netPayable: calculatedNet,
        paymentMethod: targetOrder.paymentMethod === "scanner" || targetOrder.serviceType === "take-away" ? "upi" : "cash",
        settledAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      handleSettleOrder(orderId, settlementRecord);
    } else {
      // Revert settlement in local React state
      setSettlements(prev => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });

      // Delete settlement from Firestore and Backend
      deleteSettlementFromFirestore(orderId).catch(e => console.warn("Firestore settlement deletion failed:", e));
      fetch(`/api/settlements/${orderId}`, { method: "DELETE" }).catch(e => console.warn("Backend settlement deletion failed:", e));

      // Reset order status to Order Ready so it's active again
      const reopenedOrder: PlacedOrder = {
        ...targetOrder,
        status: "Order Ready"
      };
      setPlacedOrders(prev => prev.map(o => o.id === orderId ? reopenedOrder : o));
      if (activeBillOrder && activeBillOrder.id === orderId) {
        setActiveBillOrder(reopenedOrder);
      }
      saveOrderToFirestore(reopenedOrder).catch(e => console.warn("Firestore order reopen failed:", e));
      fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reopenedOrder)
      }).catch(e => console.warn("Backend order reopen sync failed:", e));

      showToast(`Order #${orderId} bill status updated to Pending Settlement.`);
    }
  };

  // Manager Cash Flow: Save / Reconcile Shift Drawer
  const handleSaveShiftDrawer = async (drawer: ShiftCashDrawer) => {
    setShiftDrawers(prev => {
      const idx = prev.findIndex(d => d.id === drawer.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = drawer;
        return next;
      }
      return [drawer, ...prev];
    });

    try {
      await saveShiftDrawerToFirestore(drawer);
      await fetch(`/api/shift-drawers/${drawer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(drawer)
      });
      showToast(`Shift Drawer ${drawer.id} (${drawer.status}) reconciled & saved!`, "success");
    } catch (e) {
      console.warn("Failed to persist shift drawer:", e);
    }
  };

  // Quick Restock Dish from Inventory Analytics
  const handleUpdateMenuItemStock = async (itemId: string, newStock: number) => {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    const updatedItem: MenuItem = {
      ...item,
      stockQuantity: newStock,
      isAvailable: newStock > 0
    };

    setItems(prev => prev.map(i => i.id === itemId ? updatedItem : i));
    try {
      await saveMenuItemToFirestore(updatedItem);
      await fetch(`/api/menu/${itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedItem)
      });
      showToast(`Stock for ${item.name} updated to ${newStock} units!`, "success");
    } catch (e) {
      console.warn("Failed to update item stock:", e);
    }
  };

  // Dynamic categories list from default presets and items
  const availableCategories = Array.from(
    new Set(["All", ...CATEGORIES.filter(c => c !== "All"), ...items.map(i => i.category).filter(Boolean)])
  );

  // Client-side filtering (Category & Search) & sorting
  const filteredAndSortedItems = items
    .filter(item => {
      // Manager only views available dishes
      if (isManager) {
        const isAvail = item.isAvailable !== false && item.is_available !== false;
        const inStock = item.stockQuantity === undefined || item.stockQuantity > 0;
        if (!isAvail || !inStock) return false;
      }
      const matchesCategory = selectedCategory === "All" || 
        item.category.toLowerCase().trim() === selectedCategory.toLowerCase().trim();
      const matchesSearch = !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "price-asc") {
        return a.price - b.price;
      }
      if (sortBy === "price-desc") {
        return b.price - a.price;
      }
      if (sortBy === "stock") {
        return b.stockQuantity - a.stockQuantity;
      }
      return 0;
    });

  // Tray calculations
  const trayItemsDetails = Object.entries(tray).map(([id, qty]) => {
    const item = items.find(i => i.id === id);
    return { item, qty };
  }).filter(t => t.item !== undefined) as { item: MenuItem; qty: number }[];

  const totalTrayCount = trayItemsDetails.reduce((sum, t) => sum + t.qty, 0);
  const subtotal = trayItemsDetails.reduce((sum, t) => sum + (t.item.price * t.qty), 0);
  const tax = subtotal * 0.08; // 8% GST tax
  const total = subtotal + tax;

  if (isCashierPath && isCashierAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-2 sm:p-4" id="cashier-standalone-portal-view">
        {/* Global Alert Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -20, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: -20, x: "-50%" }}
              className={`fixed top-5 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 px-4.5 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                toast.type === "success" 
                  ? "bg-emerald-950 border-emerald-800 text-emerald-200" 
                  : "bg-rose-950 border-rose-800 text-rose-200"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="h-4.5 w-4.5 text-rose-400 shrink-0" />
              )}
              <span>{toast.message}</span>
              <button 
                onClick={() => setToast(null)}
                className="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-slate-200 ml-1"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Standalone Cashier POS View */}
        <CashierPosModal
          isOpen={true}
          onClose={handleExitCashierMode}
          orders={placedOrders}
          menuItems={items}
          settlements={settlements}
          cashierProfile={cashierProfile}
          onCreateManualOrder={handleCreateManualOrder}
          onSettleOrder={handleSettleOrder}
          onGenerateBill={(ord) => {
            setActiveBillOrder(ord);
            setIsBillReceiptOpen(true);
          }}
        />

        {/* Bill Receipt Modal for Printing Receipts */}
        <BillReceiptModal
          isOpen={isBillReceiptOpen}
          onClose={() => setIsBillReceiptOpen(false)}
          order={activeBillOrder}
          isSettled={activeBillOrder ? !!settlements[activeBillOrder.id] : false}
          isCashier={true}
          onUpdateBillStatus={handleUpdateBillStatus}
        />
      </div>
    );
  }

  // Full-Screen TableOs Enterprise Manager Command Center
  if (isManager || (isManagerPath && isManagerAuthenticated)) {
    return (
      <div className="min-h-screen bg-[#fbf9f4]" id="tableos-manager-dashboard-root">
        {/* Global Alert Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -20, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: -20, x: "-50%" }}
              className={`fixed top-5 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 px-4.5 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                toast.type === "success" 
                  ? "bg-[#346645] border-[#4d7f5c] text-white" 
                  : "bg-[#ba1a1a] border-[#ffdad6] text-white"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle className="h-4.5 w-4.5 text-white shrink-0" />
              ) : (
                <AlertCircle className="h-4.5 w-4.5 text-white shrink-0" />
              )}
              <span>{toast.message}</span>
              <button 
                onClick={() => setToast(null)}
                className="p-0.5 rounded hover:bg-white/20 text-white ml-1 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <ManagerDashboardView
          orders={placedOrders}
          settlements={settlements}
          menuItems={items}
          shiftDrawers={shiftDrawers}
          tables={tables}
          tableBookings={tableBookings}
          cashierProfile={cashierProfile}
          onUpdateCashierProfile={handleUpdateCashierProfile}
          onExitManagerMode={handleExitManagerMode}
          onOpenCashierPos={() => setIsCashierPosOpen(true)}
          onOpenKitchen={() => {
            setIsManager(false);
            setIsKitchen(true);
            showToast("Switched to Kitchen Staff live desk.", "success");
          }}
          onGenerateBill={(ord) => {
            setActiveBillOrder(ord);
            setIsBillReceiptOpen(true);
          }}
          onEditOrder={(ord) => {
            setEditingOrder(ord);
            setIsEditOrderOpen(true);
          }}
          onSaveShiftDrawer={handleSaveShiftDrawer}
          onUpdateMenuItemStock={handleUpdateMenuItemStock}
          onToggleMenuItemAvailability={async (itemId, isAvailable) => {
            const item = items.find(i => i.id === itemId);
            if (!item) return;
            const updated = { ...item, isAvailable, is_available: isAvailable };
            handleFormSubmit(updated);
          }}
          onAddNewDish={() => {
            setEditingItem(null);
            setIsModalOpen(true);
          }}
          isPrepaidOnly={isPrepaidOnly}
          onTogglePrepaidMode={handleTogglePrepaidMode}
          onClearAllOrders={handleClearAllOrders}
          onShowToast={showToast}
        />

        {/* Modals needed in Manager Mode */}
        <BillReceiptModal
          isOpen={isBillReceiptOpen}
          onClose={() => setIsBillReceiptOpen(false)}
          order={activeBillOrder}
          isSettled={activeBillOrder ? !!settlements[activeBillOrder.id] : false}
          isCashier={true}
          onUpdateBillStatus={handleUpdateBillStatus}
        />

        <CashierPosModal
          isOpen={isCashierPosOpen}
          onClose={() => setIsCashierPosOpen(false)}
          orders={placedOrders}
          menuItems={items}
          settlements={settlements}
          cashierProfile={cashierProfile}
          onCreateManualOrder={handleCreateManualOrder}
          onSettleOrder={handleSettleOrder}
          onGenerateBill={(ord) => {
            setActiveBillOrder(ord);
            setIsBillReceiptOpen(true);
          }}
        />

        <EditOrderModal
          isOpen={isEditOrderOpen}
          onClose={() => {
            setIsEditOrderOpen(false);
            setEditingOrder(null);
          }}
          order={editingOrder}
          onSaveOrder={handleSaveEditedOrder}
        />

        <DishFormModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingItem(null);
          }}
          onSubmit={handleFormSubmit}
          editingItem={editingItem}
        />
      </div>
    );
  }

  // If staff path requested but not authenticated, render the Unified Auth Portal
  if ((isManagerPath && !isManagerAuthenticated) || (isKitchenPath && !isKitchenAuthenticated) || (isCashierPath && !isCashierAuthenticated)) {
    return (
      <AuthPage
        initialMode={authPageMode}
        userDetectedEmail="muthukumar82508@gmail.com"
        onManagerLogin={() => {
          sessionStorage.setItem("manager_authenticated", "true");
          sessionStorage.setItem("manager_active", "true");
          localStorage.setItem("manager_authenticated", "true");
          setIsManagerAuthenticated(true);
          setIsAuthPageActive(false);
          setIsManager(true);
          setIsKitchen(false);
          setIsCashierPosOpen(false);
          setIsKitchenPath(false);
          setIsCashierPath(false);
          setIsManagerPath(true);
          showToast("Executive Authorization Granted! Welcome, General Manager.", "success");
        }}
        onKitchenLogin={() => {
          sessionStorage.setItem("kitchen_authenticated", "true");
          sessionStorage.setItem("kitchen_active", "true");
          localStorage.setItem("kitchen_authenticated", "true");
          setIsKitchenAuthenticated(true);
          setIsAuthPageActive(false);
          setIsKitchen(true);
          setIsManager(false);
          setIsCashierPosOpen(false);
          setIsManagerPath(false);
          setIsCashierPath(false);
          setIsKitchenPath(true);
          showToast("Kitchen staff authenticated. Live KOT & Order Queue loaded.", "success");
        }}
        onCashierLogin={() => {
          sessionStorage.setItem("cashier_authenticated", "true");
          sessionStorage.setItem("cashier_active", "true");
          localStorage.setItem("cashier_authenticated", "true");
          setIsCashierAuthenticated(true);
          setIsAuthPageActive(false);
          setIsCashierPosOpen(true);
          setIsManager(false);
          setIsKitchen(false);
          setIsManagerPath(false);
          setIsKitchenPath(false);
          setIsCashierPath(true);
          showToast("Cashier authenticated. POS & Billing Terminal active.", "success");
        }}
        onSuccess={(profile) => {
          setCustomerProfile(profile);
          setIsAuthPageActive(false);
          if (window.location.hash.includes("login") || window.location.hash.includes("signup") || window.location.hash.includes("signin") || window.location.hash.includes("register")) {
            window.location.hash = "";
          }
          if (window.location.search.includes("login") || window.location.search.includes("signup") || window.location.search.includes("page=auth")) {
            window.history.replaceState(null, "", window.location.pathname);
          }
          showToast(`Welcome, ${profile.name}! Signed in successfully with ${profile.authProvider === 'google' ? 'Google' : 'email'}.`, "success");
        }}
        onBackToMenu={() => {
          setIsAuthPageActive(false);
          setIsManagerPath(false);
          setIsKitchenPath(false);
          setIsCashierPath(false);
          if (window.location.hash.includes("login") || window.location.hash.includes("signup") || window.location.hash.includes("signin") || window.location.hash.includes("register") || window.location.hash.includes("manager") || window.location.hash.includes("kitchen") || window.location.hash.includes("cashier")) {
            window.location.hash = "";
          }
          if (window.location.search.includes("login") || window.location.search.includes("signup") || window.location.search.includes("page=auth") || window.location.search.includes("manager") || window.location.search.includes("kitchen") || window.location.search.includes("cashier")) {
            window.history.replaceState(null, "", window.location.pathname);
          }
        }}
      />
    );
  }

  // Dedicated Full-Page Unified Auth Portal (Customers, Manager, Kitchen, Cashier)
  if (isAuthPageActive && !isKitchen && !isManager && !isCashierPosOpen) {
    return (
      <AuthPage
        initialMode={authPageMode}
        userDetectedEmail="muthukumar82508@gmail.com"
        onManagerLogin={() => {
          sessionStorage.setItem("manager_authenticated", "true");
          sessionStorage.setItem("manager_active", "true");
          localStorage.setItem("manager_authenticated", "true");
          setIsManagerAuthenticated(true);
          setIsAuthPageActive(false);
          setIsManager(true);
          setIsKitchen(false);
          setIsCashierPosOpen(false);
          setIsKitchenPath(false);
          setIsCashierPath(false);
          setIsManagerPath(true);
          showToast("Executive Authorization Granted! Welcome, General Manager.", "success");
        }}
        onKitchenLogin={() => {
          sessionStorage.setItem("kitchen_authenticated", "true");
          sessionStorage.setItem("kitchen_active", "true");
          localStorage.setItem("kitchen_authenticated", "true");
          setIsKitchenAuthenticated(true);
          setIsAuthPageActive(false);
          setIsKitchen(true);
          setIsManager(false);
          setIsCashierPosOpen(false);
          setIsManagerPath(false);
          setIsCashierPath(false);
          setIsKitchenPath(true);
          showToast("Kitchen staff authenticated. Live KOT & Order Queue loaded.", "success");
        }}
        onCashierLogin={() => {
          sessionStorage.setItem("cashier_authenticated", "true");
          sessionStorage.setItem("cashier_active", "true");
          localStorage.setItem("cashier_authenticated", "true");
          setIsCashierAuthenticated(true);
          setIsAuthPageActive(false);
          setIsCashierPosOpen(true);
          setIsManager(false);
          setIsKitchen(false);
          setIsManagerPath(false);
          setIsKitchenPath(false);
          setIsCashierPath(true);
          showToast("Cashier authenticated. POS & Billing Terminal active.", "success");
        }}
        onSuccess={(profile) => {
          setCustomerProfile(profile);
          setIsAuthPageActive(false);
          if (window.location.hash.includes("login") || window.location.hash.includes("signup") || window.location.hash.includes("signin") || window.location.hash.includes("register")) {
            window.location.hash = "";
          }
          if (window.location.search.includes("login") || window.location.search.includes("signup") || window.location.search.includes("page=auth")) {
            window.history.replaceState(null, "", window.location.pathname);
          }
          showToast(`Welcome, ${profile.name}! Signed in successfully with ${profile.authProvider === 'google' ? 'Google' : 'email'}.`, "success");
        }}
        onBackToMenu={() => {
          setIsAuthPageActive(false);
          if (window.location.hash.includes("login") || window.location.hash.includes("signup") || window.location.hash.includes("signin") || window.location.hash.includes("register")) {
            window.location.hash = "";
          }
          if (window.location.search.includes("login") || window.location.search.includes("signup") || window.location.search.includes("page=auth")) {
            window.history.replaceState(null, "", window.location.pathname);
          }
        }}
      />
    );
  }

  // Customer View: Render the complete Bistro Design System App
  if (!isKitchen && !isManager) {
    return (
      <div className="min-h-screen bg-[#faf9f6] flex flex-col justify-between font-sans" id="app-root-view">
        {/* Global Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -20, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: -20, x: "-50%" }}
              className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4.5 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                toast.type === "success" 
                  ? "bg-emerald-50 border-emerald-100 text-emerald-800" 
                  : "bg-rose-50 border-rose-100 text-rose-800"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
              ) : (
                <AlertCircle className="h-4.5 w-4.5 text-rose-500 shrink-0" />
              )}
              <span>{toast.message}</span>
              <button 
                onClick={() => setToast(null)}
                className="p-0.5 rounded hover:bg-black/5 text-slate-400 hover:text-slate-600 ml-1"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <BistroApp
          isPrepaidOnly={isPrepaidOnly}
          customerProfile={customerProfile}
          onProfileUpdated={(p) => setCustomerProfile(p)}
          onOpenAuthPage={(mode) => {
            setAuthPageMode(mode);
            setIsAuthPageActive(true);
          }}
          onOpenAuthModal={() => {
            setAuthPageMode("signin");
            setIsAuthPageActive(true);
          }}
          onOpenKitchen={() => {
            window.history.pushState({}, "", "/kitchen");
            window.dispatchEvent(new Event("popstate"));
          }}
          onOpenCashier={() => {
            setIsCashierPosOpen(true);
          }}
          onOpenManager={() => {
            window.history.pushState({}, "", "/manager");
            window.dispatchEvent(new Event("popstate"));
          }}
          myCustomerOrders={myOrdersForCustomer}
          onPlaceRealOrder={handlePlaceBistroOrder}
          onShowToast={showToast}
          backendMenuItems={items}
          onViewInvoice={(ord) => {
            setActiveBillOrder(ord);
            setIsBillReceiptOpen(true);
          }}
        />

        {/* Customer Login Modal */}
        <CustomerLoginModal
          isOpen={isCustomerLoginOpen}
          onClose={() => setIsCustomerLoginOpen(false)}
          onLoginSuccess={(profile) => {
            setCustomerProfile(profile);
            showToast(`Welcome, ${profile.name}! Customer account signed in.`, "success");
          }}
          onManagerLogin={() => {
            sessionStorage.setItem("manager_authenticated", "true");
            sessionStorage.setItem("manager_active", "true");
            localStorage.setItem("manager_authenticated", "true");
            setIsManagerAuthenticated(true);
            setIsAuthPageActive(false);
            setIsManager(true);
            setIsKitchen(false);
            setIsCashierPosOpen(false);
            setIsCustomerLoginOpen(false);
            showToast("Executive Authorization Granted! Welcome, General Manager.", "success");
          }}
          onKitchenLogin={() => {
            sessionStorage.setItem("kitchen_authenticated", "true");
            sessionStorage.setItem("kitchen_active", "true");
            localStorage.setItem("kitchen_authenticated", "true");
            setIsKitchenAuthenticated(true);
            setIsAuthPageActive(false);
            setIsKitchen(true);
            setIsManager(false);
            setIsCashierPosOpen(false);
            setIsCustomerLoginOpen(false);
            showToast("Kitchen staff authenticated. Live KOT & Order Queue loaded.", "success");
          }}
          onCashierLogin={() => {
            sessionStorage.setItem("cashier_authenticated", "true");
            sessionStorage.setItem("cashier_active", "true");
            localStorage.setItem("cashier_authenticated", "true");
            setIsCashierAuthenticated(true);
            setIsAuthPageActive(false);
            setIsCashierPosOpen(true);
            setIsManager(false);
            setIsKitchen(false);
            setIsCustomerLoginOpen(false);
            showToast("Cashier authenticated. POS & Billing Terminal active.", "success");
          }}
          onOpenFullAuthPage={(mode) => {
            setAuthPageMode(mode);
            setIsAuthPageActive(true);
          }}
        />

        {/* Cashier Modal */}
        <CashierPosModal
          isOpen={isCashierPosOpen}
          onClose={() => setIsCashierPosOpen(false)}
          orders={placedOrders}
          menuItems={items}
          settlements={settlements}
          onCreateManualOrder={handleCreateManualOrder}
          onSettleOrder={handleSettleOrder}
          onGenerateBill={(ord) => {
            setActiveBillOrder(ord);
            setIsBillReceiptOpen(true);
          }}
        />

        {/* Bill Receipt Modal */}
        <BillReceiptModal
          isOpen={isBillReceiptOpen}
          onClose={() => setIsBillReceiptOpen(false)}
          order={activeBillOrder}
          isSettled={activeBillOrder ? !!settlements[activeBillOrder.id] : false}
          isCashier={isCashierPath || isCashierPosOpen}
          onUpdateBillStatus={handleUpdateBillStatus}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-between" id="app-root-view">
      
      {/* 1. Global Alert Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -20, x: "-50%" }}
            className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4.5 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              toast.type === "success" 
                ? "bg-emerald-50 border-emerald-100 text-emerald-800" 
                : "bg-rose-50 border-rose-100 text-rose-800"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="h-4.5 w-4.5 text-rose-500 shrink-0" />
            )}
            <span>{toast.message}</span>
            <button 
              onClick={() => setToast(null)}
              className="p-0.5 rounded hover:bg-black/5 text-slate-400 hover:text-slate-600 ml-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex-1">
        
        {/* 2. Top App Navigation / Control Bar */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className={`h-11 w-11 rounded-xl flex items-center justify-center shadow-sm ${
              isManager 
                ? "bg-gradient-to-br from-emerald-600 to-teal-800 text-white" 
                : isKitchen 
                ? "bg-[#346645] text-white" 
                : "bg-gradient-to-br from-amber-500 to-amber-700 text-white"
            }`}>
              {isManager ? (
                <ShieldCheck className="h-6 w-6 text-emerald-300" />
              ) : isKitchen ? (
                <ChefHat className="h-6 w-6 text-white" />
              ) : (
                <UtensilsCrossed className="h-6 w-6 text-amber-100" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-[#1b1c19]">
                  {isManager 
                    ? "Restaurant Management & Executive Portal" 
                    : isKitchen 
                    ? "Kitchen Operations Portal" 
                    : "Restaurant Dining & Gourmet Menu"}
                </h1>
                {isManager && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300 uppercase tracking-wide">
                    Manager Mode
                  </span>
                )}
                {isKitchen && !isManager && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#346645]/10 text-[#346645] border border-[#346645]/20 uppercase tracking-wide">
                    Kitchen Staff
                  </span>
                )}
                {!isKitchen && !isManager && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-wide">
                    Customer Menu
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                  {!isKitchen && !isManager ? "Dine-In & Takeaway Ordering" : "Server Connected"}
                  <Server className="h-3 w-3 text-slate-400" />
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Customer Account, Table Booking & Order History (Customer Mode) */}
            {!isKitchen && !isManager && (
              <>
                <button
                  onClick={() => {
                    if (!customerProfile) {
                      showToast("Please sign in or create an account to book a table.", "error");
                      setIsCustomerLoginOpen(true);
                      return;
                    }
                    setIsBookTableOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                  id="header-book-table-btn"
                >
                  <UtensilsCrossed className="h-3.5 w-3.5 text-white" />
                  <span>Book Table for Later</span>
                </button>

                <button
                  onClick={() => setIsCustomerHistoryOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                  id="header-order-history-btn"
                >
                  <Receipt className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Account & Bill History</span>
                  {customerActiveBill ? (
                    <span className="bg-emerald-500 text-slate-950 px-1.5 py-0.2 rounded-md font-mono text-[10px] font-extrabold animate-pulse">
                      Active: ₹{customerActiveBill.total.toFixed(0)}
                    </span>
                  ) : (
                    myOrdersForCustomer.length > 0 && (
                      <span className="bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded-md font-mono text-[10px]">
                        {myOrdersForCustomer.length}
                      </span>
                    )
                  )}
                </button>

                {customerProfile ? (
                  <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-xl shadow-xs">
                    <button
                      onClick={() => setIsCustomerHistoryOpen(true)}
                      className="flex items-center gap-2 hover:text-emerald-950 transition cursor-pointer text-left"
                      title="Open Account & Order History"
                    >
                      {customerProfile.photoURL ? (
                        <img 
                          src={customerProfile.photoURL} 
                          alt={customerProfile.name}
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 rounded-full border border-emerald-300 object-cover" 
                        />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                          {customerProfile.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-emerald-950 hover:underline leading-none">
                            {customerProfile.name}
                          </span>
                          {customerProfile.authProvider === "google" && (
                            <span title="Signed in with Google" className="inline-flex items-center">
                              <svg className="w-3 h-3" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
                                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                              </svg>
                            </span>
                          )}
                        </div>
                        {customerProfile.email && (
                          <span className="text-[10px] text-slate-500 truncate max-w-[120px] sm:max-w-[150px]">
                            {customerProfile.email}
                          </span>
                        )}
                      </div>
                    </button>
                    <button
                      onClick={async () => {
                        await logOutCustomer();
                        setCustomerProfile(null);
                        showToast("Logged out of customer account.");
                      }}
                      className="p-1 hover:bg-emerald-100 rounded-lg text-emerald-700 transition-colors cursor-pointer ml-1"
                      title="Sign Out"
                      id="customer-logout-btn"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    {/* Google Auth Direct Quick Button */}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const profile = await signInWithGoogle();
                          setCustomerProfile(profile);
                          showToast(`Welcome, ${profile.name}! Signed in with Google.`, "success");
                        } catch (err: any) {
                          showToast(err?.message || "Google sign in failed.", "error");
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs transition-all flex items-center gap-2 cursor-pointer"
                      id="header-google-signin-btn"
                      title="Quick 1-Click Sign In with Google"
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
                        <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                      </svg>
                      <span className="hidden sm:inline">Google Sign In</span>
                    </button>

                    {/* Dedicated Sign In Page / Modal */}
                    <button
                      onClick={() => {
                        setAuthPageMode("signin");
                        setIsAuthPageActive(true);
                      }}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                      id="customer-login-modal-trigger"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Sign In</span>
                    </button>

                    {/* Sign Up Page Link */}
                    <button
                      onClick={() => {
                        setAuthPageMode("signup");
                        setIsAuthPageActive(true);
                      }}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-all flex items-center gap-1.5 cursor-pointer border border-slate-200"
                      id="customer-signup-btn"
                    >
                      <User className="h-3.5 w-3.5 text-slate-600" />
                      <span>Sign Up</span>
                    </button>
                  </div>
                )}
              </>
            )}



            {/* Manager Mode Exit */}
            {isManager && (
              <button
                onClick={handleExitManagerMode}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/50 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                id="exit-manager-btn"
              >
                <X className="h-3.5 w-3.5" />
                Logout Manager
              </button>
            )}

            {/* Kitchen Mode Exit */}
            {isKitchen && !isManager && (
              <button
                onClick={handleExitKitchenMode}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/50 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                id="exit-kitchen-btn"
              >
                <X className="h-3.5 w-3.5" />
                Logout Kitchen
              </button>
            )}

            {isCashierPath && (
              <button
                onClick={handleExitCashierMode}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 border border-amber-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                id="exit-cashier-btn"
              >
                <X className="h-3.5 w-3.5" />
                Logout Cashier
              </button>
            )}

            {/* STRICT MANAGER ONLY: Manager Analytics & Cash Flow Button */}
            {isManager && (
              <button
                onClick={() => setIsManagerAnalyticsOpen(true)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-sm border border-emerald-400/30"
                id="header-manager-analytics-btn"
                title="Manager Revenue, Cash Flow, Payment Channels & Shift Audits"
              >
                <TrendingUp className="h-3.5 w-3.5 text-emerald-200" />
                <span>Manager Analytics & Cash Flow</span>
              </button>
            )}

            {isKitchen && (
              <>
                <button
                  onClick={() => setIsKitchenHistoryOpen(true)}
                  className="px-3.5 py-2 bg-[#f5f3ee] hover:bg-[#f0eee9] text-[#1b1c19] text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors border border-[#e4e2dd] cursor-pointer shadow-xs"
                  id="kitchen-history-modal-btn"
                >
                  <Receipt className="h-4 w-4 text-[#346645]" />
                  KOT Logs & History
                </button>

                <button
                  onClick={handleAddNewClick}
                  className="px-4 py-2 bg-[#e05a47] hover:bg-[#c94a38] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer active:scale-95"
                  id="add-new-dish-btn"
                >
                  <Plus className="h-4 w-4" />
                  Add Menu Dish
                </button>
              </>
            )}
          </div>
        </header>

        {/* 3. Stat Dashboard - Shown in Kitchen View & Manager View */}
        {(isKitchen || isManager) && (
          <StatsDashboard 
            items={items} 
            orders={placedOrders} 
            settlements={settlements} 
            isManager={isManager}
            onOpenAnalytics={() => {
              if (isManager) {
                setIsManagerAnalyticsOpen(true);
              } else {
                setIsManagerLoginModalOpen(true);
              }
            }} 
          />
        )}

        {/* Live Kitchen Orders & Status Management Panel */}
        {isKitchen && (
          <div className="bg-white text-[#1b1c19] p-5 rounded-3xl border border-[#e4e2dd] mb-6 shadow-xs space-y-4" id="kitchen-orders-manager-panel">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e4e2dd]/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[#346645] text-white rounded-xl shadow-xs">
                  <ChefHat className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base flex items-center gap-2 text-[#1b1c19]">
                    Live Kitchen Orders &amp; Status Manager
                    <span className="text-xs bg-[#346645] text-white font-extrabold px-2.5 py-0.5 rounded-full font-mono">
                      {placedOrders.length} Active
                    </span>
                  </h3>
                  <p className="text-xs text-[#56423c]">
                    Real-time status updates: Being Prepared ➔ Prepared ➔ Order Ready ➔ Delivered
                  </p>
                </div>
              </div>
            </div>

            {placedOrders.length === 0 ? (
              <div className="text-center py-8 bg-[#faf9f6] rounded-2xl border border-[#e4e2dd] text-[#56423c] text-xs">
                <Clock className="h-7 w-7 text-[#8a726a] mx-auto mb-2 opacity-60" />
                <p className="font-bold text-[#1b1c19]">No active kitchen orders</p>
                <p className="text-[11px] text-[#56423c] mt-0.5">When customers or waiters place orders, they will appear here live.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto pr-1">
                {placedOrders.map((ord) => {
                  const statusColors = {
                    "Being Prepared": "bg-[#ffddbb] text-[#603900] border-[#e4e2dd]",
                    "Prepared": "bg-[#f0eee9] text-[#1b1c19] border-[#e4e2dd]",
                    "Order Ready": "bg-[#ffdcc1] text-[#885200] border-[#e4e2dd]",
                    "Delivered": "bg-[#b9efc5] text-[#00210e] border-[#346645]/30"
                  }[ord.status || "Being Prepared"];

                  return (
                    <div key={ord.id} className="p-4 bg-[#faf9f6] rounded-2xl border border-[#e4e2dd] space-y-3 flex flex-col justify-between hover:border-[#e05a47]/30 transition-all shadow-xs">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-[#e05a47] font-bold">{ord.id}</span>
                          <span className="text-[#56423c] text-[11px]">{ord.timestamp}</span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                          <span className="font-bold text-[#1b1c19]">
                            {ord.serviceType === "dine-in" ? `Dine-In (Table #${ord.details?.tableNumber || "1"})` : `Takeaway (${ord.details?.pickupTime || "Immediate"})`}
                          </span>
                          <span className="text-[#56423c]">{ord.details?.customerName || "Guest"}</span>
                        </div>

                        {/* Status Badge */}
                        <div className="pt-0.5">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${statusColors}`}>
                            <span className="w-2 h-2 rounded-full bg-current animate-ping" />
                            Status: {ord.status || "Being Prepared"}
                          </span>
                        </div>

                        {/* Items List */}
                        <div className="bg-white p-3 rounded-xl space-y-1 text-xs border border-[#e4e2dd]">
                          {(ord.items || []).map((it, idx) => (
                            <div key={idx} className="flex justify-between text-[#1b1c19]">
                              <span><strong className="text-[#346645]">{it.qty}x</strong> {it.name}</span>
                              <span className="font-mono text-[#56423c]">₹{((it.price || 0) * (it.qty || 1)).toFixed(2)}</span>
                            </div>
                          ))}
                          {ord.specialNotes && (
                            <div className="pt-1.5 border-t border-[#e4e2dd]/60 text-[11px] text-[#e05a47] italic">
                              Note: {ord.specialNotes}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status Update Quick Stepper */}
                      <div className="space-y-2 pt-2 border-t border-[#e4e2dd]/60">
                        <p className="text-[10px] font-bold text-[#56423c] uppercase tracking-wider">Update Status</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(["Being Prepared", "Prepared", "Order Ready", "Delivered"] as OrderStatus[]).map((st) => (
                            <button
                              key={st}
                              onClick={() => handleQuickStatusChange(ord.id, st)}
                              className={`py-1.5 px-2 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
                                ord.status === st
                                  ? "bg-[#346645] text-white shadow-xs font-extrabold"
                                  : "bg-white hover:bg-[#f0eee9] text-[#56423c] border border-[#e4e2dd]"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>

                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => {
                              setEditingOrder(ord);
                              setIsEditOrderOpen(true);
                            }}
                            className="flex-1 py-1.5 bg-[#f0eee9] hover:bg-[#eae8e3] text-[#1b1c19] text-[11px] font-bold rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer border border-[#e4e2dd]"
                            id={`kitchen-edit-btn-${ord.id}`}
                          >
                            <Edit3 className="h-3 w-3 text-[#56423c]" />
                            Edit Details
                          </button>
                          <button
                            onClick={() => {
                              setActiveBillOrder(ord);
                              setIsBillReceiptOpen(true);
                            }}
                            className="py-1.5 px-3 bg-[#e05a47] hover:bg-[#c94a38] text-white text-[11px] font-bold rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-xs active:scale-95"
                            id={`kitchen-bill-btn-${ord.id}`}
                          >
                            <Printer className="h-3 w-3" />
                            Bill
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Live Customer Active Orders & Billing Status Tracker (Persists until settled) */}
        {!isKitchen && !isManager && placedOrders.filter(o => !settlements[o.id]).length > 0 && (
          <div className="bg-gradient-to-r from-slate-900 to-slate-850 text-white p-4 sm:p-5 rounded-2xl border border-slate-800 mb-6 shadow-xl space-y-3.5" id="customer-live-orders-tracker">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base flex items-center gap-2 text-white">
                    Active Orders & Billing Status
                    <span className="text-xs bg-emerald-500 text-slate-950 font-extrabold px-2.5 py-0.5 rounded-full">
                      {placedOrders.filter(o => !settlements[o.id]).length} Active
                    </span>
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-400">
                    Orders currently in preparation. Bill status is updated upon payment settlement.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsCustomerHistoryOpen(true)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                  id="view-all-customer-history-btn"
                >
                  <Receipt className="h-3.5 w-3.5 text-emerald-400" />
                  <span>View Tax Invoices ({myOrdersForCustomer.length})</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {placedOrders.filter(o => !settlements[o.id]).map((ord) => {
                const statusStyles = {
                  "Being Prepared": "bg-amber-500/20 text-amber-300 border-amber-500/40",
                  "Prepared": "bg-blue-500/20 text-blue-300 border-blue-500/40",
                  "Order Ready": "bg-purple-500/20 text-purple-300 border-purple-500/40",
                  "Delivered": "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                }[ord.status || "Being Prepared"];

                return (
                  <div key={ord.id} className="p-3.5 bg-slate-800/80 rounded-xl border border-slate-700 space-y-2.5 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-emerald-400 font-extrabold">{ord.id}</span>
                        <span className="text-slate-400 text-[11px]">{ord.timestamp}</span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-200">
                          {ord.serviceType === "dine-in" ? `🍽️ Table #${ord.details.tableNumber || "1"}` : `🥡 Takeaway (${ord.details.pickupTime})`}
                        </span>
                        <span className="text-slate-300 text-[11px]">{ord.details.customerName || "Customer"}</span>
                      </div>

                      {/* Status and Bill Status indicators */}
                      <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${statusStyles}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                          Kitchen: {ord.status || "Being Prepared"}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Bill: Pending Settlement
                        </span>
                      </div>

                      {/* Dishes Breakdown */}
                      <div className="bg-slate-900/90 p-2.5 rounded-lg space-y-1 text-xs border border-slate-800">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between text-slate-300 text-[11px]">
                            <span><strong className="text-emerald-400">{it.qty}x</strong> {it.name}</span>
                            <span className="font-mono text-slate-400">₹{(it.price * it.qty).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-700/80 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-bold">Unsettled Total</span>
                        <span className="text-sm font-extrabold font-mono text-emerald-400">₹{ord.total.toFixed(2)}</span>
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          onClick={() => {
                            setEditingOrder(ord);
                            setIsEditOrderOpen(true);
                          }}
                          className="px-2 py-1 bg-slate-700 hover:bg-slate-650 text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          Modify
                        </button>
                        <button
                          onClick={() => {
                            setActiveBillOrder(ord);
                            setIsBillReceiptOpen(true);
                          }}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Receipt className="h-3 w-3" />
                          Bill
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Manager Mode Status Banner */}
        {isManager && (
          <div className="mb-6 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-emerald-600 text-white rounded-lg">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-emerald-950 flex items-center gap-2">
                  Manager Catalog View (Active & Available Dishes Only)
                  <span className="text-[10px] bg-emerald-200 text-emerald-900 font-extrabold px-2 py-0.5 rounded-full">
                    {filteredAndSortedItems.length} Available
                  </span>
                </p>
                <p className="text-[11px] text-emerald-800">
                  Manager mode displays available menu items for audit and review. Ordering is strictly disabled.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsManagerAnalyticsOpen(true)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              View Cash Flow & Analytics
            </button>
          </div>
        )}

        {/* 4. Controls: Categories, Search, Sorting */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
          
          {/* Categories Tab Selector */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1.5 lg:pb-0 scrollbar-none">
            {availableCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
                id={`cat-tab-${cat}`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search and Sort Inputs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder={isKitchen ? "Search menu..." : "Search delicious food..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-slate-400 bg-slate-50/50"
                id="search-input-field"
              />
            </div>

            {/* Sort Selector */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="appearance-none w-full bg-white border border-slate-200 pl-3 pr-8 py-1.5 rounded-lg text-xs font-semibold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-slate-400 cursor-pointer"
                id="sort-select-field"
              >
                <option value="name">Sort: A-Z Name</option>
                <option value="price-asc">Sort: Price Low-High</option>
                <option value="price-desc">Sort: Price High-Low</option>
                <option value="stock">Sort: Stock Count</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Content Layout: Master Grid + Customer Tray Sidebar */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Main Grid Area */}
          <div className="flex-1 w-full">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 py-12" id="grid-skeleton-loading">
                {[1, 2, 4, 5].map((i) => (
                  <div key={i} className="bg-white rounded-xl border border-slate-200 h-80 animate-pulse flex flex-col justify-between overflow-hidden">
                    <div className="h-44 bg-slate-100" />
                    <div className="p-4 space-y-3 flex-1">
                      <div className="h-4.5 bg-slate-200 rounded-md w-3/4" />
                      <div className="h-3 bg-slate-100 rounded-md w-full" />
                      <div className="h-3 bg-slate-100 rounded-md w-5/6" />
                    </div>
                    <div className="p-3 bg-slate-50/80 border-t border-slate-100 h-12" />
                  </div>
                ))}
              </div>
            ) : filteredAndSortedItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-md mx-auto my-12 w-full" id="grid-empty-state">
                <Coffee className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-base font-bold text-slate-900 mb-1">
                  No Dishes Found
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                  {searchQuery 
                    ? `We couldn't find any dishes matching "${searchQuery}" in our ${selectedCategory} menu.`
                    : `The database doesn't have any items registered under the "${selectedCategory}" category.`}
                </p>
                <div className="mt-6 flex justify-center gap-3">
                  {(searchQuery || selectedCategory !== "All") && (
                    <button
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory("All");
                        fetchDishes("All");
                      }}
                      className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  )}
                  {isKitchen && (
                    <button
                      onClick={handleAddNewClick}
                      className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-850 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add New Item
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <motion.div 
                layout
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  !isKitchen && !isManager && totalTrayCount > 0 
                    ? "lg:grid-cols-2 xl:grid-cols-3" 
                    : "lg:grid-cols-3 xl:grid-cols-4"
                } gap-6 mb-12`}
                id="dishes-active-grid"
              >
                <AnimatePresence mode="popLayout">
                  {filteredAndSortedItems.map((item) => (
                    <DishCard
                      key={item.id}
                      item={item}
                      isKitchen={isKitchen}
                      isManager={isManager}
                      onEdit={handleEditClick}
                      onDelete={handleDeleteItem}
                      onToggleAvailability={handleToggleAvailability}
                      onAddToTray={isManager ? undefined : handleAddToTray}
                      onRemoveFromTray={isManager ? undefined : handleRemoveFromTray}
                      trayQuantity={isManager ? 0 : (tray[item.id] || 0)}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </div>

          {/* Customer View Sticky Tray Sidebar */}
          {!isKitchen && !isManager && totalTrayCount > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full lg:w-80 bg-white rounded-2xl border border-slate-200 shadow-md p-5 sticky top-6 shrink-0"
              id="customer-tray-sidebar"
            >
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4.5 w-4.5 text-emerald-600" />
                  <h3 className="font-bold text-slate-950 text-sm">Your Order Tray</h3>
                </div>
                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-full font-mono">
                  {totalTrayCount} items
                </span>
              </div>

              {/* Items List */}
              <div className="space-y-3.5 max-h-64 overflow-y-auto mb-4 pr-1">
                {trayItemsDetails.map(({ item, qty }) => (
                  <div key={item.id} className="flex items-center justify-between text-xs gap-2 p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 truncate">{item.name}</p>
                      <p className="text-slate-500 font-mono text-[10px]">₹{(item.price * qty).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-2xs">
                      <button
                        onClick={() => handleRemoveFromTray(item)}
                        className="h-5 w-5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center transition-colors cursor-pointer text-xs"
                        title="Decrease quantity"
                      >
                        -
                      </button>
                      <span className="font-bold font-mono text-emerald-700 text-[11px] min-w-[20px] text-center">
                        Qty: {qty}
                      </span>
                      <button
                        onClick={() => handleAddToTray(item)}
                        className="h-5 w-5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center transition-colors cursor-pointer text-xs"
                        title="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pricing breakdown */}
              <div className="border-t border-slate-100 pt-3.5 space-y-2 text-xs text-slate-500 mb-5 font-medium">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono text-slate-800">₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Est. GST (8%)</span>
                  <span className="font-mono text-slate-800">₹{tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2.5 text-slate-950 font-bold text-sm">
                  <span>Total</span>
                  <span className="font-mono text-emerald-600">₹{total.toFixed(2)}</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="space-y-2">
                <button
                  onClick={handlePlaceOrderClick}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer text-center block"
                  id="place-order-tray-btn"
                >
                  Place Kitchen Order
                </button>
                <button
                  onClick={() => {
                    if (window.confirm("Are you sure you want to empty your current tray?")) {
                      setTray({});
                      showToast("Tray cleared.");
                    }
                  }}
                  className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 text-xs font-semibold rounded-xl border border-slate-200/60 transition-all cursor-pointer"
                  id="clear-tray-btn"
                >
                  Clear Tray
                </button>
              </div>
            </motion.div>
          )}

        </div>

        {/* Customer Page Footer with Staff Portal Information */}
        {!isKitchen && !isManager && (
          <footer className="mt-16 pt-8 pb-10 border-t border-slate-200 text-slate-500 text-xs">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-slate-700 font-semibold">
                <UtensilsCrossed className="h-4 w-4 text-amber-600" />
                <span>Restaurant Dining & Online Menu</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap justify-center">
                <span className="text-slate-400 font-medium">Staff Portal Access:</span>
                <a
                  href="/kitchen"
                  onClick={(e) => {
                    e.preventDefault();
                    window.history.pushState({}, "", "/kitchen");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
                  id="footer-kitchen-portal-link"
                >
                  Kitchen Portal (/kitchen)
                </a>
                <a
                  href="/cashier"
                  onClick={(e) => {
                    e.preventDefault();
                    window.history.pushState({}, "", "/cashier");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
                  id="footer-cashier-portal-link"
                >
                  Cashier POS (/cashier)
                </a>
                <a
                  href="/manager"
                  onClick={(e) => {
                    e.preventDefault();
                    window.history.pushState({}, "", "/manager");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
                  id="footer-manager-portal-link"
                >
                  Manager Portal (/manager)
                </a>
              </div>
            </div>
          </footer>
        )}

      </div>

      {/* 8. Dialog Modal Form for Adding/Editing */}
      <DishFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleFormSubmit}
        editingItem={editingItem}
      />

      {/* 9. Order Details Selector Modal */}
      <OrderDetailsModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        onConfirm={handleConfirmOrder}
        totalAmount={total}
        defaultCustomerName={customerProfile?.name || ""}
        defaultContactNumber={customerProfile?.phone || ""}
        activeExistingBill={activeExistingBill}
        isSubmitting={isPlacingOrder}
        isPrepaidOnly={isPrepaidOnly}
      />

      {/* 10. Customer Authentication & Account Modal */}
      <CustomerLoginModal
        isOpen={isCustomerLoginOpen}
        onClose={() => setIsCustomerLoginOpen(false)}
        onLoginSuccess={(profile) => {
          setCustomerProfile(profile);
          showToast(`Welcome, ${profile.name}! Customer account signed in.`, "success");
        }}
        onOpenFullAuthPage={(mode) => {
          setAuthPageMode(mode);
          setIsAuthPageActive(true);
        }}
      />

      {/* 11. Book Table for Later Modal */}
      <BookTableModal
        isOpen={isBookTableOpen}
        onClose={() => setIsBookTableOpen(false)}
        onBookingConfirmed={(booking) => {
          setTableBookings((prev) => [booking, ...prev]);
          showToast(`🎉 Table reserved for ${booking.guests} guests on ${booking.date} at ${booking.timeSlot}!`, "success");
        }}
        defaultCustomerName={customerProfile?.name || ""}
        defaultContactNumber={customerProfile?.phone || ""}
      />

      {/* 11.5 Edit Order & Status Modal */}
      <EditOrderModal
        isOpen={isEditOrderOpen}
        onClose={() => setIsEditOrderOpen(false)}
        order={editingOrder}
        onSaveOrder={handleSaveEditedOrder}
        onGenerateBill={(ord) => {
          setActiveBillOrder(ord);
          setIsBillReceiptOpen(true);
        }}
        isKitchenView={isKitchen}
      />

      {/* 12. Bill & Tax Invoice Generator Modal */}
      <BillReceiptModal
        isOpen={isBillReceiptOpen}
        onClose={() => setIsBillReceiptOpen(false)}
        order={activeBillOrder}
        isSettled={
          activeBillOrder
            ? Boolean(
                settlements[activeBillOrder.id] ||
                (activeBillOrder.orderNo && settlements[activeBillOrder.orderNo]) ||
                (activeBillOrder as any).settled === true ||
                (activeBillOrder as any).payment_status === "PAID" ||
                (activeBillOrder as any).paymentMethod === "UPI" ||
                (activeBillOrder as any).paymentMethod === "scanner" ||
                (activeBillOrder as any).details?.paymentMethod === "scanner" ||
                ((activeBillOrder as any).specialNotes && (activeBillOrder as any).specialNotes.includes("UPI Paid"))
              )
            : false
        }
        isCashier={isCashierPath || isCashierPosOpen}
        onUpdateBillStatus={handleUpdateBillStatus}
      />

      {/* 12.5 Cashier & POS Billing Terminal Modal */}
      <CashierPosModal
        isOpen={isCashierPosOpen}
        onClose={() => setIsCashierPosOpen(false)}
        orders={placedOrders}
        menuItems={items}
        tables={tables}
        settlements={settlements}
        cashierProfile={cashierProfile}
        onCreateManualOrder={handleCreateManualOrder}
        onSettleOrder={handleSettleOrder}
        onGenerateBill={(ord) => {
          setActiveBillOrder(ord);
          setIsBillReceiptOpen(true);
        }}
        onUpdateTable={(updatedTable) => {
          setTables(prev => prev.map(t => t.id === updatedTable.id ? updatedTable : t));
          saveTableToFirestore(updatedTable).catch(e => console.warn("Firestore table update:", e));
          fetch(`/api/tables/${updatedTable.id}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: updatedTable.status })
          }).catch(e => console.warn("Backend table status update:", e));
        }}
      />

      {/* 13. Customer Active Order History & Booked Tables Modal */}
      <AnimatePresence>
        {showOrderHistory && (
          <div className="fixed inset-0 z-50 overflow-y-auto" id="order-history-modal">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowOrderHistory(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            <div className="flex min-h-full items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative bg-white rounded-2xl border border-slate-200 p-6 max-w-lg w-full shadow-xl"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-5 w-5 text-amber-600" />
                    <h3 className="font-bold text-slate-900 text-base">My Orders & Booked Tables</h3>
                  </div>
                  <button
                    onClick={() => setShowOrderHistory(false)}
                    className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
                    id="close-order-history-btn"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                  {/* Reserved Table Bookings section */}
                  {tableBookings.length > 0 && (
                    <div className="space-y-2 mb-4">
                      <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                        <UtensilsCrossed className="h-3.5 w-3.5" />
                        Upcoming Table Reservations ({tableBookings.length})
                      </h4>
                      {tableBookings.map((bk) => (
                        <div key={bk.id} className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1 text-xs">
                          <div className="flex justify-between font-bold text-amber-950">
                            <span>{bk.id} • {bk.guests} Guests</span>
                            <span className="text-amber-800 font-mono">{bk.date} @ {bk.timeSlot}</span>
                          </div>
                          <div className="text-slate-600 text-[11px]">
                            Area: <span className="font-semibold text-slate-800">{bk.seatingArea}</span> | Name: <span className="font-semibold text-slate-800">{bk.customerName}</span> ({bk.contactNumber})
                          </div>
                          <div className="inline-block mt-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">
                            Status: {bk.status}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Orders section */}
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <ShoppingBag className="h-3.5 w-3.5" />
                    My Food Orders ({myOrdersForCustomer.length})
                  </h4>

                  {myOrdersForCustomer.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-4">No recent orders found for your account in this session.</p>
                  ) : (
                    myOrdersForCustomer.map((ord) => (
                      <div key={ord.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-emerald-700">{ord.id}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 border ${
                              ord.status === "Being Prepared" ? "bg-amber-100 text-amber-800 border-amber-300" :
                              ord.status === "Prepared" ? "bg-blue-100 text-blue-800 border-blue-300" :
                              ord.status === "Order Ready" ? "bg-purple-100 text-purple-800 border-purple-300" :
                              "bg-emerald-100 text-emerald-800 border-emerald-300"
                            }`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" />
                              Kitchen: {ord.status || "Being Prepared"}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                              settlements[ord.id]
                                ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                                : "bg-amber-100 text-amber-900 border-amber-300"
                            }`}>
                              {settlements[ord.id] ? "Bill: Paid & Settled" : "Bill: Pending Settlement"}
                            </span>
                          </div>
                          <span className="text-slate-400 font-normal">{ord.timestamp}</span>
                        </div>

                        <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {ord.serviceType === "dine-in" ? (
                              <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                                Dine-In (Table #{ord.details.tableNumber || "1"})
                              </span>
                            ) : (
                              <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md font-semibold text-[10px]">
                                Takeaway ({ord.details.pickupTime})
                              </span>
                            )}

                            <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              ord.paymentMethod === "scanner" || ord.serviceType === "take-away"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-slate-200 text-slate-800"
                            }`}>
                              {ord.paymentMethod === "scanner" || ord.serviceType === "take-away"
                                ? "UPI Scanner"
                                : "Pay at Counter"}
                            </span>
                          </div>

                          <span className="text-[11px] text-slate-500 font-medium">
                            Name: {ord.details.customerName || customerProfile?.name || "Guest"}
                          </span>
                        </div>

                        <div className="border-t border-slate-200/50 pt-2 space-y-1">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between text-[11px] text-slate-600">
                              <span>{it.qty}x {it.name}</span>
                              <span className="font-mono font-medium">₹{(it.price * it.qty).toFixed(2)}</span>
                            </div>
                          ))}
                          {ord.specialNotes && (
                            <div className="text-[10px] text-amber-800 italic bg-amber-50 p-1.5 rounded-md border border-amber-200">
                              Note: {ord.specialNotes}
                            </div>
                          )}
                        </div>

                        <div className="border-t border-slate-200/60 pt-2 flex flex-wrap gap-2 justify-between items-center text-xs">
                          <div>
                            <span className="font-bold text-slate-800">Total: </span>
                            <span className="text-emerald-700 font-extrabold font-mono text-sm">₹{ord.total.toFixed(2)}</span>
                          </div>
                          
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                setIsCashierPosOpen(true);
                              }}
                              className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer border border-emerald-300"
                              id={`pos-settle-btn-${ord.id}`}
                            >
                              <Calculator className="h-3 w-3 text-emerald-700" />
                              Settle POS
                            </button>
                            <button
                              onClick={() => {
                                setEditingOrder(ord);
                                setIsEditOrderOpen(true);
                              }}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer border border-slate-300"
                              id={`edit-order-btn-${ord.id}`}
                            >
                              <Edit3 className="h-3 w-3 text-slate-600" />
                              Edit Order
                            </button>
                            <button
                              onClick={() => {
                                setActiveBillOrder(ord);
                                setIsBillReceiptOpen(true);
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                              id={`generate-bill-btn-${ord.id}`}
                            >
                              <Printer className="h-3 w-3 text-emerald-400" />
                              Generate Bill
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Customer Full Order History & Tax Invoice Modal */}
      <CustomerOrderHistoryModal
        isOpen={isCustomerHistoryOpen}
        onClose={() => setIsCustomerHistoryOpen(false)}
        orders={myOrdersForCustomer}
        settlements={settlements}
        customerName={customerProfile?.name}
        customerPhone={customerProfile?.phone || customerProfile?.contactNumber}
        customerProfile={customerProfile}
        myOrderIds={myCustomerOrderIds}
        tableBookings={tableBookings}
        onViewReceipt={(ord) => {
          setActiveBillOrder(ord);
          setIsBillReceiptOpen(true);
        }}
        onReorder={(ord) => {
          // Re-populate tray with items from this order
          const newTray: Record<string, number> = {};
          ord.items.forEach(it => {
            const matched = items.find(d => d.name.toLowerCase() === it.name.toLowerCase() || (it.id && d.id === it.id));
            if (matched) {
              newTray[matched.id] = (newTray[matched.id] || 0) + (it.qty || 1);
            }
          });
          setTray(newTray);
          showToast("Items added to your tray for reorder!", "success");
        }}
        onOrderMore={() => {
          setIsCustomerHistoryOpen(false);
          const el = document.getElementById("dishes-grid");
          if (el) el.scrollIntoView({ behavior: "smooth" });
        }}
        onOpenBookTable={() => {
          setIsCustomerHistoryOpen(false);
          setIsBookTableOpen(true);
        }}
        onUpdateProfile={(updated) => {
          const newProf = {
            id: customerProfile?.id || `cust-${Date.now()}`,
            name: updated.name,
            phone: updated.phone,
            email: updated.email,
            isLoggedIn: true
          };
          setCustomerProfile(newProf);
          localStorage.setItem("customer_profile", JSON.stringify(newProf));
          showToast("Customer profile updated!", "success");
        }}
        onLogout={() => {
          localStorage.removeItem("customer_profile");
          setCustomerProfile(null);
          showToast("Logged out of customer account.");
        }}
      />

      {/* Kitchen KOT History & Performance Log Modal */}
      <KitchenHistoryModal
        isOpen={isKitchenHistoryOpen}
        onClose={() => setIsKitchenHistoryOpen(false)}
        orders={placedOrders}
        onUpdateStatus={handleQuickStatusChange}
      />

      {/* Manager Authentication Gate Modal */}
      <ManagerAuthModal
        isOpen={isManagerLoginModalOpen}
        onClose={() => setIsManagerLoginModalOpen(false)}
        onSuccess={() => {
          setIsManagerAuthenticated(true);
          setIsManager(true);
          setIsKitchen(false);
          setIsManagerLoginModalOpen(false);
          setIsManagerAnalyticsOpen(true);
          showToast("Executive Authorization Granted! Welcome, General Manager.", "success");
        }}
      />

      {/* Manager Cash Flow & Analytics Module Modal (Gated to Authenticated Manager) */}
      <ManagerAnalyticsModal
        isOpen={isManagerAnalyticsOpen}
        onClose={() => setIsManagerAnalyticsOpen(false)}
        orders={placedOrders}
        settlements={settlements}
        menuItems={items}
        shiftDrawers={shiftDrawers}
        onSaveShiftDrawer={handleSaveShiftDrawer}
        onUpdateMenuItemStock={handleUpdateMenuItemStock}
        isPrepaidOnly={isPrepaidOnly}
        onTogglePrepaidMode={handleTogglePrepaidMode}
        onClearAllOrders={handleClearAllOrders}
      />
    </div>
  );
}
