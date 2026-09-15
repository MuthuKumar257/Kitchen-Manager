import React, { useState, useMemo } from "react";
import { 
  Utensils, 
  LayoutDashboard, 
  Users, 
  ReceiptText, 
  Calculator, 
  Soup, 
  Grid3X3, 
  BookOpen, 
  Boxes, 
  BarChart3, 
  BadgeCheck, 
  Settings as SettingsIcon, 
  LogOut, 
  Search, 
  Bell, 
  TrendingUp, 
  DollarSign, 
  CreditCard, 
  Smartphone, 
  Coins, 
  Package, 
  AlertTriangle, 
  CheckCircle, 
  Download, 
  Plus, 
  Printer, 
  RotateCw, 
  Edit3, 
  Trash2, 
  ShieldCheck, 
  ArrowUpRight, 
  Clock, 
  Database, 
  Sliders, 
  Eye, 
  EyeOff,
  Store,
  ChevronRight,
  Filter,
  Check,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { MenuItem, PlacedOrder, SettlementRecord, ShiftCashDrawer, RestaurantTable, TableBooking, CashierProfile } from "../types";
import TableManagementView from "./TableManagementView";
import SupabaseConfigModal from "./SupabaseConfigModal";

interface ManagerDashboardViewProps {
  orders: PlacedOrder[];
  settlements: Record<string, SettlementRecord>;
  menuItems: MenuItem[];
  shiftDrawers: ShiftCashDrawer[];
  tables?: RestaurantTable[];
  tableBookings?: TableBooking[];
  cashierProfile?: CashierProfile;
  onUpdateCashierProfile?: (profile: CashierProfile) => void;
  onExitManagerMode: () => void;
  onOpenCashierPos: () => void;
  onOpenKitchen: () => void;
  onGenerateBill: (order: PlacedOrder) => void;
  onEditOrder?: (order: PlacedOrder) => void;
  onSaveShiftDrawer: (drawer: ShiftCashDrawer) => Promise<void> | void;
  onUpdateMenuItemStock?: (itemId: string, newStock: number) => Promise<void> | void;
  onToggleMenuItemAvailability?: (itemId: string, isAvailable: boolean) => Promise<void> | void;
  onAddNewDish?: () => void;
  isPrepaidOnly?: boolean;
  onTogglePrepaidMode?: (enabled?: boolean) => Promise<void> | void;
  onClearAllOrders?: () => Promise<void> | void;
  onShowToast: (message: string, type?: "success" | "error") => void;
}

type ManagerNavPath = 
  | "dashboard" 
  | "customer" 
  | "orders" 
  | "cashier" 
  | "kitchen" 
  | "tables" 
  | "menu" 
  | "inventory" 
  | "reports" 
  | "staff" 
  | "settings";

const CHART_COLORS = ["#9d3e1a", "#885200", "#346645", "#bd5630", "#fdae4e", "#4d7f5c"];

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  shift: string;
  station: string;
  phone: string;
  status: "on_duty" | "off_duty";
}

export default function ManagerDashboardView({
  orders,
  settlements,
  menuItems,
  shiftDrawers,
  tables = [],
  tableBookings = [],
  cashierProfile,
  onUpdateCashierProfile,
  onExitManagerMode,
  onOpenCashierPos,
  onOpenKitchen,
  onGenerateBill,
  onEditOrder,
  onSaveShiftDrawer,
  onUpdateMenuItemStock,
  onToggleMenuItemAvailability,
  onAddNewDish,
  isPrepaidOnly = false,
  onTogglePrepaidMode,
  onClearAllOrders,
  onShowToast
}: ManagerDashboardViewProps) {
  const [activeNav, setActiveNav] = useState<ManagerNavPath>("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [storeStatus, setStoreStatus] = useState<"open" | "closing" | "closed">("open");
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [orderFilterStatus, setOrderFilterStatus] = useState<string>("all");
  const [orderFilterType, setOrderFilterType] = useState<string>("all");
  const [editingStockItem, setEditingStockItem] = useState<{ id: string; stock: number } | null>(null);

  // Cashier editing state
  const [isEditCashierModalOpen, setIsEditCashierModalOpen] = useState(false);
  const [isAddStaffModalOpen, setIsAddStaffModalOpen] = useState(false);
  const [cashierForm, setCashierForm] = useState<CashierProfile>({
    name: cashierProfile?.name || "Rahul Sharma",
    stationId: cashierProfile?.stationId || "Station 01",
    role: cashierProfile?.role || "Lead Cashier & Billing Officer",
    employeeId: cashierProfile?.employeeId || "EMP-4091",
    shift: cashierProfile?.shift || "Morning / General (10:00 AM - 06:00 PM)",
    phone: cashierProfile?.phone || "+91 98765 43210",
    email: cashierProfile?.email || "cashier@tableos.internal",
    assignedTables: cashierProfile?.assignedTables || "Ground Floor (T01 - T18)"
  });

  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([
    { id: "EMP-1001", name: "Aarav Rastogi", role: "General Manager", shift: "Morning Shift (09:00 - 17:00)", station: "Main Office / Command", phone: "+91 98765 11001", status: "on_duty" },
    { id: cashierProfile?.employeeId || "EMP-4091", name: cashierProfile?.name || "Rahul Sharma", role: cashierProfile?.role || "Lead Cashier & Billing Officer", shift: cashierProfile?.shift || "Morning (10:00 - 18:00)", station: cashierProfile?.stationId || "Station 01", phone: cashierProfile?.phone || "+91 98765 43210", status: "on_duty" },
    { id: "EMP-2042", name: "Chef Vikram", role: "Head Executive Chef", shift: "General Shift (11:00 - 23:00)", station: "Kitchen KOT Main Pass", phone: "+91 98123 45678", status: "on_duty" },
    { id: "EMP-3012", name: "Priya Patel", role: "Floor Operations Supervisor", shift: "Evening Shift (15:00 - 23:00)", station: "Dining Hall", phone: "+91 99887 76655", status: "off_duty" },
    { id: "EMP-3015", name: "Rohan Verma", role: "Senior Table Steward", shift: "Evening Shift (16:00 - 24:00)", station: "Terrace Dining Area", phone: "+91 97766 55443", status: "on_duty" }
  ]);

  const [newStaffForm, setNewStaffForm] = useState<Omit<StaffMember, "id">>({
    name: "",
    role: "Table Steward",
    shift: "Morning Shift (09:00 - 17:00)",
    station: "Ground Floor",
    phone: "",
    status: "on_duty"
  });

  // Keep form in sync when prop changes
  React.useEffect(() => {
    if (cashierProfile) {
      setCashierForm(cashierProfile);
    }
  }, [cashierProfile]);

  // Financial and KPI calculations
  const totalRevenue = useMemo(() => {
    return Object.values(settlements).reduce((sum, s) => sum + (s.netPayable ?? s.subtotal ?? 0), 0);
  }, [settlements]);

  const ordersCount = orders.length;
  const averageOrderValue = ordersCount > 0 ? totalRevenue / ordersCount : 0;

  const pendingOrders = useMemo(() => {
    return orders.filter(o => !settlements[o.id] && o.status !== "Delivered");
  }, [orders, settlements]);

  const freeTablesCount = useMemo(() => {
    if (tables.length > 0) {
      const occupiedTableNumbers = new Set(
        orders
          .filter(o => o.serviceType === "dine-in" && !settlements[o.id])
          .map(o => o.details.tableNumber)
      );
      return tables.filter(t => !occupiedTableNumbers.has(t.table_number)).length;
    }
    return 6;
  }, [tables, orders, settlements]);

  const lowStockItems = useMemo(() => {
    return menuItems.filter(item => {
      const stock = item.stockQuantity ?? 10;
      return stock <= 5;
    });
  }, [menuItems]);

  // Hourly sales chart data
  const hourlySalesData = useMemo(() => {
    const hours: Record<string, { time: string; sales: number; orders: number }> = {
      "11 AM": { time: "11 AM", sales: 0, orders: 0 },
      "1 PM": { time: "1 PM", sales: 0, orders: 0 },
      "3 PM": { time: "3 PM", sales: 0, orders: 0 },
      "5 PM": { time: "5 PM", sales: 0, orders: 0 },
      "7 PM": { time: "7 PM", sales: 0, orders: 0 },
      "9 PM": { time: "9 PM", sales: 0, orders: 0 },
      "10 PM": { time: "10 PM", sales: 0, orders: 0 },
    };

    orders.forEach(o => {
      const settlement = settlements[o.id];
      const amount = settlement ? (settlement.netPayable ?? settlement.subtotal) : o.total;
      const hour = new Date().getHours();
      if (hour < 12) hours["11 AM"].sales += amount;
      else if (hour < 14) hours["1 PM"].sales += amount;
      else if (hour < 16) hours["3 PM"].sales += amount;
      else if (hour < 18) hours["5 PM"].sales += amount;
      else if (hour < 20) hours["7 PM"].sales += amount;
      else if (hour < 22) hours["9 PM"].sales += amount;
      else hours["10 PM"].sales += amount;
    });

    // Provide baseline data if empty for visual clarity
    if (totalRevenue === 0) {
      return [
        { time: "11 AM", sales: 3200, orders: 12 },
        { time: "1 PM", sales: 9400, orders: 28 },
        { time: "3 PM", sales: 4100, orders: 14 },
        { time: "5 PM", sales: 5800, orders: 19 },
        { time: "7 PM", sales: 14200, orders: 42 },
        { time: "9 PM", sales: 8600, orders: 25 },
        { time: "10 PM", sales: 2950, orders: 9 },
      ];
    }

    return Object.values(hours);
  }, [orders, settlements, totalRevenue]);

  // Category sales breakdown
  const categorySalesData = useMemo(() => {
    const map: Record<string, number> = {};
    orders.forEach(o => {
      o.items.forEach(it => {
        const itemObj = menuItems.find(m => m.name.toLowerCase() === it.name.toLowerCase() || m.id === it.id);
        const cat = itemObj?.category || "Special";
        map[cat] = (map[cat] || 0) + (it.price * it.qty);
      });
    });

    const result = Object.entries(map).map(([name, value]) => ({ name, value }));
    if (result.length === 0) {
      return [
        { name: "Main Course", value: 24500 },
        { name: "Starters", value: 12300 },
        { name: "Beverages", value: 6800 },
        { name: "Desserts", value: 4650 },
      ];
    }
    return result;
  }, [orders, menuItems]);

  // Export CSV / Report Handler
  const handleExportCSV = () => {
    try {
      const rows = [
        ["Order ID", "Timestamp", "Service Type", "Customer Name", "Table / Details", "Items", "Subtotal", "GST", "Total", "Payment Method", "Status"],
        ...orders.map(o => {
          const settlement = settlements[o.id];
          const itemsStr = o.items.map(i => `${i.qty}x ${i.name}`).join("; ");
          return [
            o.id,
            o.timestamp,
            o.serviceType,
            o.details.customerName || "Guest",
            o.serviceType === "dine-in" ? `Table ${o.details.tableNumber}` : `Pickup ${o.details.pickupTime}`,
            `"${itemsStr}"`,
            o.subtotal.toFixed(2),
            o.tax.toFixed(2),
            (settlement ? (settlement.netPayable ?? settlement.subtotal) : o.total).toFixed(2),
            settlement ? settlement.paymentMethod : o.paymentMethod,
            settlement ? "Settled" : o.status
          ];
        })
      ];

      const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `TableOs_Audit_Report_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onShowToast("Audit CSV Report successfully downloaded!", "success");
    } catch (e) {
      onShowToast("Failed to export report.", "error");
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchesSearch = !searchQuery.trim() || 
        o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (o.details.customerName && o.details.customerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (o.details.tableNumber && o.details.tableNumber.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesStatus = orderFilterStatus === "all" || 
        (orderFilterStatus === "settled" && settlements[o.id]) ||
        (orderFilterStatus === "pending" && !settlements[o.id]) ||
        (orderFilterStatus === "preparing" && o.status === "Being Prepared") ||
        (orderFilterStatus === "ready" && o.status === "Order Ready");

      const matchesType = orderFilterType === "all" || o.serviceType === orderFilterType;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [orders, settlements, searchQuery, orderFilterStatus, orderFilterType]);

  return (
    <div className="min-h-screen bg-[#fbf9f4] text-[#1b1c19] font-sans antialiased flex">
      {/* 1. Left Sidebar Navigation */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-[#f5f3ee] border-r border-[#e4e2dd] z-50 flex flex-col justify-between pt-6 pb-6 select-none shadow-xs">
        <div>
          {/* Brand Header */}
          <div className="px-6 mb-7 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#9d3e1a] flex items-center justify-center text-white shadow-sm">
              <Utensils className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-[#1b1c19] block">TableOs</span>
              <span className="text-[10px] font-semibold text-[#8a726a] tracking-wider uppercase">Resto Command</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 space-y-1 overflow-y-auto max-h-[calc(100vh-230px)]">
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "customer", label: "Customer CRM", icon: Users },
              { id: "orders", label: "Orders & KOT", icon: ReceiptText, badge: pendingOrders.length > 0 ? pendingOrders.length : undefined },
              { id: "tables", label: "Tables Floor", icon: Grid3X3 },
              { id: "menu", label: "Menu Catalog", icon: BookOpen },
              { id: "inventory", label: "Inventory Stock", icon: Boxes, badge: lowStockItems.length > 0 ? lowStockItems.length : undefined },
              { id: "reports", label: "Reports & GST", icon: BarChart3 },
              { id: "staff", label: "Staff & Shifts", icon: BadgeCheck },
              { id: "settings", label: "Settings", icon: SettingsIcon },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveNav(item.id as ManagerNavPath);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#bd5630] text-white shadow-sm font-bold"
                      : "text-[#56423c] hover:bg-[#eae8e3] hover:text-[#1b1c19]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-[#8a726a]"}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? "bg-white text-[#9d3e1a]" : "bg-[#ba1a1a] text-white"
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Profile & Logout */}
        <div className="px-4 pt-4 border-t border-[#e4e2dd] flex flex-col gap-2.5">
          <div className="flex items-center gap-3 px-3 py-2 bg-[#f0eee9] rounded-xl border border-[#e4e2dd]">
            <div className="w-8 h-8 rounded-full bg-[#9d3e1a] text-white flex items-center justify-center font-bold text-xs">
              AM
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#1b1c19] truncate">Alex Morgan</p>
              <p className="text-[10px] text-[#8a726a] truncate">General Manager</p>
            </div>
          </div>

          <div>
            <button
              onClick={onExitManagerMode}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#ffdad6]/60 hover:bg-[#ffdad6] text-[#ba1a1a] transition-all cursor-pointer border border-[#ba1a1a]/20"
              title="Logout Manager"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout Manager</span>
            </button>
          </div>
        </div>
      </aside>

      {/* 2. Main Work Area */}
      <div className="pl-64 flex-1 flex flex-col min-w-0">
        
        {/* Top Header Bar */}
        <header className="sticky top-0 z-40 h-16 bg-[#fbf9f4]/90 backdrop-blur-md border-b border-[#e4e2dd] flex items-center justify-between px-8">
          {/* Search Field */}
          <div className="flex items-center w-96 bg-[#f0eee9] rounded-full px-4 py-2 border border-[#e4e2dd]/60 focus-within:border-[#9d3e1a] focus-within:bg-white transition-all">
            <Search className="h-4 w-4 text-[#8a726a] mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders, tables, dishes, guests..."
              className="bg-transparent text-xs text-[#1b1c19] placeholder-[#8a726a] outline-none w-full font-medium"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-[#8a726a] hover:text-[#1b1c19]">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-3.5">
            {/* Role indicator */}
            <div className="flex items-center gap-2 bg-[#f5f3ee] px-3 py-1.5 rounded-full border border-[#e4e2dd]">
              <span className="text-[11px] font-semibold text-[#8a726a]">Role:</span>
              <span className="text-xs font-bold text-[#1b1c19]">General Manager</span>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button 
                onClick={() => setActiveNav("orders")}
                className="w-9 h-9 rounded-full bg-[#f5f3ee] hover:bg-[#eae8e3] flex items-center justify-center text-[#56423c] border border-[#e4e2dd] transition-colors cursor-pointer"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {pendingOrders.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#9d3e1a] animate-pulse" />
                )}
              </button>
            </div>

            {/* Cloud DB Setup Icon */}
            <button
              onClick={() => setIsSupabaseModalOpen(true)}
              className="w-9 h-9 rounded-full bg-[#f5f3ee] hover:bg-[#eae8e3] flex items-center justify-center text-[#346645] border border-[#e4e2dd] transition-colors cursor-pointer"
              title="Cloud Database Sync (Supabase)"
            >
              <Database className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Content Body */}
        <main className="p-8 space-y-8 flex-1">
          
          {/* TAB 1: EXECUTIVE COMMAND CENTER DASHBOARD */}
          {activeNav === "dashboard" && (
            <div className="space-y-8">
              
              {/* Top Banner / Greeting & Quick Actions */}
              <div className="bg-[#f5f3ee] p-7 rounded-2xl border border-[#e4e2dd] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 bg-[#9d3e1a] text-white rounded-full text-[10px] uppercase tracking-wider font-bold">
                      Enterprise Operations Center
                    </span>
                    <span className="text-xs text-[#56423c] flex items-center gap-1.5 font-medium">
                      <span className="w-2 h-2 rounded-full bg-[#885200] animate-pulse" />
                      Dinner Rush Active
                    </span>
                    {/* Store Enable / Disable Toggle Switch */}
                    <div className="flex items-center gap-2 bg-[#eae8e3] px-3 py-1 rounded-full border border-[#ddc0b7]/40 text-xs font-bold text-[#1b1c19] ml-1">
                      <span className="text-[11px] text-[#8a726a]">Store Status:</span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus = storeStatus === "open" ? "closed" : "open";
                          setStoreStatus(nextStatus);
                          onShowToast(`Store Online Ordering is now ${nextStatus === "open" ? "ENABLED (Open)" : "DISABLED (Closed)"}`, nextStatus === "open" ? "success" : "error");
                        }}
                        className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                          storeStatus === "open"
                            ? "bg-[#346645] text-white shadow-xs"
                            : storeStatus === "closing"
                            ? "bg-[#885200] text-white"
                            : "bg-[#ba1a1a] text-white shadow-xs"
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${storeStatus === "open" ? "bg-emerald-300 animate-pulse" : "bg-red-200"}`} />
                        <span>{storeStatus === "open" ? "ENABLED (Open)" : storeStatus === "closing" ? "CLOSING SOON" : "DISABLED (Closed)"}</span>
                      </button>
                    </div>

                    {/* Prepaid Only Enable / Disable Switch */}
                    {onTogglePrepaidMode && (
                      <div className="flex items-center gap-2 bg-[#eae8e3] px-3 py-1 rounded-full border border-[#ddc0b7]/40 text-xs font-bold text-[#1b1c19]">
                        <span className="text-[11px] text-[#8a726a]">Prepaid Mode:</span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextVal = !isPrepaidOnly;
                            onTogglePrepaidMode(nextVal);
                            onShowToast(`Prepaid Checkout Mode is now ${nextVal ? "ENABLED" : "DISABLED"}`, nextVal ? "success" : "error");
                          }}
                          className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                            isPrepaidOnly ? "bg-[#9d3e1a] text-white shadow-xs" : "bg-[#8a726a]/20 text-[#56423c]"
                          }`}
                        >
                          <span>{isPrepaidOnly ? "✓ ENABLED" : "✕ DISABLED"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#1b1c19]">
                    Welcome back, Alex. Command Center Pulse.
                  </h1>
                  <p className="text-xs text-[#56423c] max-w-2xl leading-relaxed">
                    Real-time multi-zone telemetry, live inventory tracking, GST revenue audit, and POS throughput across dining floors.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button 
                    onClick={handleExportCSV}
                    className="flex items-center gap-2 px-4 py-2.5 bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer border border-[#e4e2dd]"
                  >
                    <Download className="h-4 w-4 text-[#8a726a]" />
                    <span>Export CSV / Audit</span>
                  </button>
                </div>
              </div>

              {/* KPI Bento Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 1. Revenue Card */}
                <div 
                  onClick={() => setActiveNav("reports")}
                  className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs flex flex-col justify-between hover:translate-y-[-2px] hover:border-[#9d3e1a]/60 hover:shadow-md transition-all cursor-pointer group active:scale-[0.99]"
                  title="Click to view full Revenue & GST Reports"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#8a726a] uppercase tracking-wider group-hover:text-[#9d3e1a]">Today's Revenue</span>
                    <div className="w-10 h-10 rounded-xl bg-[#ffdbcf] flex items-center justify-center text-[#9d3e1a] group-hover:bg-[#9d3e1a] group-hover:text-white transition-colors">
                      <DollarSign className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="my-4">
                    <div className="text-2xl font-black text-[#1b1c19]">
                      ₹{totalRevenue > 0 ? totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "48,250.00"}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[#346645] mt-1 font-semibold">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>+14.2% vs yesterday</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#9d3e1a] pt-1">
                    <span>View Financial Reports</span>
                    <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

                {/* 2. Orders Card */}
                <div 
                  onClick={() => setActiveNav("orders")}
                  className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs flex flex-col justify-between hover:translate-y-[-2px] hover:border-[#885200]/60 hover:shadow-md transition-all cursor-pointer group active:scale-[0.99]"
                  title="Click to view all Live Orders & KOT Tickets"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#8a726a] uppercase tracking-wider group-hover:text-[#885200]">Today's Orders</span>
                    <div className="w-10 h-10 rounded-xl bg-[#ffddbb] flex items-center justify-center text-[#885200] group-hover:bg-[#885200] group-hover:text-white transition-colors">
                      <ReceiptText className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="my-4">
                    <div className="text-2xl font-black text-[#1b1c19]">
                      {ordersCount > 0 ? ordersCount : 142}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[#346645] mt-1 font-semibold">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>+8.5% throughput</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#885200] pt-1">
                    <span>Manage Orders & KOT</span>
                    <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

                {/* 3. Average Order Value */}
                <div 
                  onClick={() => setActiveNav("reports")}
                  className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs flex flex-col justify-between hover:translate-y-[-2px] hover:border-[#346645]/60 hover:shadow-md transition-all cursor-pointer group active:scale-[0.99]"
                  title="Click to view Average Check Analytics"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#8a726a] uppercase tracking-wider group-hover:text-[#346645]">Average Order Value</span>
                    <div className="w-10 h-10 rounded-xl bg-[#b9efc5] flex items-center justify-center text-[#346645] group-hover:bg-[#346645] group-hover:text-white transition-colors">
                      <BarChart3 className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="my-4">
                    <div className="text-2xl font-black text-[#1b1c19]">
                      ₹{averageOrderValue > 0 ? averageOrderValue.toFixed(0) : "339"}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[#56423c] mt-1 font-medium">
                      <span>Steady across dine-in & takeaway</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#346645] pt-1">
                    <span>Analyze Order Metrics</span>
                    <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

                {/* 4. Live Operations Alert Card */}
                <div 
                  onClick={() => setActiveNav("tables")}
                  className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs flex flex-col justify-between hover:translate-y-[-2px] hover:border-[#ba1a1a]/60 hover:shadow-md transition-all cursor-pointer group active:scale-[0.99]"
                  title="Click to view Table Floor Operations"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#8a726a] uppercase tracking-wider group-hover:text-[#ba1a1a]">Live Status</span>
                    <div className="w-10 h-10 rounded-xl bg-[#ffdad6] flex items-center justify-center text-[#ba1a1a] group-hover:bg-[#ba1a1a] group-hover:text-white transition-colors">
                      <Bell className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="my-3 grid grid-cols-2 gap-2">
                    <div 
                      onClick={(e) => { e.stopPropagation(); setActiveNav("orders"); }}
                      className="bg-[#f0eee9] hover:bg-[#ffdad6]/40 p-2.5 rounded-xl border border-[#e4e2dd] transition-colors cursor-pointer"
                    >
                      <div className="text-lg font-black text-[#ba1a1a]">{pendingOrders.length > 0 ? pendingOrders.length : 8}</div>
                      <div className="text-[10px] text-[#8a726a] font-medium">Pending Orders</div>
                    </div>
                    <div 
                      onClick={(e) => { e.stopPropagation(); setActiveNav("tables"); }}
                      className="bg-[#f0eee9] hover:bg-[#b9efc5]/40 p-2.5 rounded-xl border border-[#e4e2dd] transition-colors cursor-pointer"
                    >
                      <div className="text-lg font-black text-[#346645]">{freeTablesCount}</div>
                      <div className="text-[10px] text-[#8a726a] font-medium">Free Tables</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#56423c] pt-1 font-bold text-[#ba1a1a]">
                    <span>Floor Operations ({lowStockItems.length} Stock Alerts)</span>
                    <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>

              {/* Analytics Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Hourly Sales Area Chart */}
                <div className="lg:col-span-2 bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#e4e2dd]">
                    <div>
                      <h3 className="text-sm font-bold text-[#1b1c19]">Hourly Sales Velocity & Volume</h3>
                      <p className="text-[11px] text-[#8a726a]">Real-time peak analysis throughout shift intervals</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#ffdbcf] text-[#9d3e1a]">
                      Live Sensor Telemetry
                    </span>
                  </div>
                  <div className="h-64 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={hourlySalesData}>
                        <defs>
                          <linearGradient id="managerSalesGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#9d3e1a" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#9d3e1a" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="time" stroke="#8a726a" fontSize={11} />
                        <YAxis stroke="#8a726a" fontSize={11} tickFormatter={(val) => `₹${val}`} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#1b1c19", color: "#ffffff", borderRadius: "12px", border: "none", fontSize: "12px" }}
                          formatter={(value: any) => [`₹${Number(value).toFixed(2)}`, "Sales"]}
                        />
                        <Area type="monotone" dataKey="sales" stroke="#9d3e1a" strokeWidth={3} fillOpacity={1} fill="url(#managerSalesGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Category Breakdown Chart */}
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#e4e2dd]">
                    <div>
                      <h3 className="text-sm font-bold text-[#1b1c19]">Category Distribution</h3>
                      <p className="text-[11px] text-[#8a726a]">Revenue share by culinary section</p>
                    </div>
                  </div>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categorySalesData}
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {categorySalesData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#1b1c19", color: "#ffffff", borderRadius: "12px", border: "none", fontSize: "12px" }}
                          formatter={(val: any) => [`₹${Number(val).toFixed(2)}`, "Revenue"]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#e4e2dd]">
                    {categorySalesData.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-[11px]">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                        <span className="truncate text-[#56423c] font-medium">{item.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Section: Recent Orders & Low Stock Alerts */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Recent Orders Live Table (2 cols) */}
                <div className="lg:col-span-2 bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#e4e2dd]">
                    <div>
                      <h3 className="text-sm font-bold text-[#1b1c19]">Live Order Stream</h3>
                      <p className="text-[11px] text-[#8a726a]">Latest dining floor transactions and kitchen tickets</p>
                    </div>
                    <button 
                      onClick={() => setActiveNav("orders")}
                      className="text-xs font-bold text-[#9d3e1a] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>View All ({orders.length})</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#e4e2dd] text-[10px] uppercase font-bold text-[#8a726a]">
                          <th className="pb-2">Order ID</th>
                          <th className="pb-2">Type</th>
                          <th className="pb-2">Customer / Table</th>
                          <th className="pb-2">Items</th>
                          <th className="pb-2">Amount</th>
                          <th className="pb-2">Status</th>
                          <th className="pb-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e4e2dd]">
                        {orders.slice(0, 6).map((ord) => {
                          const isSettled = !!settlements[ord.id];
                          return (
                            <tr key={ord.id} className="hover:bg-[#eae8e3]/50 transition-colors">
                              <td className="py-2.5 font-mono font-bold text-[#9d3e1a]">{ord.id}</td>
                              <td className="py-2.5">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  ord.serviceType === "dine-in" 
                                    ? "bg-[#ffdbcf] text-[#9d3e1a]" 
                                    : "bg-[#ffddbb] text-[#885200]"
                                }`}>
                                  {ord.serviceType === "dine-in" ? "Dine-In" : "Take Away"}
                                </span>
                              </td>
                              <td className="py-2.5 text-[#1b1c19] font-medium">
                                {ord.serviceType === "dine-in" 
                                  ? `Table ${ord.details.tableNumber || "1"}`
                                  : ord.details.customerName || "Guest"}
                              </td>
                              <td className="py-2.5 text-[#56423c] truncate max-w-[140px]">
                                {ord.items.map(i => `${i.qty}x ${i.name}`).join(", ")}
                              </td>
                              <td className="py-2.5 font-bold font-mono text-[#1b1c19]">
                                ₹{ord.total.toFixed(2)}
                              </td>
                              <td className="py-2.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isSettled
                                    ? "bg-[#b9efc5] text-[#346645]"
                                    : ord.status === "Order Ready"
                                    ? "bg-[#b9efc5] text-[#00210e]"
                                    : "bg-[#ffdad6] text-[#ba1a1a]"
                                }`}>
                                  {isSettled ? "Settled" : ord.status || "Pending"}
                                </span>
                              </td>
                              <td className="py-2.5 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => onGenerateBill(ord)}
                                    className="p-1 rounded-lg bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] cursor-pointer"
                                    title="Print Bill"
                                  >
                                    <Printer className="h-3.5 w-3.5" />
                                  </button>
                                  {onEditOrder && (
                                    <button
                                      onClick={() => onEditOrder(ord)}
                                      className="p-1 rounded-lg bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] cursor-pointer"
                                      title="Edit Order"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Low Stock Inventory Alerts (1 col) */}
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#e4e2dd]">
                    <div>
                      <h3 className="text-sm font-bold text-[#1b1c19]">Stock Level Alerts</h3>
                      <p className="text-[11px] text-[#8a726a]">Items requiring immediate restock</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ffdad6] text-[#ba1a1a]">
                      {lowStockItems.length} Low
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {lowStockItems.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#56423c] font-medium">
                        All menu dishes and ingredients are adequately stocked!
                      </div>
                    ) : (
                      lowStockItems.slice(0, 5).map((dish) => (
                        <div key={dish.id} className="p-3 bg-[#f0eee9] rounded-xl border border-[#e4e2dd] flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-[#1b1c19]">{dish.name}</p>
                            <p className="text-[10px] text-[#ba1a1a] font-semibold">
                              Remaining: {dish.stockQuantity ?? 0} portions left
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              if (onUpdateMenuItemStock) {
                                onUpdateMenuItemStock(dish.id, (dish.stockQuantity ?? 0) + 20);
                                onShowToast(`Restocked ${dish.name} (+20 units)`, "success");
                              }
                            }}
                            className="px-2.5 py-1 bg-[#346645] hover:bg-[#4d7f5c] text-white rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                          >
                            + Restock (20)
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <button
                    onClick={() => setActiveNav("inventory")}
                    className="w-full py-2 bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] text-xs font-bold rounded-xl transition-all text-center block cursor-pointer border border-[#e4e2dd]"
                  >
                    Manage Full Inventory Catalog
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: ORDERS STREAM & AUDIT */}
          {activeNav === "orders" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e4e2dd]">
                <div>
                  <h2 className="text-xl font-bold text-[#1b1c19]">Live Orders & Kitchen Stream</h2>
                  <p className="text-xs text-[#56423c]">Search, filter, settle, and reprint invoices</p>
                </div>
                
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Status filter */}
                  <select 
                    value={orderFilterStatus}
                    onChange={(e) => setOrderFilterStatus(e.target.value)}
                    className="px-3 py-1.5 bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl text-xs font-semibold text-[#1b1c19] outline-none cursor-pointer"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending Settlement</option>
                    <option value="settled">Settled & Paid</option>
                    <option value="preparing">Being Prepared</option>
                    <option value="ready">Order Ready</option>
                  </select>

                  {/* Type filter */}
                  <select 
                    value={orderFilterType}
                    onChange={(e) => setOrderFilterType(e.target.value)}
                    className="px-3 py-1.5 bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl text-xs font-semibold text-[#1b1c19] outline-none cursor-pointer"
                  >
                    <option value="all">All Service Types</option>
                    <option value="dine-in">Dine-In Tables</option>
                    <option value="take-away">Take Away Orders</option>
                  </select>

                  <button
                    onClick={handleExportCSV}
                    className="px-3.5 py-1.5 bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-[#e4e2dd]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>CSV Export</span>
                  </button>
                </div>
              </div>

              {/* Full Orders Table */}
              <div className="bg-[#f5f3ee] rounded-2xl border border-[#e4e2dd] overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#eae8e3]/80 border-b border-[#e4e2dd] text-[10px] uppercase font-bold text-[#8a726a]">
                    <tr>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Time</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Customer / Contact</th>
                      <th className="py-3 px-4">Dishes Ordered</th>
                      <th className="py-3 px-4">Total Amount</th>
                      <th className="py-3 px-4">Payment & Settlement</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e4e2dd]">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-[#8a726a]">
                          No orders matching the specified filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => {
                        const isSettled = !!settlements[ord.id];
                        const settlement = settlements[ord.id];
                        return (
                          <tr key={ord.id} className="hover:bg-[#eae8e3]/40 transition-colors">
                            <td className="py-3.5 px-4 font-mono font-bold text-[#9d3e1a]">{ord.id}</td>
                            <td className="py-3.5 px-4 text-[#8a726a]">{ord.timestamp}</td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                ord.serviceType === "dine-in" 
                                  ? "bg-[#ffdbcf] text-[#9d3e1a]" 
                                  : "bg-[#ffddbb] text-[#885200]"
                              }`}>
                                {ord.serviceType === "dine-in" ? `Dine-In (T-${ord.details.tableNumber || "1"})` : "Take Away"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-[#1b1c19]">{ord.details.customerName || "Guest"}</p>
                              <p className="text-[10px] text-[#8a726a]">{ord.details.contactNumber || "No Phone"}</p>
                            </td>
                            <td className="py-3.5 px-4 max-w-xs">
                              <div className="space-y-1">
                                {ord.items.map((it, idx) => (
                                  <div key={idx} className="text-[11px] text-[#56423c] flex items-center gap-1.5">
                                    <span className="px-1.5 py-0.5 rounded bg-[#346645] text-white font-mono font-bold text-[10px] shrink-0">
                                      Qty: {it.qty}
                                    </span>
                                    <span className="font-medium text-[#1b1c19]">{it.name}</span>
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-[#1b1c19]">
                              ₹{(settlement ? (settlement.netPayable ?? settlement.subtotal) : ord.total).toFixed(2)}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex flex-col gap-1">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold w-max ${
                                  isSettled ? "bg-[#b9efc5] text-[#346645]" : "bg-[#ffdad6] text-[#ba1a1a]"
                                }`}>
                                  {isSettled ? "Settled / Paid" : "Unsettled"}
                                </span>
                                {settlement && (
                                  <span className="text-[10px] text-[#8a726a]">
                                    Via {settlement.paymentMethod.toUpperCase()}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => onGenerateBill(ord)}
                                  className="px-2.5 py-1 bg-[#1b1c19] hover:bg-[#30312e] text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Printer className="h-3 w-3 text-[#ffdbcf]" />
                                  <span>Bill</span>
                                </button>
                                {onEditOrder && (
                                  <button
                                    onClick={() => onEditOrder(ord)}
                                    className="px-2.5 py-1 bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border border-[#e4e2dd]"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                    <span>Edit</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: CUSTOMER CRM & TABLE BOOKINGS */}
          {activeNav === "customer" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#e4e2dd]">
                <div>
                  <h2 className="text-xl font-bold text-[#1b1c19]">Customer CRM & Reservations</h2>
                  <p className="text-xs text-[#56423c]">Guest profiles, reservation requests, and lifetime visits</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Advance Reservations Card */}
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs space-y-4">
                  <h3 className="text-sm font-bold text-[#1b1c19] flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#9d3e1a]" />
                    <span>Table Bookings & Reservations ({tableBookings.length})</span>
                  </h3>

                  {tableBookings.length === 0 ? (
                    <p className="text-xs text-[#8a726a] py-6 text-center">No active advance reservations booked.</p>
                  ) : (
                    <div className="space-y-3">
                      {tableBookings.map((b) => (
                        <div key={b.id} className="p-3.5 bg-[#f0eee9] rounded-xl border border-[#e4e2dd] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-[#1b1c19]">{b.customerName}</span>
                            <span className="text-[10px] font-mono font-bold bg-[#ffdbcf] text-[#9d3e1a] px-2 py-0.5 rounded-md">
                              {b.date} @ {b.timeSlot}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#56423c] flex items-center justify-between">
                            <span>Phone: {b.contactNumber}</span>
                            <span>{b.guests} Guests ({b.seatingArea})</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Unique Customer Directory */}
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs space-y-4">
                  <h3 className="text-sm font-bold text-[#1b1c19] flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#885200]" />
                    <span>Active Dining Guests</span>
                  </h3>
                  <div className="space-y-2 max-h-[380px] overflow-y-auto">
                    {Array.from(new Set(orders.map(o => o.details.customerName).filter(Boolean))).map((custName, idx) => {
                      const guestOrders = orders.filter(o => o.details.customerName === custName);
                      const totalSpent = guestOrders.reduce((sum, o) => sum + o.total, 0);
                      return (
                        <div key={idx} className="p-3 bg-[#f0eee9] rounded-xl border border-[#e4e2dd] flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-[#1b1c19]">{custName}</p>
                            <p className="text-[10px] text-[#8a726a]">{guestOrders.length} orders placed</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-mono font-bold text-[#346645]">₹{totalSpent.toFixed(2)}</p>
                            <span className="text-[10px] font-bold text-[#885200]">Loyalty Member</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TABLES FLOOR MAP */}
          {activeNav === "tables" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#e4e2dd]">
                <div>
                  <h2 className="text-xl font-bold text-[#1b1c19]">Live Dining Tables & Floor Map</h2>
                  <p className="text-xs text-[#56423c]">Monitor real-time table turnover, seating areas, and active orders</p>
                </div>
                <button
                  onClick={onOpenCashierPos}
                  className="px-4 py-2 bg-[#9d3e1a] text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs"
                >
                  POS Billing Desk
                </button>
              </div>

              <TableManagementView
                tables={tables}
                orders={orders}
                settlements={settlements}
                onSelectTableForBilling={(tableNum) => {
                  onOpenCashierPos();
                }}
                onViewBillReceipt={(ord) => onGenerateBill(ord)}
              />
            </div>
          )}

          {/* TAB 5: MENU CATALOG & 86 AVAILABILITY */}
          {activeNav === "menu" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e4e2dd]">
                <div>
                  <h2 className="text-xl font-bold text-[#1b1c19]">Menu Items & Culinary Catalog</h2>
                  <p className="text-xs text-[#56423c]">Configure dish prices, stock quantities, and 86/availability toggles</p>
                </div>
                {onAddNewDish && (
                  <button
                    onClick={onAddNewDish}
                    className="px-4 py-2 bg-[#9d3e1a] hover:bg-[#bd5630] text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add New Dish</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {menuItems.map((dish) => {
                  const isAvailable = dish.isAvailable !== false && dish.is_available !== false;
                  return (
                    <div key={dish.id} className="bg-[#f5f3ee] p-5 rounded-2xl border border-[#e4e2dd] shadow-xs flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#eae8e3] text-[#56423c]">
                            {dish.category}
                          </span>
                          <button
                            onClick={() => {
                              if (onToggleMenuItemAvailability) {
                                onToggleMenuItemAvailability(dish.id, !isAvailable);
                                onShowToast(`${dish.name} is now ${!isAvailable ? "Available" : "86'd (Unavailable)"}`, "success");
                              }
                            }}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                              isAvailable ? "bg-[#b9efc5] text-[#346645]" : "bg-[#ffdad6] text-[#ba1a1a]"
                            }`}
                          >
                            {isAvailable ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                            <span>{isAvailable ? "Available" : "86'd"}</span>
                          </button>
                        </div>
                        <h4 className="text-sm font-bold text-[#1b1c19]">{dish.name}</h4>
                        <p className="text-xs text-[#56423c] line-clamp-2">{dish.description}</p>
                      </div>

                      <div className="pt-3 border-t border-[#e4e2dd] flex items-center justify-between">
                        <span className="text-sm font-mono font-black text-[#9d3e1a]">
                          ₹{dish.price.toFixed(2)}
                        </span>
                        <div className="flex items-center gap-1.5 bg-[#eae8e3] p-1 rounded-lg border border-[#e4e2dd]">
                          <span className="text-[10px] text-[#8a726a] font-bold px-1">Stock:</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (onUpdateMenuItemStock) {
                                const current = dish.stockQuantity ?? 10;
                                onUpdateMenuItemStock(dish.id, Math.max(0, current - 1));
                              }
                            }}
                            className="w-5 h-5 rounded bg-white hover:bg-[#f0eee9] text-[#1b1c19] flex items-center justify-center font-bold text-xs transition cursor-pointer shadow-2xs"
                            title="Decrease stock quantity"
                          >
                            -
                          </button>
                          <span className="text-xs font-mono font-bold text-[#1b1c19] px-1 min-w-[20px] text-center">
                            {dish.stockQuantity ?? 10}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (onUpdateMenuItemStock) {
                                const current = dish.stockQuantity ?? 10;
                                onUpdateMenuItemStock(dish.id, current + 1);
                              }
                            }}
                            className="w-5 h-5 rounded bg-[#346645] hover:bg-[#285036] text-white flex items-center justify-center font-bold text-xs transition cursor-pointer shadow-2xs"
                            title="Increase stock quantity"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: INVENTORY & STOCK MANAGEMENT */}
          {activeNav === "inventory" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#e4e2dd]">
                <div>
                  <h2 className="text-xl font-bold text-[#1b1c19]">Inventory Control & Restocking</h2>
                  <p className="text-xs text-[#56423c]">Update stock portions and raw kitchen items in real-time</p>
                </div>
              </div>

              <div className="bg-[#f5f3ee] rounded-2xl border border-[#e4e2dd] overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#eae8e3]/80 border-b border-[#e4e2dd] text-[10px] uppercase font-bold text-[#8a726a]">
                    <tr>
                      <th className="py-3 px-4">Item Name</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Current Stock</th>
                      <th className="py-3 px-4">Threshold Status</th>
                      <th className="py-3 px-4 text-right">Quick Restock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e4e2dd]">
                    {menuItems.map((item) => {
                      const stock = item.stockQuantity ?? 10;
                      const isLow = stock <= 5;
                      return (
                        <tr key={item.id} className="hover:bg-[#eae8e3]/40">
                          <td className="py-3 px-4 font-bold text-[#1b1c19]">{item.name}</td>
                          <td className="py-3 px-4 text-[#56423c]">{item.category}</td>
                          <td className="py-3 px-4 font-mono font-bold text-[#1b1c19]">{stock} units</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isLow ? "bg-[#ffdad6] text-[#ba1a1a]" : "bg-[#b9efc5] text-[#346645]"
                            }`}>
                              {isLow ? "Low Stock Warning" : "Adequate"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  if (onUpdateMenuItemStock) {
                                    onUpdateMenuItemStock(item.id, stock + 10);
                                    onShowToast(`Restocked ${item.name} (+10 units)`, "success");
                                  }
                                }}
                                className="px-2 py-1 bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] rounded-lg text-xs font-bold cursor-pointer"
                              >
                                +10
                              </button>
                              <button
                                onClick={() => {
                                  if (onUpdateMenuItemStock) {
                                    onUpdateMenuItemStock(item.id, stock + 50);
                                    onShowToast(`Restocked ${item.name} (+50 units)`, "success");
                                  }
                                }}
                                className="px-2 py-1 bg-[#346645] hover:bg-[#4d7f5c] text-white rounded-lg text-xs font-bold cursor-pointer"
                              >
                                +50
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: REPORTS & GST FINANCIAL AUDIT */}
          {activeNav === "reports" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#e4e2dd]">
                <div>
                  <h2 className="text-xl font-bold text-[#1b1c19]">GST Financial Audits & Reports</h2>
                  <p className="text-xs text-[#56423c]">Gross revenue, 8% CGST/SGST collected, and payment channel breakdown</p>
                </div>
                <button
                  onClick={handleExportCSV}
                  className="px-4 py-2 bg-[#9d3e1a] hover:bg-[#bd5630] text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Full CSV Audit</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] space-y-2">
                  <span className="text-[11px] font-bold text-[#8a726a] uppercase">Gross Revenue</span>
                  <div className="text-2xl font-black text-[#1b1c19]">₹{totalRevenue.toFixed(2)}</div>
                  <p className="text-[11px] text-[#346645] font-semibold">Total settled transactions</p>
                </div>
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] space-y-2">
                  <span className="text-[11px] font-bold text-[#8a726a] uppercase">GST Tax Collected (8%)</span>
                  <div className="text-2xl font-black text-[#885200]">₹{(totalRevenue * 0.08).toFixed(2)}</div>
                  <p className="text-[11px] text-[#8a726a]">CGST 4% + SGST 4%</p>
                </div>
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] space-y-2">
                  <span className="text-[11px] font-bold text-[#8a726a] uppercase">Net Operating Profit</span>
                  <div className="text-2xl font-black text-[#346645]">₹{(totalRevenue * 0.92).toFixed(2)}</div>
                  <p className="text-[11px] text-[#346645] font-semibold">Net of statutory tax</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: STAFF & SHIFTS */}
          {activeNav === "staff" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e4e2dd]">
                <div>
                  <h2 className="text-xl font-bold text-[#1b1c19]">Staff Roster & Cashier Desk Management</h2>
                  <p className="text-xs text-[#56423c]">Configure cashier profile, station assignments, shift times, and staff access</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddStaffModalOpen(true)}
                    className="px-3.5 py-2 bg-[#346645] hover:bg-[#4d7f5c] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Staff Member</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditCashierModalOpen(true)}
                    className="px-3.5 py-2 bg-[#9d3e1a] hover:bg-[#bd5630] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit Cashier Profile</span>
                  </button>
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#f5f3ee] p-4 rounded-2xl border border-[#e4e2dd] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#346645]/10 text-[#346645] flex items-center justify-center font-bold">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-[#8a726a] uppercase">Active On-Duty Roster</span>
                    <p className="text-lg font-black text-[#1b1c19]">
                      {staffMembers.filter(s => s.status === "on_duty").length} / {staffMembers.length} Staff
                    </p>
                  </div>
                </div>
                <div className="bg-[#f5f3ee] p-4 rounded-2xl border border-[#e4e2dd] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#9d3e1a]/10 text-[#9d3e1a] flex items-center justify-center font-bold">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-[#8a726a] uppercase">Billing Station</span>
                    <p className="text-lg font-black text-[#1b1c19]">
                      {cashierForm.stationId} ({cashierForm.name})
                    </p>
                  </div>
                </div>
                <div className="bg-[#f5f3ee] p-4 rounded-2xl border border-[#e4e2dd] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#8a726a] uppercase">POS Quick Launcher</span>
                    <p className="text-xs font-bold text-[#1b1c19]">Terminal Station Active</p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCashierPos}
                    className="px-3 py-1.5 bg-[#9d3e1a] hover:bg-[#bd5630] text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Launch POS</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Active Cashier Profile Configuration Card */}
              <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e4e2dd]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#9d3e1a] text-white flex items-center justify-center font-bold text-lg shadow-xs">
                      {cashierForm.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-[#1b1c19]">{cashierForm.name}</h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#b9efc5] text-[#346645]">
                          Active On-Duty
                        </span>
                      </div>
                      <p className="text-xs text-[#56423c]">{cashierForm.role} • {cashierForm.employeeId}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditCashierModalOpen(true)}
                    className="px-3.5 py-1.5 bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-center cursor-pointer transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#9d3e1a]" />
                    <span>Modify Profile</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
                  <div className="p-3 bg-[#f0eee9] rounded-xl border border-[#e4e2dd]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a726a]">Assigned Station</span>
                    <p className="text-xs font-bold text-[#1b1c19] mt-0.5">{cashierForm.stationId}</p>
                  </div>
                  <div className="p-3 bg-[#f0eee9] rounded-xl border border-[#e4e2dd]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a726a]">Operating Shift</span>
                    <p className="text-xs font-bold text-[#1b1c19] mt-0.5">{cashierForm.shift}</p>
                  </div>
                  <div className="p-3 bg-[#f0eee9] rounded-xl border border-[#e4e2dd]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a726a]">Contact Phone</span>
                    <p className="text-xs font-bold text-[#1b1c19] mt-0.5 font-mono">{cashierForm.phone}</p>
                  </div>
                  <div className="p-3 bg-[#f0eee9] rounded-xl border border-[#e4e2dd]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a726a]">Assigned Floor Area</span>
                    <p className="text-xs font-bold text-[#1b1c19] mt-0.5">{cashierForm.assignedTables || "All Tables"}</p>
                  </div>
                </div>
              </div>

              {/* Staff Roster Table */}
              <div className="bg-[#f5f3ee] rounded-2xl border border-[#e4e2dd] overflow-hidden shadow-xs space-y-3 p-4">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-sm font-bold text-[#1b1c19]">Restaurant Staff Roster &amp; Active Shifts</h3>
                  <span className="text-xs font-semibold text-[#8a726a]">{staffMembers.length} Members Registered</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#eae8e3]/80 border-b border-[#e4e2dd] text-[10px] uppercase font-bold text-[#8a726a]">
                      <tr>
                        <th className="py-3 px-4">Staff Member</th>
                        <th className="py-3 px-4">Role &amp; Station</th>
                        <th className="py-3 px-4">Shift Timings</th>
                        <th className="py-3 px-4">Contact Phone</th>
                        <th className="py-3 px-4">Duty Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e4e2dd]">
                      {staffMembers.map((member) => {
                        const isOnDuty = member.status === "on_duty";
                        return (
                          <tr key={member.id} className="hover:bg-[#eae8e3]/40 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center ${
                                  isOnDuty ? "bg-[#9d3e1a] text-white" : "bg-[#e4e2dd] text-[#8a726a]"
                                }`}>
                                  {member.name.slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-bold text-[#1b1c19]">{member.name}</p>
                                  <p className="text-[10px] font-mono text-[#8a726a]">{member.id}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-[#1b1c19]">{member.role}</p>
                              <p className="text-[10px] text-[#56423c]">{member.station}</p>
                            </td>
                            <td className="py-3.5 px-4 text-[#56423c] font-medium">{member.shift}</td>
                            <td className="py-3.5 px-4 font-mono text-[#1b1c19]">{member.phone}</td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                isOnDuty ? "bg-[#b9efc5] text-[#346645]" : "bg-[#f0eee9] text-[#8a726a] border border-[#e4e2dd]"
                              }`}>
                                {isOnDuty ? "✓ On Duty" : "○ Off Duty"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStaffMembers(prev => prev.map(s => s.id === member.id ? { ...s, status: s.status === "on_duty" ? "off_duty" : "on_duty" } : s));
                                    onShowToast(
                                      `${member.name} is now ${member.status === "on_duty" ? "Off Duty" : "On Duty"}`,
                                      "success"
                                    );
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                                    isOnDuty ? "bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19]" : "bg-[#346645] hover:bg-[#4d7f5c] text-white"
                                  }`}
                                >
                                  {isOnDuty ? "Set Off-Duty" : "Set On-Duty"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStaffMembers(prev => prev.filter(s => s.id !== member.id));
                                    onShowToast(`Removed ${member.name} from staff roster`, "success");
                                  }}
                                  className="p-1.5 text-[#ba1a1a] hover:bg-[#ffdad6] rounded-lg transition-colors cursor-pointer"
                                  title="Remove Staff"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] space-y-4">
                <h3 className="text-sm font-bold text-[#1b1c19]">Staff Role Credentials &amp; Default Logins</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-[#f0eee9] rounded-xl border border-[#e4e2dd] space-y-1">
                    <p className="text-xs font-bold text-[#9d3e1a]">Manager Portal</p>
                    <p className="text-[11px] font-mono text-[#1b1c19]">ID: manager / Pass: manager123</p>
                  </div>
                  <div className="p-4 bg-[#f0eee9] rounded-xl border border-[#e4e2dd] space-y-1">
                    <p className="text-xs font-bold text-[#885200]">Cashier POS Desk</p>
                    <p className="text-[11px] font-mono text-[#1b1c19]">ID: cashier / Pass: cashier123</p>
                  </div>
                  <div className="p-4 bg-[#f0eee9] rounded-xl border border-[#e4e2dd] space-y-1">
                    <p className="text-xs font-bold text-[#346645]">Kitchen Staff KOT</p>
                    <p className="text-[11px] font-mono text-[#1b1c19]">ID: kitchen / Pass: kitchen123</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: SETTINGS & DATABASE */}
          {activeNav === "settings" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#e4e2dd]">
                <div>
                  <h2 className="text-xl font-bold text-[#1b1c19]">Store Policies & System Settings</h2>
                  <p className="text-xs text-[#56423c]">Configure billing mode, store operations status, and cloud synchronization</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Store Policies */}
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#1b1c19]">Billing &amp; Order Placement Policy</h3>
                    <p className="text-[11px] text-[#56423c]">Choose when payment is required relative to kitchen order dispatch</p>
                  </div>
                  
                  {/* Two Payment Options Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Option 1: ENABLE - Pay Before Order */}
                    <div
                      onClick={() => {
                        if (!isPrepaidOnly && onTogglePrepaidMode) {
                          onTogglePrepaidMode(true);
                          onShowToast("Order policy set to: Enable (Pay Before Order / Pre-pay)", "success");
                        }
                      }}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isPrepaidOnly
                          ? "bg-[#346645]/10 border-[#346645] ring-1 ring-[#346645]/30"
                          : "bg-[#f0eee9] border-[#e4e2dd] hover:bg-[#eae8e3]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          isPrepaidOnly ? "bg-[#346645] text-white" : "bg-[#eae8e3] text-[#56423c]"
                        }`}>
                          OPTION 1
                        </span>
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          isPrepaidOnly ? "border-[#346645] bg-[#346645]" : "border-[#8a726a]"
                        }`}>
                          {isPrepaidOnly && <Check className="w-2.5 h-2.5 text-white" />}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-[#1b1c19] flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-[#346645]" />
                          <span>Enable (Pay Before Order)</span>
                        </p>
                        <p className="text-[10px] text-[#56423c] mt-1 leading-snug">
                          Order can only be placed after payment is completed (Pre-pay mode).
                        </p>
                      </div>
                    </div>

                    {/* Option 2: DISABLE - Pay After Meal */}
                    <div
                      onClick={() => {
                        if (isPrepaidOnly && onTogglePrepaidMode) {
                          onTogglePrepaidMode(false);
                          onShowToast("Order policy set to: Disable (Pay After Meal / Post-pay)", "success");
                        }
                      }}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        !isPrepaidOnly
                          ? "bg-[#9d3e1a]/10 border-[#9d3e1a] ring-1 ring-[#9d3e1a]/30"
                          : "bg-[#f0eee9] border-[#e4e2dd] hover:bg-[#eae8e3]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          !isPrepaidOnly ? "bg-[#9d3e1a] text-white" : "bg-[#eae8e3] text-[#56423c]"
                        }`}>
                          OPTION 2
                        </span>
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          !isPrepaidOnly ? "border-[#9d3e1a] bg-[#9d3e1a]" : "border-[#8a726a]"
                        }`}>
                          {!isPrepaidOnly && <Check className="w-2.5 h-2.5 text-white" />}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-[#1b1c19] flex items-center gap-1.5">
                          <Soup className="w-3.5 h-3.5 text-[#9d3e1a]" />
                          <span>Disable (Pay After Meal)</span>
                        </p>
                        <p className="text-[10px] text-[#56423c] mt-1 leading-snug">
                          Allows placing order first; payment is collected after meal (Post-pay mode).
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Clear orders reset */}
                  {onClearAllOrders && (
                    <div className="flex items-center justify-between p-3 bg-[#f0eee9] rounded-xl border border-[#e4e2dd]">
                      <div>
                        <p className="text-xs font-bold text-[#ba1a1a]">Clear Daily Session Orders</p>
                        <p className="text-[11px] text-[#56423c]">Reset placed orders for next operating shift</p>
                      </div>
                      <button
                        onClick={() => {
                          if (window.confirm("Are you sure you want to clear orders for this session?")) {
                            onClearAllOrders();
                            onShowToast("Session orders cleared.", "success");
                          }
                        }}
                        className="px-3 py-1.5 bg-[#ba1a1a] hover:bg-[#93000a] text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Reset Shift
                      </button>
                    </div>
                  )}
                </div>

                {/* Database Sync */}
                <div className="bg-[#f5f3ee] p-6 rounded-2xl border border-[#e4e2dd] space-y-4">
                  <h3 className="text-sm font-bold text-[#1b1c19] flex items-center gap-2">
                    <Database className="h-4 w-4 text-[#346645]" />
                    <span>Supabase Cloud Database</span>
                  </h3>
                  <p className="text-xs text-[#56423c]">
                    TableOs supports real-time multi-device cloud synchronization for menu dishes, live KOT tickets, table orders, and POS settlements.
                  </p>
                  <button
                    onClick={() => setIsSupabaseModalOpen(true)}
                    className="w-full py-2.5 bg-[#346645] hover:bg-[#4d7f5c] text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs transition-all"
                  >
                    Open Cloud Database Settings
                  </button>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Supabase Config Modal */}
      <SupabaseConfigModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
        menuItems={menuItems}
        onToast={onShowToast}
      />

      {/* Edit Cashier Details Modal */}
      {isEditCashierModalOpen && (
        <div className="fixed inset-0 bg-[#30312e]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#faf9f6] rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-[#e4e2dd] flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#e4e2dd]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#9d3e1a] text-white flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1b1c19]">Edit Cashier Profile &amp; Desk Details</h3>
                  <p className="text-xs text-[#56423c]">Configure billing station operator credentials and shift</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditCashierModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#eae8e3] hover:bg-[#e4e2dd] flex items-center justify-center text-[#1b1c19] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cashierForm.name.trim()) {
                  onShowToast("Cashier name is required", "error");
                  return;
                }
                if (onUpdateCashierProfile) {
                  onUpdateCashierProfile(cashierForm);
                }
                setIsEditCashierModalOpen(false);
                onShowToast(`Cashier details updated for ${cashierForm.name}`, "success");
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Cashier Full Name *</label>
                  <input
                    type="text"
                    required
                    value={cashierForm.name}
                    onChange={(e) => setCashierForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#9d3e1a]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Staff Role / Designation</label>
                  <input
                    type="text"
                    value={cashierForm.role}
                    onChange={(e) => setCashierForm(prev => ({ ...prev, role: e.target.value }))}
                    placeholder="e.g. Lead Cashier & Billing Officer"
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#9d3e1a]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Employee ID</label>
                  <input
                    type="text"
                    value={cashierForm.employeeId}
                    onChange={(e) => setCashierForm(prev => ({ ...prev, employeeId: e.target.value }))}
                    placeholder="e.g. EMP-4091"
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#9d3e1a]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Assigned Station / Desk</label>
                  <input
                    type="text"
                    value={cashierForm.stationId}
                    onChange={(e) => setCashierForm(prev => ({ ...prev, stationId: e.target.value }))}
                    placeholder="e.g. Station 01"
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#9d3e1a]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#1b1c19]">Operating Shift Timings</label>
                <input
                  type="text"
                  value={cashierForm.shift}
                  onChange={(e) => setCashierForm(prev => ({ ...prev, shift: e.target.value }))}
                  placeholder="e.g. Morning Shift (10:00 AM - 06:00 PM)"
                  className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#9d3e1a]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Contact Phone</label>
                  <input
                    type="tel"
                    value={cashierForm.phone}
                    onChange={(e) => setCashierForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#9d3e1a]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Assigned Floor / Tables</label>
                  <input
                    type="text"
                    value={cashierForm.assignedTables || ""}
                    onChange={(e) => setCashierForm(prev => ({ ...prev, assignedTables: e.target.value }))}
                    placeholder="e.g. Ground Floor (T01 - T18)"
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#9d3e1a]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e4e2dd]">
                <button
                  type="button"
                  onClick={() => setIsEditCashierModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#eae8e3] text-[#1b1c19] font-bold hover:bg-[#e4e2dd] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#9d3e1a] hover:bg-[#bd5630] text-white font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Cashier Details</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      {/* Add New Staff Member Modal */}
      {isAddStaffModalOpen && (
        <div className="fixed inset-0 bg-[#30312e]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#faf9f6] rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-[#e4e2dd] flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#e4e2dd]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#346645] text-white flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1b1c19]">Add New Staff Member</h3>
                  <p className="text-xs text-[#56423c]">Register a team member into staff roster</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddStaffModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#eae8e3] hover:bg-[#e4e2dd] flex items-center justify-center text-[#1b1c19] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newStaffForm.name.trim()) {
                  onShowToast("Staff name is required", "error");
                  return;
                }
                const newMember: StaffMember = {
                  id: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
                  ...newStaffForm
                };
                setStaffMembers(prev => [...prev, newMember]);
                setIsAddStaffModalOpen(false);
                setNewStaffForm({
                  name: "",
                  role: "Table Steward",
                  shift: "Morning Shift (09:00 - 17:00)",
                  station: "Ground Floor",
                  phone: "",
                  status: "on_duty"
                });
                onShowToast(`Registered ${newMember.name} (${newMember.role})`, "success");
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="space-y-1">
                <label className="font-bold text-[#1b1c19]">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newStaffForm.name}
                  onChange={(e) => setNewStaffForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Ananya Sen"
                  className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#346645]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Role / Designation</label>
                  <select
                    value={newStaffForm.role}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#346645]"
                  >
                    <option value="Table Steward">Table Steward</option>
                    <option value="Senior Cashier">Senior Cashier</option>
                    <option value="Line Cook / Chef">Line Cook / Chef</option>
                    <option value="Floor Supervisor">Floor Supervisor</option>
                    <option value="Assistant Manager">Assistant Manager</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Assigned Station</label>
                  <input
                    type="text"
                    value={newStaffForm.station}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, station: e.target.value }))}
                    placeholder="e.g. Ground Floor Dining"
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#346645]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Shift Schedule</label>
                  <select
                    value={newStaffForm.shift}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, shift: e.target.value }))}
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#346645]"
                  >
                    <option value="Morning Shift (09:00 - 17:00)">Morning Shift (09:00 - 17:00)</option>
                    <option value="General Shift (11:00 - 23:00)">General Shift (11:00 - 23:00)</option>
                    <option value="Evening Shift (15:00 - 23:00)">Evening Shift (15:00 - 23:00)</option>
                    <option value="Night Shift (17:00 - 01:00)">Night Shift (17:00 - 01:00)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-[#1b1c19]">Contact Phone</label>
                  <input
                    type="tel"
                    value={newStaffForm.phone}
                    onChange={(e) => setNewStaffForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="e.g. +91 98112 23344"
                    className="w-full bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl px-3 py-2 text-[#1b1c19] outline-none focus:border-[#346645]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e4e2dd]">
                <button
                  type="button"
                  onClick={() => setIsAddStaffModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#eae8e3] text-[#1b1c19] font-bold hover:bg-[#e4e2dd] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#346645] hover:bg-[#4d7f5c] text-white font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Register Staff Member</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
