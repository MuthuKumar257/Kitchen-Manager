import { useState, useEffect, useCallback, FormEvent } from "react";
import { MenuItem, ApiLog } from "./types";
import StatsDashboard from "./components/StatsDashboard";
import DishCard from "./components/DishCard";
import DishFormModal from "./components/DishFormModal";
import OrderDetailsModal, { OrderDetails } from "./components/OrderDetailsModal";
import CustomerLoginModal, { CustomerProfile } from "./components/CustomerLoginModal";
import BookTableModal, { TableBooking } from "./components/BookTableModal";
import BillReceiptModal, { BillOrder } from "./components/BillReceiptModal";
import EditOrderModal, { PlacedOrder, OrderStatus } from "./components/EditOrderModal";
import { 
  Plus, 
  Search, 
  RotateCw, 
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
  Sparkles
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const CATEGORIES = ["All", "Mains", "Sides", "Desserts", "Drinks"];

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
  const [isBookTableOpen, setIsBookTableOpen] = useState(false);
  const [tableBookings, setTableBookings] = useState<TableBooking[]>([]);
  const [activeBillOrder, setActiveBillOrder] = useState<BillOrder | null>(null);
  const [isBillReceiptOpen, setIsBillReceiptOpen] = useState(false);

  const [placedOrders, setPlacedOrders] = useState<PlacedOrder[]>([]);
  const [showOrderHistory, setShowOrderHistory] = useState(false);
  const [editingOrder, setEditingOrder] = useState<PlacedOrder | null>(null);
  const [isEditOrderOpen, setIsEditOrderOpen] = useState(false);

  // URL / Path Kitchen Guard states
  const [isKitchenPath, setIsKitchenPath] = useState(false);
  const [isKitchenAuthenticated, setIsKitchenAuthenticated] = useState(() => {
    return sessionStorage.getItem("kitchen_authenticated") === "true" ||
           sessionStorage.getItem("admin_authenticated") === "true";
  });
  const [loginId, setLoginId] = useState("");
  const [loginPass, setLoginPass] = useState("");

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

  // Listen to URL changes for `/kitchen` or `/admin`
  useEffect(() => {
    const checkPath = () => {
      const pathValue = window.location.pathname;
      const hashValue = window.location.hash;
      const searchValue = window.location.search;
      
      const hasKitchen = pathValue.includes("/kitchen") || 
                         hashValue.includes("kitchen") || 
                         searchValue.includes("kitchen") ||
                         pathValue.includes("/admin") || 
                         hashValue.includes("admin") || 
                         searchValue.includes("admin");
                        
      setIsKitchenPath(hasKitchen);
      
      const auth = sessionStorage.getItem("kitchen_authenticated") === "true" ||
                   sessionStorage.getItem("admin_authenticated") === "true";
      if (hasKitchen && auth) {
        setIsKitchen(true);
      } else {
        setIsKitchen(false);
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

  const handleKitchenLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const id = loginId.trim().toLowerCase();
    const pass = loginPass.trim();
    if ((id === "kitchen" || id === "admin" || id === "1234") && (pass === "kitchen123" || pass === "admin123" || pass === "1234")) {
      sessionStorage.setItem("kitchen_authenticated", "true");
      setIsKitchenAuthenticated(true);
      setIsKitchen(true);
      showToast("Authorized successfully! Welcome, Kitchen Portal.", "success");
    } else {
      showToast("Invalid Kitchen ID or Passcode (Passcode: 1234 or kitchen123).", "error");
    }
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

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // READ: Fetch dishes from Express API
  const fetchDishes = useCallback(async (category: string = "All") => {
    setLoading(true);
    const start = performance.now();
    const isFiltered = category !== "All";
    const url = isFiltered ? `/api/menu?category=${category}` : "/api/menu";

    try {
      const res = await fetch(url);
      const data = await res.json();
      const end = performance.now();

      logApiActivity("GET", url, null, res.status, data, end - start);

      if (res.ok) {
        setItems(data);
      } else {
        showToast(data.error || "Failed to load dishes.", "error");
      }
    } catch (err) {
      const end = performance.now();
      logApiActivity("GET", url, null, 500, { error: "Network/Server offline" }, end - start);
      showToast("Could not communicate with the backend server.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch initial list on mount
  useEffect(() => {
    fetchDishes();
  }, [fetchDishes]);

  // Category switch trigger (fetches via category parameter as explained by the user)
  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    fetchDishes(category);
  };

  // CREATE / UPDATE Submission Handler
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
        showToast(data.message || (isEditing ? "Dish updated!" : "Dish added!"));
        setIsModalOpen(false);
        setEditingItem(null);
        // Refresh the list based on current active category filter
        fetchDishes(selectedCategory);
      } else {
        showToast(data.error || "Operation failed.", "error");
      }
    } catch (err) {
      const end = performance.now();
      logApiActivity(method, url, formData, 500, { error: "Network fault" }, end - start);
      showToast("Failed to sync change with backend.", "error");
    }
  };

  // UPDATE: Quick toggle availability (PUT /api/menu/:id)
  const handleToggleAvailability = async (item: MenuItem) => {
    const url = `/api/menu/${item.id}`;
    const payload = { isAvailable: !item.isAvailable };
    const start = performance.now();

    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      const end = performance.now();

      logApiActivity("PUT", url, payload, res.status, data, end - start);

      if (res.ok) {
        showToast(
          `"${item.name}" is now marked as ${!item.isAvailable ? "Available" : "Sold Out"}.`
        );
        // Update local state item instantly for snappy feel
        setItems(prev => 
          prev.map(d => d.id === item.id ? { ...d, isAvailable: !item.isAvailable } : d)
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

  // DELETE: Remove item (DELETE /api/menu/:id)
  const handleDeleteItem = async (id: string) => {
    const itemToDelete = items.find(i => i.id === id);
    if (!itemToDelete) return;

    if (!window.confirm(`Are you sure you want to permanently remove "${itemToDelete.name}"?`)) {
      return;
    }

    const url = `/api/menu/${id}`;
    const start = performance.now();

    try {
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json();
      const end = performance.now();

      logApiActivity("DELETE", url, null, res.status, data, end - start);

      if (res.ok) {
        showToast(data.message || "Dish deleted successfully.");
        // Instantly trigger fade-out animation locally
        setItems(prev => prev.filter(item => item.id !== id));
      } else {
        showToast(data.error || "Failed to delete dish.", "error");
      }
    } catch (err) {
      const end = performance.now();
      logApiActivity("DELETE", url, null, 500, { error: "Network error" }, end - start);
      showToast("Backend communication issue.", "error");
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

  const handleConfirmOrder = async (details: OrderDetails) => {
    setIsOrderModalOpen(false);
    const trayItems = Object.entries(tray);
    if (trayItems.length === 0) return;

    showToast("Processing kitchen order...", "success");
    let hasError = false;

    for (const [id, qty] of trayItems) {
      const originalItem = items.find(i => i.id === id);
      if (!originalItem) continue;

      const newStock = Math.max(0, originalItem.stockQuantity - Number(qty));
      const url = `/api/menu/${id}`;
      const payload = { stockQuantity: newStock };
      const start = performance.now();

      try {
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        const end = performance.now();

        logApiActivity("PUT", url, payload, res.status, data, end - start);

        if (!res.ok) {
          hasError = true;
          showToast(`Stock sync issue for "${originalItem.name}": ${data.error}`, "error");
        }
      } catch (err) {
        hasError = true;
      }
    }

    if (!hasError) {
      const newOrder: PlacedOrder = {
        id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        items: trayItemsDetails.map(t => ({ name: t.item.name, qty: t.qty, price: t.item.price })),
        total: total,
        serviceType: details.serviceType,
        paymentMethod: details.paymentMethod,
        status: "Being Prepared",
        details: details
      };
      setPlacedOrders(prev => [newOrder, ...prev]);

      const successMsg = details.serviceType === "dine-in"
        ? `🎉 Order placed! Preparing dishes for Table ${details.tableNumber}.`
        : `🎉 Order placed! Takeaway ready in ${details.pickupTime} for ${details.customerName || "Customer"}.`;

      showToast(successMsg, "success");
      setTray({});
      fetchDishes(selectedCategory);
    } else {
      showToast("Order complete with minor sync warning. Reloading menu.", "error");
      fetchDishes(selectedCategory);
    }
  };

  const handleSaveEditedOrder = (updatedOrder: PlacedOrder) => {
    setPlacedOrders(prev => prev.map(ord => ord.id === updatedOrder.id ? updatedOrder : ord));
    showToast(`Order #${updatedOrder.id} updated! Status: "${updatedOrder.status}"`);
  };

  const handleQuickStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setPlacedOrders(prev => prev.map(ord => ord.id === orderId ? { ...ord, status: newStatus } : ord));
    showToast(`Order #${orderId} status set to "${newStatus}"`);
  };

  // Client-side filtering (Search only) & sorting
  const filteredAndSortedItems = items
    .filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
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

  if (isKitchenPath && !isKitchenAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex flex-col justify-center items-center p-4 sm:p-6" id="app-root-view">
        {/* Global Alert Toast */}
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

        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-md p-6 sm:p-8"
        >
          <div className="flex flex-col items-center text-center mb-6">
            <div className="h-12 w-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-xs mb-3">
              <ChefHat className="h-6 w-6 text-emerald-400" />
            </div>
            <h2 className="text-lg font-bold text-slate-950 font-sans tracking-tight">Kitchen Portal</h2>
            <p className="text-xs text-slate-500 mt-1.5 max-w-xs leading-relaxed">
              Enter your kitchen credentials to unlock menu dishes, stock levels, and category setups.
            </p>
          </div>

          <form onSubmit={handleKitchenLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Kitchen ID
              </label>
              <input
                type="text"
                required
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="e.g. kitchen"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-slate-400 bg-slate-50/50 text-slate-900 placeholder-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Passcode
              </label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-slate-400 bg-slate-50/50 text-slate-900 placeholder-slate-400 font-medium"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-slate-950 hover:bg-slate-850 active:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer text-center block mt-3"
            >
              Sign In & Authorize
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col gap-4">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Demo Credentials
              </p>
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-600">
                <span>ID: <strong className="text-slate-800 font-bold">kitchen</strong></span>
                <span>Passcode: <strong className="text-slate-800 font-bold">kitchen123</strong></span>
              </div>
            </div>

            <button
              onClick={handleExitKitchenMode}
              className="text-center text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              ← Back to Customer Menu
            </button>
          </div>
        </motion.div>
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
            <div className="h-11 w-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
              <Coffee className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-950">
                {isKitchen ? "Kitchen Manager (Kitchen Portal)" : "Kitchen Manager"}
              </h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                  Server Connected
                  <Server className="h-3 w-3 text-slate-400" />
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Customer Account, Table Booking & Order History (Customer Mode) */}
            {!isKitchen && (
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

                {placedOrders.length > 0 && (
                  <button
                    onClick={() => setShowOrderHistory(!showOrderHistory)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/60 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                    id="toggle-order-history-btn"
                  >
                    <Receipt className="h-3.5 w-3.5 text-amber-600" />
                    <span>My Orders ({placedOrders.length})</span>
                  </button>
                )}

                {customerProfile ? (
                  <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-lg">
                    <User className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="text-xs font-bold text-emerald-900">{customerProfile.name}</span>
                    <button
                      onClick={() => {
                        localStorage.removeItem("customer_profile");
                        setCustomerProfile(null);
                        showToast("Logged out of customer account.");
                      }}
                      className="p-1 hover:bg-emerald-100 rounded text-emerald-700 transition-colors cursor-pointer"
                      title="Sign Out"
                      id="customer-logout-btn"
                    >
                      <LogOut className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsCustomerLoginOpen(true)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                    id="customer-login-modal-trigger"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Customer Sign In
                  </button>
                )}
              </>
            )}

            {/* View Mode Switcher */}
            {isKitchen && (
              <button
                onClick={handleExitKitchenMode}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/50 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                id="exit-kitchen-btn"
              >
                <X className="h-3.5 w-3.5" />
                Logout Kitchen
              </button>
            )}

            <button
              onClick={() => fetchDishes(selectedCategory)}
              className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition-colors shadow-xs hover:border-slate-300 cursor-pointer"
              title="Reload menu from server"
              id="reload-menu-btn"
            >
              <RotateCw className="h-4.5 w-4.5" />
            </button>

            {isKitchen && (
              <button
                onClick={handleAddNewClick}
                className="px-4 py-2 bg-slate-950 hover:bg-slate-850 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                id="add-new-dish-btn"
              >
                <Plus className="h-4 w-4" />
                Add Menu Dish
              </button>
            )}
          </div>
        </header>

        {/* 3. Stat Dashboard - Shown only in Kitchen View */}
        {isKitchen && <StatsDashboard items={items} />}

        {/* Live Kitchen Orders & Status Management Panel */}
        {isKitchen && (
          <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 mb-6 shadow-xl space-y-4" id="kitchen-orders-manager-panel">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                  <ChefHat className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base flex items-center gap-2 text-white">
                    Live Kitchen Orders & Status Manager
                    <span className="text-xs bg-emerald-500 text-slate-950 font-extrabold px-2.5 py-0.5 rounded-full">
                      {placedOrders.length} Active
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Real-time status updates: Being Prepared ➔ Prepared ➔ Order Ready ➔ Delivered
                  </p>
                </div>
              </div>
            </div>

            {placedOrders.length === 0 ? (
              <div className="text-center py-6 bg-slate-800/40 rounded-xl border border-slate-800 text-slate-400 text-xs">
                <Clock className="h-7 w-7 text-slate-500 mx-auto mb-2" />
                <p className="font-bold text-slate-300">No active kitchen orders</p>
                <p className="text-[11px] text-slate-500 mt-0.5">When customers or waiters place orders, they will appear here live.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto pr-1">
                {placedOrders.map((ord) => {
                  const statusColors = {
                    "Being Prepared": "bg-amber-500/20 text-amber-300 border-amber-500/40",
                    "Prepared": "bg-blue-500/20 text-blue-300 border-blue-500/40",
                    "Order Ready": "bg-purple-500/20 text-purple-300 border-purple-500/40",
                    "Delivered": "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                  }[ord.status || "Being Prepared"];

                  return (
                    <div key={ord.id} className="p-4 bg-slate-800/90 rounded-xl border border-slate-700/80 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-emerald-400 font-extrabold">{ord.id}</span>
                          <span className="text-slate-400 text-[11px]">{ord.timestamp}</span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                          <span className="font-bold text-slate-200">
                            {ord.serviceType === "dine-in" ? `Dine-In (Table #${ord.details.tableNumber || "1"})` : `Takeaway (${ord.details.pickupTime})`}
                          </span>
                          <span className="text-slate-400">{ord.details.customerName || "Guest"}</span>
                        </div>

                        {/* Status Badge */}
                        <div className="pt-0.5">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${statusColors}`}>
                            <span className="w-2 h-2 rounded-full bg-current animate-ping" />
                            Status: {ord.status || "Being Prepared"}
                          </span>
                        </div>

                        {/* Items List */}
                        <div className="bg-slate-900/80 p-2.5 rounded-lg space-y-1 text-xs border border-slate-800">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between text-slate-300">
                              <span><strong className="text-emerald-400">{it.qty}x</strong> {it.name}</span>
                              <span className="font-mono text-slate-400">₹{(it.price * it.qty).toFixed(2)}</span>
                            </div>
                          ))}
                          {ord.specialNotes && (
                            <div className="pt-1.5 border-t border-slate-800 text-[11px] text-amber-300 italic">
                              Note: {ord.specialNotes}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status Update Quick Stepper */}
                      <div className="space-y-2 pt-2 border-t border-slate-700/80">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Update Status</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(["Being Prepared", "Prepared", "Order Ready", "Delivered"] as OrderStatus[]).map((st) => (
                            <button
                              key={st}
                              onClick={() => handleQuickStatusChange(ord.id, st)}
                              className={`py-1 px-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                                ord.status === st
                                  ? "bg-emerald-500 text-slate-950 shadow-xs font-extrabold"
                                  : "bg-slate-700 hover:bg-slate-650 text-slate-300"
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
                            className="flex-1 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                            id={`kitchen-edit-btn-${ord.id}`}
                          >
                            <Edit3 className="h-3 w-3 text-slate-300" />
                            Edit Details
                          </button>
                          <button
                            onClick={() => {
                              setActiveBillOrder(ord);
                              setIsBillReceiptOpen(true);
                            }}
                            className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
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

        {/* 4. Controls: Categories, Search, Sorting */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
          
          {/* Categories Tab Selector */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1.5 lg:pb-0 scrollbar-none">
            {CATEGORIES.map((cat) => (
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
                  !isKitchen && totalTrayCount > 0 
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
                      onEdit={handleEditClick}
                      onDelete={handleDeleteItem}
                      onToggleAvailability={handleToggleAvailability}
                      onAddToTray={handleAddToTray}
                      onRemoveFromTray={handleRemoveFromTray}
                      trayQuantity={tray[item.id] || 0}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </div>

          {/* Customer View Sticky Tray Sidebar */}
          {!isKitchen && totalTrayCount > 0 && (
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
                  <div key={item.id} className="flex items-center justify-between text-xs gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-800 truncate">{item.name}</p>
                      <p className="text-slate-400 font-mono text-[10px]">₹{item.price.toFixed(2)} each</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleRemoveFromTray(item)}
                        className="h-5 w-5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold flex items-center justify-center transition-colors cursor-pointer text-xs"
                      >
                        -
                      </button>
                      <span className="font-bold font-mono text-slate-800 text-[11px] min-w-[12px] text-center">
                        {qty}
                      </span>
                      <button
                        onClick={() => handleAddToTray(item)}
                        className="h-5 w-5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold flex items-center justify-center transition-colors cursor-pointer text-xs"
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
      />

      {/* 10. Customer Authentication & Account Modal */}
      <CustomerLoginModal
        isOpen={isCustomerLoginOpen}
        onClose={() => setIsCustomerLoginOpen(false)}
        onLoginSuccess={(profile) => {
          setCustomerProfile(profile);
          showToast(`Welcome, ${profile.name}! Customer account signed in.`, "success");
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
                    Recent Food Orders ({placedOrders.length})
                  </h4>

                  {placedOrders.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-4">No recent orders placed in this session.</p>
                  ) : (
                    placedOrders.map((ord) => (
                      <div key={ord.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-emerald-700">{ord.id}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 border ${
                              ord.status === "Being Prepared" ? "bg-amber-100 text-amber-800 border-amber-300" :
                              ord.status === "Prepared" ? "bg-blue-100 text-blue-800 border-blue-300" :
                              ord.status === "Order Ready" ? "bg-purple-100 text-purple-800 border-purple-300" :
                              "bg-emerald-100 text-emerald-800 border-emerald-300"
                            }`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" />
                              {ord.status || "Being Prepared"}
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
                                setEditingOrder(ord);
                                setIsEditOrderOpen(true);
                              }}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer border border-slate-300"
                              id={`edit-order-btn-${ord.id}`}
                            >
                              <Edit3 className="h-3 w-3 text-slate-600" />
                              Edit Order & Status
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

      {/* Footer */}
      <footer className="bg-slate-100 border-t border-slate-200 py-4 px-6 text-center text-[11px] text-slate-500 font-medium">
        <span>Kitchen Management & Food Ordering System — Dr. N.G.P. Institute of Technology (Nedumaran, 710724104110)</span>
      </footer>
    </div>
  );
}
