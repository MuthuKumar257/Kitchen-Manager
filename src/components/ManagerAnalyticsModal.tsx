import React, { useState, useMemo, useEffect } from "react";
import { 
  X, 
  TrendingUp, 
  DollarSign, 
  CreditCard, 
  Smartphone, 
  Coins, 
  Package, 
  AlertTriangle, 
  CheckCircle, 
  FileText, 
  Printer, 
  Download, 
  Calendar, 
  RefreshCw, 
  ArrowUpRight, 
  ArrowDownRight, 
  Layers, 
  ShieldCheck, 
  Sliders, 
  Plus, 
  Trash2,
  Receipt,
  Scale,
  Sparkles,
  ShoppingBag,
  Percent,
  Clock,
  Database,
  Globe,
  Key,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2,
  User,
  Utensils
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
import { MenuItem, PlacedOrder, SettlementRecord, ShiftCashDrawer, SalesVelocityItem } from "../types";
import { getRuntimeSupabaseConfig, setRuntimeSupabaseConfig, checkSupabaseConnection } from "../lib/supabase";
import { SUPABASE_SQL_SCHEMA } from "../lib/supabaseSchema";
import { saveTableToSupabase, saveMenuItemToSupabase, INITIAL_TABLES_SEED, clearMissingTableCache } from "../lib/supabaseDb";

interface ManagerAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PlacedOrder[];
  settlements: Record<string, SettlementRecord>;
  menuItems: MenuItem[];
  shiftDrawers: ShiftCashDrawer[];
  onSaveShiftDrawer: (drawer: ShiftCashDrawer) => Promise<void> | void;
  onUpdateMenuItemStock?: (itemId: string, newStock: number) => Promise<void> | void;
  isPrepaidOnly?: boolean;
  onTogglePrepaidMode?: (enabled?: boolean) => Promise<void> | void;
  onClearAllOrders?: () => Promise<void> | void;
}

type TabType = "revenue" | "channels" | "inventory" | "shifts" | "policies" | "database";
type PeriodType = "today" | "week" | "month" | "all" | "custom";

const PAYMENT_COLORS: Record<string, string> = {
  cash: "#10b981", // emerald
  upi: "#8b5cf6",  // violet
  card: "#3b82f6", // blue
  counter: "#f59e0b" // amber
};

export default function ManagerAnalyticsModal({
  isOpen,
  onClose,
  orders,
  settlements,
  menuItems,
  shiftDrawers,
  onSaveShiftDrawer,
  onUpdateMenuItemStock,
  isPrepaidOnly = false,
  onTogglePrepaidMode,
  onClearAllOrders
}: ManagerAnalyticsModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>("revenue");
  const [period, setPeriod] = useState<PeriodType>("all");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");
  const [isClearingOrders, setIsClearingOrders] = useState<boolean>(false);
  const [searchDishQuery, setSearchDishQuery] = useState<string>("");
  
  // Shift Drawer state
  const [isOpeningShiftModal, setIsOpeningShiftModal] = useState(false);
  const [newOpeningFloat, setNewOpeningFloat] = useState<number>(2000);
  const [newCashierName, setNewCashierName] = useState<string>("Head Cashier");
  const [closingShiftId, setClosingShiftId] = useState<string | null>(null);
  const [actualCountedCash, setActualCountedCash] = useState<number>(0);
  const [shiftClosingNotes, setShiftClosingNotes] = useState<string>("");
  const [cashDropAmount, setCashDropAmount] = useState<number>(0);
  const [cashDropReason, setCashDropReason] = useState<string>("");

  // Supabase Database State
  const [sbUrl, setSbUrl] = useState<string>("");
  const [sbKey, setSbKey] = useState<string>("");
  const [isTestingSb, setIsTestingSb] = useState<boolean>(false);
  const [sbTestResult, setSbTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [copiedSchema, setCopiedSchema] = useState<boolean>(false);
  const [isSeedingSb, setIsSeedingSb] = useState<boolean>(false);
  const [sbSubTab, setSbSubTab] = useState<"connection" | "schema" | "seed">("connection");
  const [sbStatusMsg, setSbStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const cfg = getRuntimeSupabaseConfig();
      setSbUrl(cfg.url || "");
      setSbKey(cfg.anonKey || "");
      checkSupabaseConnection().then(res => setSbTestResult(res));
    }
  }, [isOpen]);

  const handleTestSbPing = async () => {
    setIsTestingSb(true);
    setSbStatusMsg(null);
    try {
      const res = await checkSupabaseConnection();
      setSbTestResult(res);
      setSbStatusMsg(res.ok ? "Ping success: Connected to Supabase!" : `Notice: ${res.message}`);
    } catch (e: any) {
      setSbTestResult({ ok: false, message: e.message || "Connection failed" });
      setSbStatusMsg(`Error: ${e.message}`);
    } finally {
      setIsTestingSb(false);
    }
  };

  const handleSaveSbConfig = () => {
    const trimmedUrl = sbUrl.trim();
    const trimmedKey = sbKey.trim();
    clearMissingTableCache();
    setRuntimeSupabaseConfig(trimmedUrl, trimmedKey);
    setSbStatusMsg("Supabase credentials saved to runtime storage!");
    handleTestSbPing();
  };

  const handleCopySbSchema = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 3000);
      setSbStatusMsg("PostgreSQL Schema SQL copied to clipboard!");
    } catch {
      setSbStatusMsg("Failed to copy automatically.");
    }
  };

  const handleSeedSbData = async () => {
    setIsSeedingSb(true);
    clearMissingTableCache();
    setSbStatusMsg("Seeding initial tables and menu dishes to Supabase...");
    try {
      for (const tbl of INITIAL_TABLES_SEED) {
        await saveTableToSupabase(tbl);
      }
      for (const item of menuItems) {
        await saveMenuItemToSupabase(item);
      }
      setSbStatusMsg("Tables & menu items synced successfully!");
    } catch (err: any) {
      setSbStatusMsg(`Sync notice: ${err.message}`);
    } finally {
      setIsSeedingSb(false);
    }
  };

  // Filter orders by chosen period
  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter(ord => {
      const ordDate = new Date(ord.created_at || ord.timestamp || "");
      if (isNaN(ordDate.getTime())) return true; // keep if fallback timestamp

      if (period === "today") {
        const todayStr = now.toISOString().split("T")[0];
        const dateStr = ordDate.toISOString().split("T")[0];
        return dateStr === todayStr;
      }
      if (period === "week") {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return ordDate >= weekAgo;
      }
      if (period === "month") {
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return ordDate >= monthAgo;
      }
      if (period === "custom" && customStartDate && customEndDate) {
        const start = new Date(customStartDate);
        const end = new Date(customEndDate);
        end.setHours(23, 59, 59, 999);
        return ordDate >= start && ordDate <= end;
      }
      return true; // "all"
    });
  }, [orders, period, customStartDate, customEndDate]);

  // Aggregate Financial & Cash Flow Metrics
  const financialMetrics = useMemo(() => {
    let grossRevenue = 0;
    let totalDiscounts = 0;
    let netRevenue = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalTax = 0;
    let totalServiceCharge = 0;
    let totalPackagingCharge = 0;
    let cashCollections = 0;
    let upiCollections = 0;
    let cardCollections = 0;
    let settledCount = 0;
    let pendingCount = 0;

    filteredOrders.forEach(ord => {
      const settlement = settlements[ord.id];
      if (settlement) {
        settledCount++;
        grossRevenue += settlement.subtotal || ord.subtotal || ord.total;
        totalDiscounts += settlement.discountAmount || 0;
        netRevenue += settlement.netPayable || ord.total;
        totalCgst += settlement.cgst || 0;
        totalSgst += settlement.sgst || 0;
        totalTax += (settlement.cgst || 0) + (settlement.sgst || 0);
        totalServiceCharge += settlement.serviceCharge || 0;
        totalPackagingCharge += settlement.packagingCharge || 0;

        if (settlement.paymentMethod === "cash") cashCollections += settlement.netPayable;
        else if (settlement.paymentMethod === "upi") upiCollections += settlement.netPayable;
        else if (settlement.paymentMethod === "card") cardCollections += settlement.netPayable;
      } else {
        pendingCount++;
        const estimatedSubtotal = ord.subtotal || (ord.total / 1.08);
        grossRevenue += estimatedSubtotal;
        netRevenue += ord.total;
        totalTax += ord.tax || (ord.total - estimatedSubtotal);

        if (ord.paymentMethod === "scanner" || ord.serviceType === "take-away") {
          upiCollections += ord.total;
        } else {
          cashCollections += ord.total;
        }
      }
    });

    const averageTicketSize = filteredOrders.length > 0 ? Math.round(netRevenue / filteredOrders.length) : 0;

    return {
      totalOrders: filteredOrders.length,
      settledCount,
      pendingCount,
      grossRevenue,
      totalDiscounts,
      netRevenue,
      totalCgst,
      totalSgst,
      totalTax,
      totalServiceCharge,
      totalPackagingCharge,
      cashCollections,
      upiCollections,
      cardCollections,
      averageTicketSize
    };
  }, [filteredOrders, settlements]);

  // Aggregate Sales Velocity & Inventory Valuation
  const { salesVelocityList, inventoryValuation } = useMemo(() => {
    const itemMap: Record<string, { unitsSold: number; revenue: number; name: string }> = {};

    filteredOrders.forEach(ord => {
      (ord.items || []).forEach(it => {
        const key = it.name.toLowerCase().trim();
        if (!itemMap[key]) {
          itemMap[key] = { unitsSold: 0, revenue: 0, name: it.name };
        }
        itemMap[key].unitsSold += (it.qty || 1);
        itemMap[key].revenue += ((it.price || 0) * (it.qty || 1));
      });
    });

    let totalRetail = 0;
    let totalCost = 0;
    let totalUnits = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    const list: SalesVelocityItem[] = menuItems.map(dish => {
      const key = dish.name.toLowerCase().trim();
      const velocity = itemMap[key] || { unitsSold: 0, revenue: 0 };
      const costPrice = dish.costPrice || dish.cost_price || Math.round(dish.price * 0.4);
      const sellingPrice = dish.price;
      const profitMargin = sellingPrice > 0 ? ((sellingPrice - costPrice) / sellingPrice) * 100 : 0;
      const grossProfit = velocity.unitsSold * (sellingPrice - costPrice);
      const currentStock = dish.stockQuantity || 0;
      const reorderThreshold = dish.reorderThreshold || dish.reorder_threshold || 5;
      const isReorderNeeded = currentStock <= reorderThreshold;

      totalRetail += currentStock * sellingPrice;
      totalCost += currentStock * costPrice;
      totalUnits += currentStock;

      if (currentStock === 0) outOfStockCount++;
      else if (isReorderNeeded) lowStockCount++;

      let status: "fast-moving" | "steady" | "slow-moving" | "critical-reorder" = "steady";
      if (isReorderNeeded) {
        status = "critical-reorder";
      } else if (velocity.unitsSold >= 8) {
        status = "fast-moving";
      } else if (velocity.unitsSold === 0) {
        status = "slow-moving";
      }

      return {
        id: dish.id,
        name: dish.name,
        category: dish.category,
        unitsSold: velocity.unitsSold,
        revenue: velocity.revenue,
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

    list.sort((a, b) => b.unitsSold - a.unitsSold);

    const totalFoodCost = list.reduce((sum, it) => sum + (it.unitsSold * it.costPrice), 0);
    const totalGrossProfit = financialMetrics.netRevenue - totalFoodCost;
    const overallGrossMarginPercent = financialMetrics.netRevenue > 0 
      ? Math.round((totalGrossProfit / financialMetrics.netRevenue) * 100) 
      : 0;

    return {
      salesVelocityList: list,
      inventoryValuation: {
        totalRetailValue: totalRetail,
        totalCostValue: totalCost,
        potentialProfit: totalRetail - totalCost,
        totalUnits,
        lowStockCount,
        outOfStockCount,
        totalFoodCost,
        totalGrossProfit,
        overallGrossMarginPercent
      }
    };
  }, [filteredOrders, menuItems, financialMetrics.netRevenue]);

  // Payment Channel Chart Data
  const paymentChannelPieData = useMemo(() => {
    const data = [
      { name: "Cash Collection", value: financialMetrics.cashCollections, color: PAYMENT_COLORS.cash },
      { name: "UPI Scanner", value: financialMetrics.upiCollections, color: PAYMENT_COLORS.upi },
      { name: "Card / POS", value: financialMetrics.cardCollections, color: PAYMENT_COLORS.card }
    ].filter(d => d.value > 0);

    if (data.length === 0) {
      return [{ name: "No Data", value: 1, color: "#94a3b8" }];
    }
    return data;
  }, [financialMetrics]);

  // Time-Series Trend Data for Area Chart
  const trendData = useMemo(() => {
    const dateMap: Record<string, { date: string; gross: number; net: number; tax: number; orders: number }> = {};
    
    // Sort orders chronologically
    const sorted = [...filteredOrders].sort((a, b) => 
      new Date(a.created_at || a.timestamp || "").getTime() - new Date(b.created_at || b.timestamp || "").getTime()
    );

    sorted.forEach(ord => {
      const d = new Date(ord.created_at || ord.timestamp || "");
      const dateKey = isNaN(d.getTime()) 
        ? "Recent" 
        : d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });

      if (!dateMap[dateKey]) {
        dateMap[dateKey] = { date: dateKey, gross: 0, net: 0, tax: 0, orders: 0 };
      }

      const st = settlements[ord.id];
      const net = st ? st.netPayable : ord.total;
      const gross = st ? st.subtotal : (ord.subtotal || ord.total);
      const tax = st ? ((st.cgst || 0) + (st.sgst || 0)) : (ord.tax || 0);

      dateMap[dateKey].gross += gross;
      dateMap[dateKey].net += net;
      dateMap[dateKey].tax += tax;
      dateMap[dateKey].orders += 1;
    });

    const result = Object.values(dateMap);
    if (result.length === 0) {
      return [
        { date: "Current Shift", gross: financialMetrics.grossRevenue, net: financialMetrics.netRevenue, tax: financialMetrics.totalTax, orders: financialMetrics.totalOrders }
      ];
    }
    return result;
  }, [filteredOrders, settlements, financialMetrics]);

  // Active / Open Shift Drawer
  const activeShiftDrawer = useMemo(() => {
    return shiftDrawers.find(d => d.status === "OPEN") || null;
  }, [shiftDrawers]);

  // Export CSV Report
  const handleExportCsv = () => {
    const rows = [
      ["--- MANAGEMENT FINANCIAL AUDIT & CASH FLOW REPORT ---"],
      ["Generated At", new Date().toLocaleString()],
      ["Reporting Period", period.toUpperCase()],
      [""],
      ["FINANCIAL SUMMARY"],
      ["Total Orders", financialMetrics.totalOrders],
      ["Settled Orders", financialMetrics.settledCount],
      ["Gross Revenue", `INR ${financialMetrics.grossRevenue.toFixed(2)}`],
      ["Total Discounts", `INR ${financialMetrics.totalDiscounts.toFixed(2)}`],
      ["Net Cash Flow", `INR ${financialMetrics.netRevenue.toFixed(2)}`],
      ["CGST Collected (2.5%)", `INR ${financialMetrics.totalCgst.toFixed(2)}`],
      ["SGST Collected (2.5%)", `INR ${financialMetrics.totalSgst.toFixed(2)}`],
      ["Total GST Tax Liability", `INR ${financialMetrics.totalTax.toFixed(2)}`],
      ["Service Charges", `INR ${financialMetrics.totalServiceCharge.toFixed(2)}`],
      ["Packaging Charges", `INR ${financialMetrics.totalPackagingCharge.toFixed(2)}`],
      ["Average Order Value", `INR ${financialMetrics.averageTicketSize.toFixed(2)}`],
      [""],
      ["PAYMENT CHANNELS"],
      ["Cash Collections", `INR ${financialMetrics.cashCollections.toFixed(2)}`],
      ["UPI Collections", `INR ${financialMetrics.upiCollections.toFixed(2)}`],
      ["Card Collections", `INR ${financialMetrics.cardCollections.toFixed(2)}`],
      [""],
      ["INVENTORY VALUATION & MARGINS"],
      ["Total Retail Valuation", `INR ${inventoryValuation.totalRetailValue.toFixed(2)}`],
      ["Total Cost Valuation", `INR ${inventoryValuation.totalCostValue.toFixed(2)}`],
      ["Potential Profit in Stock", `INR ${inventoryValuation.potentialProfit.toFixed(2)}`],
      ["Total Current Stock Units", inventoryValuation.totalUnits],
      ["Low Stock Alert Count", inventoryValuation.lowStockCount],
      ["Estimated Food Cost", `INR ${inventoryValuation.totalFoodCost.toFixed(2)}`],
      ["Estimated Gross Profit", `INR ${inventoryValuation.totalGrossProfit.toFixed(2)}`],
      ["Overall Gross Margin", `${inventoryValuation.overallGrossMarginPercent}%`],
      [""],
      ["ITEM SALES VELOCITY BREAKDOWN"],
      ["Item Name", "Category", "Units Sold", "Selling Price", "Cost Price", "Gross Profit", "Stock Remaining", "Status"],
      ...salesVelocityList.map(item => [
        `"${item.name}"`,
        `"${item.category}"`,
        item.unitsSold,
        item.sellingPrice,
        item.costPrice,
        item.grossProfit,
        item.currentStock,
        item.status
      ])
    ];

    const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Manager_Cash_Flow_Report_${period}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Management Audit Slip
  const handlePrintAudit = () => {
    window.print();
  };

  // Open New Shift Drawer
  const handleStartShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const newDrawer: ShiftCashDrawer = {
      id: `DRAWER-${Date.now().toString().slice(-6)}`,
      shiftDate: new Date().toISOString().split("T")[0],
      cashierName: newCashierName,
      openedAt: new Date().toISOString(),
      openingFloat: Number(newOpeningFloat) || 0,
      cashSales: 0,
      upiSales: 0,
      cardSales: 0,
      cashDrops: 0,
      expectedCashInDrawer: Number(newOpeningFloat) || 0,
      status: "OPEN"
    };

    await onSaveShiftDrawer(newDrawer);
    setIsOpeningShiftModal(false);
  };

  // Record Cash Drop / Expense from Drawer
  const handleRecordCashDrop = async () => {
    if (!activeShiftDrawer || cashDropAmount <= 0) return;
    const updated: ShiftCashDrawer = {
      ...activeShiftDrawer,
      cashDrops: (activeShiftDrawer.cashDrops || 0) + cashDropAmount,
      notes: activeShiftDrawer.notes 
        ? `${activeShiftDrawer.notes}; Drop ₹${cashDropAmount} (${cashDropReason || "Expense"})`
        : `Drop ₹${cashDropAmount} (${cashDropReason || "Expense"})`,
      expectedCashInDrawer: (activeShiftDrawer.openingFloat || 0) + financialMetrics.cashCollections - ((activeShiftDrawer.cashDrops || 0) + cashDropAmount)
    };
    await onSaveShiftDrawer(updated);
    setCashDropAmount(0);
    setCashDropReason("");
  };

  // Close & Reconcile Shift
  const handleCloseShift = async () => {
    if (!closingShiftId) return;
    const target = shiftDrawers.find(d => d.id === closingShiftId);
    if (!target) return;

    const expectedCash = (target.openingFloat || 0) + financialMetrics.cashCollections - (target.cashDrops || 0);
    const discrepancy = actualCountedCash - expectedCash;

    const updated: ShiftCashDrawer = {
      ...target,
      closedAt: new Date().toISOString(),
      cashSales: financialMetrics.cashCollections,
      upiSales: financialMetrics.upiCollections,
      cardSales: financialMetrics.cardCollections,
      expectedCashInDrawer: expectedCash,
      actualCountedCash: actualCountedCash,
      cashDiscrepancy: discrepancy,
      notes: shiftClosingNotes ? `${target.notes || ""}; Closing note: ${shiftClosingNotes}` : target.notes,
      status: "CLOSED"
    };

    await onSaveShiftDrawer(updated);
    setClosingShiftId(null);
    setActualCountedCash(0);
    setShiftClosingNotes("");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto" id="manager-analytics-modal">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
      />

      {/* Main Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative bg-slate-900 border border-slate-800 text-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[94vh] flex flex-col overflow-hidden z-10"
      >
        {/* Top Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shadow-xs">
              <TrendingUp className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                  Manager Cash Flow & Analytics
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Executive revenue tracking, payment channel breakdown, sales velocity & bookkeeping summaries
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period Selector */}
            <div className="bg-slate-900 p-1 rounded-xl border border-slate-800 flex items-center gap-1 text-xs">
              {(["today", "week", "month", "all", "custom"] as PeriodType[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer capitalize ${
                    period === p
                      ? "bg-emerald-500 text-slate-950 shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-slate-800"
                  }`}
                  id={`period-btn-${p}`}
                >
                  {p === "week" ? "Last 7 Days" : p === "month" ? "Last 30 Days" : p}
                </button>
              ))}
            </div>

            {/* Quick Prepaid Only Toggle Button */}
            <button
              onClick={() => onTogglePrepaidMode && onTogglePrepaidMode(!isPrepaidOnly)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                isPrepaidOnly
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30"
                  : "bg-slate-800 text-slate-300 border-slate-700 hover:text-white hover:bg-slate-700"
              }`}
              title="Toggle Mandatory Prepaid Orders for Dine-In Tables"
              id="manager-prepaid-toggle-badge"
            >
              <ShieldCheck className={`h-3.5 w-3.5 ${isPrepaidOnly ? "text-amber-400" : "text-slate-400"}`} />
              <span className="hidden sm:inline">Prepaid Tables:</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                isPrepaidOnly ? "bg-amber-400 text-slate-950" : "bg-slate-700 text-slate-300"
              }`}>
                {isPrepaidOnly ? "ON" : "OFF"}
              </span>
            </button>

            {/* Export & Print */}
            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Export Bookkeeping CSV"
              id="export-csv-btn"
            >
              <Download className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Export</span> CSV
            </button>

            <button
              onClick={handlePrintAudit}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Print Audit Report"
              id="print-audit-btn"
            >
              <Printer className="h-3.5 w-3.5 text-purple-400" />
              <span className="hidden sm:inline">Print</span> Slip
            </button>

            <button
              onClick={onClose}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer ml-1"
              id="close-manager-analytics-btn"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Custom Date Filter Row if active */}
        {period === "custom" && (
          <div className="px-5 py-2.5 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center gap-3 text-xs">
            <span className="text-slate-400 font-bold flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-emerald-400" /> Custom Range:
            </span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
            />
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 bg-slate-900/90 border-b border-slate-800 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
          <button
            onClick={() => setActiveTab("revenue")}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-extrabold flex items-center gap-2 transition-all border-b-2 cursor-pointer ${
              activeTab === "revenue"
                ? "border-emerald-400 text-emerald-400 bg-slate-800/60"
                : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
            }`}
            id="analytics-tab-revenue"
          >
            <TrendingUp className="h-4 w-4" />
            Revenue & Cash Flow
          </button>

          <button
            onClick={() => setActiveTab("channels")}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-extrabold flex items-center gap-2 transition-all border-b-2 cursor-pointer ${
              activeTab === "channels"
                ? "border-emerald-400 text-emerald-400 bg-slate-800/60"
                : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
            }`}
            id="analytics-tab-channels"
          >
            <CreditCard className="h-4 w-4" />
            Payment Channels
          </button>

          <button
            onClick={() => setActiveTab("inventory")}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-extrabold flex items-center gap-2 transition-all border-b-2 cursor-pointer relative ${
              activeTab === "inventory"
                ? "border-emerald-400 text-emerald-400 bg-slate-800/60"
                : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
            }`}
            id="analytics-tab-inventory"
          >
            <Package className="h-4 w-4" />
            Sales Velocity & Inventory
            {inventoryValuation.lowStockCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-amber-500 text-slate-950">
                {inventoryValuation.lowStockCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("shifts")}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-extrabold flex items-center gap-2 transition-all border-b-2 cursor-pointer ${
              activeTab === "shifts"
                ? "border-emerald-400 text-emerald-400 bg-slate-800/60"
                : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
            }`}
            id="analytics-tab-shifts"
          >
            <Receipt className="h-4 w-4" />
            Shift & Financial Summaries
            {activeShiftDrawer && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-emerald-500/30 text-emerald-300 border border-emerald-500/50">
                Active Drawer
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("policies")}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-extrabold flex items-center gap-2 transition-all border-b-2 cursor-pointer ${
              activeTab === "policies"
                ? "border-emerald-400 text-emerald-400 bg-slate-800/60"
                : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
            }`}
            id="analytics-tab-policies"
          >
            <Sliders className="h-4 w-4" />
            Policies & Operations
            {isPrepaidOnly && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-amber-500 text-slate-950">
                Prepaid
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("database")}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-extrabold flex items-center gap-2 transition-all border-b-2 cursor-pointer ${
              activeTab === "database"
                ? "border-emerald-400 text-emerald-400 bg-slate-800/60"
                : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
            }`}
            id="analytics-tab-database"
          >
            <Database className="h-4 w-4 text-emerald-400" />
            Supabase Cloud DB
            <span className={`w-2 h-2 rounded-full ${sbTestResult?.ok ? "bg-emerald-400" : "bg-amber-400 animate-ping"}`} />
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">

          {/* ============================================================ */}
          {/* TAB 1: REVENUE & CASH FLOW TRACKING */}
          {/* ============================================================ */}
          {activeTab === "revenue" && (
            <div className="space-y-6" id="revenue-tab-view">
              {/* Executive Financial Scorecards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Gross Revenue */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 shadow-md">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span className="font-bold uppercase tracking-wider">Gross Sales</span>
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      <DollarSign className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black font-mono text-white tracking-tight">
                    ₹{financialMetrics.grossRevenue.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 flex items-center justify-between">
                    <span>Discounts: <strong className="text-rose-400">-₹{financialMetrics.totalDiscounts.toFixed(2)}</strong></span>
                    <span>{financialMetrics.totalOrders} Orders</span>
                  </p>
                </div>

                {/* Net Cash Flow */}
                <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-800/50 shadow-md">
                  <div className="flex items-center justify-between text-xs text-emerald-400 mb-1">
                    <span className="font-bold uppercase tracking-wider">Net Cash Flow</span>
                    <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black font-mono text-emerald-400 tracking-tight">
                    ₹{financialMetrics.netRevenue.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-emerald-300/80 mt-1.5 flex items-center justify-between">
                    <span>Realized Net Collections</span>
                    <span className="font-bold">100% Flow</span>
                  </p>
                </div>

                {/* Gross Profit & Margin */}
                <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-800/50 shadow-md">
                  <div className="flex items-center justify-between text-xs text-purple-400 mb-1">
                    <span className="font-bold uppercase tracking-wider">Gross Profit (COGS)</span>
                    <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      <Percent className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black font-mono text-purple-300 tracking-tight">
                    ₹{inventoryValuation.totalGrossProfit.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-purple-300/80 mt-1.5 flex items-center justify-between">
                    <span>Food Cost: ₹{inventoryValuation.totalFoodCost.toFixed(2)}</span>
                    <span className="font-bold font-mono">{inventoryValuation.overallGrossMarginPercent}% Margin</span>
                  </p>
                </div>

                {/* GST & Tax Liability */}
                <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-800/50 shadow-md">
                  <div className="flex items-center justify-between text-xs text-amber-400 mb-1">
                    <span className="font-bold uppercase tracking-wider">GST Tax Liability</span>
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black font-mono text-amber-300 tracking-tight">
                    ₹{financialMetrics.totalTax.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-amber-300/80 mt-1.5 flex items-center justify-between">
                    <span>CGST: ₹{financialMetrics.totalCgst.toFixed(2)}</span>
                    <span>SGST: ₹{financialMetrics.totalSgst.toFixed(2)}</span>
                  </p>
                </div>
              </div>

              {/* Chart: Revenue vs Net Cash Flow Timeline */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                      Gross Revenue & Net Cash Flow Timeline
                    </h3>
                    <p className="text-xs text-slate-400">
                      Visual comparison of incoming gross billings vs net cash collections
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-sm bg-blue-500" />
                      <span className="text-slate-300">Gross Sales</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-sm bg-emerald-500" />
                      <span className="text-slate-300">Net Flow</span>
                    </div>
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorGross" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "0.75rem", fontSize: "12px", color: "#f8fafc" }}
                        formatter={(val: any) => [`₹${Number(val).toFixed(2)}`, ""]}
                      />
                      <Area type="monotone" dataKey="gross" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorGross)" name="Gross Revenue" />
                      <Area type="monotone" dataKey="net" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorNet)" name="Net Cash Flow" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Financial Metrics Detail Ledger */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Bookkeeping Breakdown */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
                    <Scale className="h-4 w-4 text-emerald-400" />
                    Financial Bookkeeping Breakdown
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>Total Registered Orders</span>
                      <span className="font-mono font-bold text-white">{financialMetrics.totalOrders}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>Settled / Paid Bills</span>
                      <span className="font-mono font-bold text-emerald-400">{financialMetrics.settledCount}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>Pending Settlements</span>
                      <span className="font-mono font-bold text-amber-400">{financialMetrics.pendingCount}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>Service Charges Collected</span>
                      <span className="font-mono font-bold text-white">₹{financialMetrics.totalServiceCharge.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>Packaging & Delivery Fees</span>
                      <span className="font-mono font-bold text-white">₹{financialMetrics.totalPackagingCharge.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-1 pt-2 font-bold text-sm text-emerald-400 border-t border-slate-700">
                      <span>Average Order Value (AOV)</span>
                      <span className="font-mono">₹{financialMetrics.averageTicketSize.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* GST Tax Compliance & Liability */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
                    <ShieldCheck className="h-4 w-4 text-amber-400" />
                    GST Tax Audit & Compliance
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>Central GST (CGST @ 2.5%)</span>
                      <span className="font-mono font-bold text-white">₹{financialMetrics.totalCgst.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>State GST (SGST @ 2.5%)</span>
                      <span className="font-mono font-bold text-white">₹{financialMetrics.totalSgst.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>Total Government GST Liability</span>
                      <span className="font-mono font-bold text-amber-400">₹{financialMetrics.totalTax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-850 text-slate-300">
                      <span>Taxable Net Sales Base</span>
                      <span className="font-mono font-bold text-white">₹{(financialMetrics.netRevenue - financialMetrics.totalTax).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-1 pt-2 font-bold text-sm text-white border-t border-slate-700">
                      <span>Total Realized Cash Flow</span>
                      <span className="font-mono text-emerald-400">₹{financialMetrics.netRevenue.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 2: PAYMENT CHANNEL BREAKDOWN */}
          {/* ============================================================ */}
          {activeTab === "channels" && (
            <div className="space-y-6" id="channels-tab-view">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Payment Breakdown Cards */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Cash */}
                    <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-900/40">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase text-emerald-400">Cash Collections</span>
                        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <Coins className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="text-xl font-black font-mono text-white">
                        ₹{financialMetrics.cashCollections.toFixed(2)}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Physical cash tendered at counter
                      </p>
                    </div>

                    {/* UPI */}
                    <div className="p-4 rounded-2xl bg-slate-950 border border-violet-900/40">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase text-violet-400">UPI / QR Scanner</span>
                        <div className="p-2 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
                          <Smartphone className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="text-xl font-black font-mono text-white">
                        ₹{financialMetrics.upiCollections.toFixed(2)}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Direct merchant bank QR credits
                      </p>
                    </div>

                    {/* Card */}
                    <div className="p-4 rounded-2xl bg-slate-950 border border-blue-900/40">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase text-blue-400">Card / POS Swipe</span>
                        <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          <CreditCard className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="text-xl font-black font-mono text-white">
                        ₹{financialMetrics.cardCollections.toFixed(2)}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Debit / Credit POS authorizations
                      </p>
                    </div>
                  </div>

                  {/* Payment Channel Bar Chart */}
                  <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800">
                    <h3 className="text-xs font-bold uppercase text-slate-300 mb-3 flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-emerald-400" />
                      Payment Volume by Channel (INR)
                    </h3>
                    <div className="h-52 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={[
                            { name: "Cash Counter", amount: financialMetrics.cashCollections, fill: PAYMENT_COLORS.cash },
                            { name: "UPI QR Scanner", amount: financialMetrics.upiCollections, fill: PAYMENT_COLORS.upi },
                            { name: "Card / POS", amount: financialMetrics.cardCollections, fill: PAYMENT_COLORS.card }
                          ]}
                          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                        >
                          <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                          <YAxis stroke="#64748b" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "0.75rem", fontSize: "12px", color: "#f8fafc" }}
                            formatter={(val: any) => [`₹${Number(val).toFixed(2)}`, "Collected"]}
                          />
                          <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                            <Cell fill={PAYMENT_COLORS.cash} />
                            <Cell fill={PAYMENT_COLORS.upi} />
                            <Cell fill={PAYMENT_COLORS.card} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Payment Share Donut Chart */}
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-bold uppercase text-slate-300 mb-1">
                      Channel Distribution
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Percentage share of revenue by tender method
                    </p>
                  </div>

                  <div className="h-48 w-full my-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={paymentChannelPieData}
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {paymentChannelPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "0.75rem", fontSize: "12px" }}
                          formatter={(val: any) => [`₹${Number(val).toFixed(2)}`, ""]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-1.5 text-xs pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Cash:
                      </span>
                      <span className="font-mono font-bold text-white">
                        {financialMetrics.netRevenue > 0 ? Math.round((financialMetrics.cashCollections / financialMetrics.netRevenue) * 100) : 0}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> UPI Scanner:
                      </span>
                      <span className="font-mono font-bold text-white">
                        {financialMetrics.netRevenue > 0 ? Math.round((financialMetrics.upiCollections / financialMetrics.netRevenue) * 100) : 0}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Card / POS:
                      </span>
                      <span className="font-mono font-bold text-white">
                        {financialMetrics.netRevenue > 0 ? Math.round((financialMetrics.cardCollections / financialMetrics.netRevenue) * 100) : 0}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Settlement Transactions Audit Log */}
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase text-slate-300 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    Settlement & Transaction Audit Log ({Object.keys(settlements).length} Records)
                  </h3>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Audited Records
                  </span>
                </div>

                <div className="overflow-x-auto max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/60 sticky top-0">
                        <th className="p-2.5">Order ID</th>
                        <th className="p-2.5">Customer / Table</th>
                        <th className="p-2.5">Payment Method</th>
                        <th className="p-2.5">Txn / Auth Ref</th>
                        <th className="p-2.5 text-right">Subtotal</th>
                        <th className="p-2.5 text-right">GST Tax</th>
                        <th className="p-2.5 text-right">Net Payable</th>
                        <th className="p-2.5 text-right">Settled At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {Object.values(settlements).length === 0 ? (
                        <tr>
                          <td colSpan={8} className="p-6 text-center text-slate-500">
                            No cashier settlements recorded in the system yet.
                          </td>
                        </tr>
                      ) : (
                        Object.values(settlements).map((rec) => (
                          <tr key={rec.orderId} className="hover:bg-slate-900/50 transition-colors">
                            <td className="p-2.5 font-mono font-bold text-emerald-400">{rec.orderId}</td>
                            <td className="p-2.5 text-slate-300">
                              {rec.customerName || "Walk-in Guest"}
                              <span className="block text-[10px] text-slate-500 font-medium">
                                {rec.serviceType === "dine-in" ? `Table #${rec.tableNumber || "1"}` : "Takeaway"}
                              </span>
                            </td>
                            <td className="p-2.5">
                              <span className={`px-2 py-0.5 rounded-md font-bold uppercase text-[10px] ${
                                rec.paymentMethod === "cash" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
                                rec.paymentMethod === "upi" ? "bg-purple-500/20 text-purple-300 border border-purple-500/30" :
                                "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                              }`}>
                                {rec.paymentMethod}
                              </span>
                            </td>
                            <td className="p-2.5 font-mono text-[11px] text-slate-400">
                              {rec.upiTxnId || rec.cardRefNumber || (rec.cashTendered ? `Tender ₹${rec.cashTendered}` : "Counter Cash")}
                            </td>
                            <td className="p-2.5 text-right font-mono text-slate-400">₹{rec.subtotal.toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono text-amber-400">₹{((rec.cgst || 0) + (rec.sgst || 0)).toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-white">₹{rec.netPayable.toFixed(2)}</td>
                            <td className="p-2.5 text-right text-slate-400 text-[11px]">
                              {new Date(rec.settledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 3: SALES VELOCITY & INVENTORY VALUATION */}
          {/* ============================================================ */}
          {activeTab === "inventory" && (
            <div className="space-y-6" id="inventory-tab-view">
              {/* Inventory Valuation Header Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Retail Valuation */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <span className="text-xs font-bold uppercase text-slate-400 block mb-1">Total Stock Retail Value</span>
                  <div className="text-2xl font-black font-mono text-emerald-400">
                    ₹{inventoryValuation.totalRetailValue.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {inventoryValuation.totalUnits} items in store
                  </p>
                </div>

                {/* Cost Valuation */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <span className="text-xs font-bold uppercase text-slate-400 block mb-1">Stock Cost Valuation (COGS)</span>
                  <div className="text-2xl font-black font-mono text-slate-200">
                    ₹{inventoryValuation.totalCostValue.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Procurement & ingredient investment
                  </p>
                </div>

                {/* Potential Profit in Inventory */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-purple-900/40">
                  <span className="text-xs font-bold uppercase text-purple-400 block mb-1">Potential Margin Profit</span>
                  <div className="text-2xl font-black font-mono text-purple-300">
                    ₹{inventoryValuation.potentialProfit.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Gross gain upon 100% stock sales
                  </p>
                </div>

                {/* Stock Reorder Warnings */}
                <div className={`p-4 rounded-2xl border ${
                  inventoryValuation.lowStockCount > 0 
                    ? "bg-amber-950/40 border-amber-800/60" 
                    : "bg-slate-950 border-slate-800"
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold uppercase text-amber-400">Reorder Alerts</span>
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                  </div>
                  <div className="text-2xl font-black font-mono text-amber-300">
                    {inventoryValuation.lowStockCount} Dishes
                  </div>
                  <p className="text-[11px] text-amber-200/80 mt-1">
                    {inventoryValuation.outOfStockCount} items completely sold out
                  </p>
                </div>
              </div>

              {/* Dish Velocity Table with Filters */}
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase text-slate-300 flex items-center gap-2">
                      <Package className="h-4 w-4 text-emerald-400" />
                      Item Sales Velocity & Profit Margin Matrix
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Monitor dish turnover velocity, gross profit generated, and stock replenishment needs
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Search dish name..."
                      value={searchDishQuery}
                      onChange={(e) => setSearchDishQuery(e.target.value)}
                      className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/60 sticky top-0">
                        <th className="p-2.5">Dish Name</th>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5 text-center">Velocity</th>
                        <th className="p-2.5 text-right">Units Sold</th>
                        <th className="p-2.5 text-right">Sell Price</th>
                        <th className="p-2.5 text-right">Cost Price</th>
                        <th className="p-2.5 text-right">Margin %</th>
                        <th className="p-2.5 text-right">Gross Profit</th>
                        <th className="p-2.5 text-center">Stock Level</th>
                        <th className="p-2.5 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {salesVelocityList
                        .filter(it => !searchDishQuery || it.name.toLowerCase().includes(searchDishQuery.toLowerCase()))
                        .map((item) => (
                          <tr key={item.id} className="hover:bg-slate-900/50 transition-colors">
                            <td className="p-2.5 font-bold text-white">
                              {item.name}
                              {item.isReorderNeeded && (
                                <span className="ml-2 px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                  Reorder Soon
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-slate-400">{item.category}</td>
                            <td className="p-2.5 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                item.status === "fast-moving" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
                                item.status === "critical-reorder" ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" :
                                item.status === "slow-moving" ? "bg-slate-800 text-slate-400" :
                                "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                              }`}>
                                {item.status === "fast-moving" ? "🔥 Fast" :
                                 item.status === "critical-reorder" ? "⚠️ Low Stock" :
                                 item.status === "slow-moving" ? "❄️ Slow" : "Steady"}
                              </span>
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold text-white">{item.unitsSold}</td>
                            <td className="p-2.5 text-right font-mono text-slate-300">₹{item.sellingPrice.toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono text-slate-400">₹{item.costPrice.toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-purple-300">{item.profitMarginPercent}%</td>
                            <td className="p-2.5 text-right font-mono font-bold text-emerald-400">₹{item.grossProfit.toFixed(2)}</td>
                            <td className="p-2.5 text-center">
                              <span className={`font-mono font-bold ${
                                item.currentStock === 0 ? "text-rose-400" :
                                item.currentStock <= item.reorderThreshold ? "text-amber-400" :
                                "text-slate-300"
                              }`}>
                                {item.currentStock} units
                              </span>
                            </td>
                            <td className="p-2.5 text-center">
                              {onUpdateMenuItemStock && (
                                <button
                                  onClick={() => onUpdateMenuItemStock(item.id, item.currentStock + 20)}
                                  className="px-2 py-1 bg-slate-800 hover:bg-emerald-600 text-slate-300 hover:text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                                  title="Quick restock +20 units"
                                >
                                  +20 Restock
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 4: SHIFT & FINANCIAL SUMMARIES */}
          {/* ============================================================ */}
          {activeTab === "shifts" && (
            <div className="space-y-6" id="shifts-tab-view">
              {/* Active Shift Drawer Control Box */}
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                      <Receipt className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        Cash Drawer Shift Reconciliation
                        {activeShiftDrawer ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            Shift Active ({activeShiftDrawer.cashierName})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-800 text-slate-400">
                            No Active Shift Open
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Balance opening cash float, register cash drops, calculate discrepancy and lock end-of-day bookkeeping
                      </p>
                    </div>
                  </div>

                  <div>
                    {!activeShiftDrawer ? (
                      <button
                        onClick={() => setIsOpeningShiftModal(true)}
                        className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                        id="start-shift-btn"
                      >
                        <Plus className="h-4 w-4" />
                        Open New Shift Drawer
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setClosingShiftId(activeShiftDrawer.id);
                          setActualCountedCash(
                            (activeShiftDrawer.openingFloat || 0) + financialMetrics.cashCollections - (activeShiftDrawer.cashDrops || 0)
                          );
                        }}
                        className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                        id="close-shift-btn"
                      >
                        <Scale className="h-4 w-4" />
                        Reconcile & Close Shift
                      </button>
                    )}
                  </div>
                </div>

                {/* Active Drawer Live Summary Stats */}
                {activeShiftDrawer && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Opening Float</span>
                      <span className="text-lg font-black font-mono text-white">₹{activeShiftDrawer.openingFloat.toFixed(2)}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-emerald-400 block">+ Cash Sales</span>
                      <span className="text-lg font-black font-mono text-emerald-400">₹{financialMetrics.cashCollections.toFixed(2)}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-rose-400 block">- Cash Drops / Payouts</span>
                      <span className="text-lg font-black font-mono text-rose-400">₹{(activeShiftDrawer.cashDrops || 0).toFixed(2)}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/60 lg:col-span-2">
                      <span className="text-[10px] font-bold uppercase text-emerald-400 block">Expected Cash in Drawer</span>
                      <span className="text-xl font-black font-mono text-emerald-300">
                        ₹{((activeShiftDrawer.openingFloat || 0) + financialMetrics.cashCollections - (activeShiftDrawer.cashDrops || 0)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Cash Drop / Expense Input (if shift active) */}
                {activeShiftDrawer && (
                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-3">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5 text-amber-400" /> Log Cash Drop / Payout:
                    </span>
                    <input
                      type="number"
                      placeholder="Amount (₹)"
                      value={cashDropAmount || ""}
                      onChange={(e) => setCashDropAmount(Number(e.target.value))}
                      className="w-28 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      placeholder="Reason (e.g. ice, veg supplier, petty cash)"
                      value={cashDropReason}
                      onChange={(e) => setCashDropReason(e.target.value)}
                      className="flex-1 min-w-[200px] px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                    />
                    <button
                      onClick={handleRecordCashDrop}
                      disabled={cashDropAmount <= 0}
                      className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                    >
                      Deduct from Drawer
                    </button>
                  </div>
                )}
              </div>

              {/* Historical Shift Reconciliations Log */}
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <h3 className="text-xs font-bold uppercase text-slate-300 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Historical Shift Audits & Cash Discrepancy Log
                </h3>

                <div className="overflow-x-auto max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/60 sticky top-0">
                        <th className="p-2.5">Shift ID</th>
                        <th className="p-2.5">Date & Cashier</th>
                        <th className="p-2.5 text-right">Float</th>
                        <th className="p-2.5 text-right">Cash Sales</th>
                        <th className="p-2.5 text-right">UPI / Card</th>
                        <th className="p-2.5 text-right">Drops</th>
                        <th className="p-2.5 text-right">Expected Cash</th>
                        <th className="p-2.5 text-right">Counted Cash</th>
                        <th className="p-2.5 text-center">Discrepancy</th>
                        <th className="p-2.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {shiftDrawers.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="p-6 text-center text-slate-500">
                            No shift drawer reconciliations recorded yet. Click "Open New Shift Drawer" to initiate.
                          </td>
                        </tr>
                      ) : (
                        shiftDrawers.map((sh) => (
                          <tr key={sh.id} className="hover:bg-slate-900/50 transition-colors">
                            <td className="p-2.5 font-mono font-bold text-emerald-400">{sh.id}</td>
                            <td className="p-2.5 text-slate-300">
                              <span className="font-bold">{sh.cashierName}</span>
                              <span className="block text-[10px] text-slate-500 font-mono">{sh.shiftDate}</span>
                            </td>
                            <td className="p-2.5 text-right font-mono text-slate-300">₹{sh.openingFloat.toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono text-emerald-400">₹{sh.cashSales.toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono text-purple-300">₹{((sh.upiSales || 0) + (sh.cardSales || 0)).toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono text-rose-400">₹{(sh.cashDrops || 0).toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-white">₹{sh.expectedCashInDrawer.toFixed(2)}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-white">
                              {sh.actualCountedCash !== undefined ? `₹${sh.actualCountedCash.toFixed(2)}` : "—"}
                            </td>
                            <td className="p-2.5 text-center">
                              {sh.cashDiscrepancy === undefined ? (
                                <span className="text-slate-500 font-mono">—</span>
                              ) : sh.cashDiscrepancy === 0 ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  Exact (₹0)
                                </span>
                              ) : sh.cashDiscrepancy > 0 ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                  +₹{sh.cashDiscrepancy.toFixed(2)} Over
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                  -₹{Math.abs(sh.cashDiscrepancy).toFixed(2)} Short
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                sh.status === "OPEN" 
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse"
                                  : "bg-slate-800 text-slate-400 border border-slate-700"
                              }`}>
                                {sh.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 5: SUPABASE CLOUD DATABASE SETTINGS & POSTGRESQL SYNC */}
          {/* ============================================================ */}
          {activeTab === "database" && (
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30">
                <div className="flex items-center gap-3.5">
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400">
                    <Database className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-white">Supabase Cloud Database (PostgreSQL)</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                        sbTestResult?.ok 
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                          : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                      }`}>
                        {sbTestResult?.ok ? "LIVE CONNECTED" : "LOCAL / REST FALLBACK"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Enterprise PostgreSQL persistence with real-time replication across Customer, Kitchen, POS & Manager.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleTestSbPing}
                    disabled={isTestingSb}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isTestingSb ? "animate-spin text-emerald-400" : ""}`} />
                    {isTestingSb ? "Pinging Supabase..." : "Test DB Ping"}
                  </button>
                  <a
                    href="https://supabase.com/dashboard"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-md"
                  >
                    <span>Supabase.com</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Status Message */}
              {sbStatusMsg && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-emerald-300 flex items-center justify-between">
                  <span>{sbStatusMsg}</span>
                  <button onClick={() => setSbStatusMsg(null)} className="text-slate-500 hover:text-slate-300">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Sub-Tabs: Connection, Schema, Seed */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-1 px-5 pt-3 border-b border-slate-800 bg-slate-950/60 text-xs font-semibold">
                  <button
                    onClick={() => setSbSubTab("connection")}
                    className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 ${
                      sbSubTab === "connection"
                        ? "border-emerald-500 text-emerald-400 font-bold"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Connection & API Keys
                  </button>
                  <button
                    onClick={() => setSbSubTab("schema")}
                    className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 ${
                      sbSubTab === "schema"
                        ? "border-emerald-500 text-emerald-400 font-bold"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    PostgreSQL SQL Schema
                  </button>
                  <button
                    onClick={() => setSbSubTab("seed")}
                    className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 ${
                      sbSubTab === "seed"
                        ? "border-emerald-500 text-emerald-400 font-bold"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Seed Initial Restaurant Tables
                  </button>
                </div>

                <div className="p-5">
                  {sbSubTab === "connection" && (
                    <div className="space-y-4 max-w-2xl">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-emerald-400" />
                          Supabase Project URL
                        </label>
                        <input
                          type="url"
                          value={sbUrl}
                          onChange={(e) => setSbUrl(e.target.value)}
                          placeholder="https://xyzcompany.supabase.co"
                          className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                        <span className="text-[10px] text-slate-500 mt-1 block">
                          Configure directly or specify VITE_SUPABASE_URL in your environment.
                        </span>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                          <Key className="h-3.5 w-3.5 text-emerald-400" />
                          Supabase Anon / Public API Key
                        </label>
                        <input
                          type="password"
                          value={sbKey}
                          onChange={(e) => setSbKey(e.target.value)}
                          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                          className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                        <span className="text-[10px] text-slate-500 mt-1 block">
                          Anon key is safe for client-side queries with Row Level Security enabled.
                        </span>
                      </div>

                      <div className="pt-2 flex items-center justify-between">
                        <span className="text-xs text-slate-400">
                          Status: <strong className={sbTestResult?.ok ? "text-emerald-400" : "text-amber-400"}>{sbTestResult?.message || "Checking status..."}</strong>
                        </span>
                        <button
                          onClick={handleSaveSbConfig}
                          className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold rounded-xl shadow-md transition-all cursor-pointer"
                        >
                          Save Credentials & Sync
                        </button>
                      </div>
                    </div>
                  )}

                  {sbSubTab === "schema" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-white">Full Restaurant DDL & Realtime Script</h4>
                          <p className="text-xs text-slate-400">Copy and paste into your Supabase Dashboard SQL editor.</p>
                        </div>
                        <button
                          onClick={handleCopySbSchema}
                          className="px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          {copiedSchema ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedSchema ? "SQL Copied!" : "Copy SQL Script"}
                        </button>
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-[11px] text-emerald-400/90 max-h-72 overflow-y-auto leading-relaxed select-all">
                        <pre>{SUPABASE_SQL_SCHEMA}</pre>
                      </div>
                    </div>
                  )}

                  {sbSubTab === "seed" && (
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-bold text-white">Sync Live Tables & Dishes to Supabase</h4>
                        <p className="text-xs text-slate-400">
                          Pushes all 20 restaurant floor tables, categories, and dishes directly into your Supabase cloud tables.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                          <div className="text-slate-400 text-[10px] uppercase font-bold">Tables Ready for Sync</div>
                          <div className="text-lg font-extrabold text-white mt-1">20 Tables</div>
                          <div className="text-[11px] text-slate-500">Main Hall, Family Lounge, VIP Cabins</div>
                        </div>
                        <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                          <div className="text-slate-400 text-[10px] uppercase font-bold">Active Menu Items</div>
                          <div className="text-lg font-extrabold text-white mt-1">{menuItems.length} Dishes</div>
                          <div className="text-[11px] text-slate-500">All pricing, categories & images</div>
                        </div>
                      </div>

                      <button
                        onClick={handleSeedSbData}
                        disabled={isSeedingSb}
                        className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className={`h-4 w-4 ${isSeedingSb ? "animate-spin" : ""}`} />
                        {isSeedingSb ? "Pushing Data to Supabase..." : "Push & Sync All Data to Supabase"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 5: STORE POLICIES & OPERATIONS (PREPAID MODE & ACCESS CONTROL) */}
          {/* ============================================================ */}
          {activeTab === "policies" && (
            <div className="space-y-6" id="policies-tab-view">
              {/* Header Hero Banner */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Restaurant Operations & Access Control Engine</span>
                  </div>
                  <h3 className="text-xl font-black text-white tracking-tight">
                    Order Visibility & Dining Policies
                  </h3>
                  <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                    Configure prepaid order enforcement for dine-in tables, manage role-based visibility across customers, kitchen, and cashier terminals, and guarantee strict customer order isolation.
                  </p>
                </div>

                {/* Primary Action Card for Prepaid Mode */}
                <div className="w-full lg:w-auto p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
                  <div className="text-left">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Current Table Policy
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`h-2.5 w-2.5 rounded-full ${isPrepaidOnly ? "bg-amber-400 animate-pulse" : "bg-emerald-400"}`} />
                      <span className="text-sm font-extrabold text-white">
                        {isPrepaidOnly ? "Prepaid Only (Mandatory)" : "Postpaid Dining (Standard)"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTogglePrepaidMode && onTogglePrepaidMode(!isPrepaidOnly)}
                    className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2 ${
                      isPrepaidOnly
                        ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                        : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                    }`}
                    id="policies-toggle-prepaid-btn"
                  >
                    <Sliders className="w-4 h-4" />
                    <span>{isPrepaidOnly ? "Disable Prepaid Only" : "Enable Prepaid Only"}</span>
                  </button>
                </div>
              </div>

              {/* 2-Column Policy Detail Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Card 1: Prepaid Only Dining Policy Details */}
                <div className={`p-5 rounded-2xl border transition-all ${
                  isPrepaidOnly 
                    ? "bg-emerald-950/20 border-emerald-500/40" 
                    : "bg-slate-900 border-slate-800"
                }`}>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl ${isPrepaidOnly ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>
                        <CreditCard className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-white">Billing &amp; Order Placement Policy</h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                          isPrepaidOnly 
                            ? "bg-emerald-500/30 text-emerald-300 border border-emerald-500/50" 
                            : "bg-amber-500/30 text-amber-300 border border-amber-500/50"
                        }`}>
                          {isPrepaidOnly ? "OPTION 1 ACTIVE: Pay Before Order (Pre-pay)" : "OPTION 2 ACTIVE: Pay After Meal (Post-pay)"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Option Selector Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    {/* Option 1: ENABLE */}
                    <div
                      onClick={() => onTogglePrepaidMode && onTogglePrepaidMode(true)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        isPrepaidOnly
                          ? "bg-emerald-500/20 border-emerald-500 text-white font-bold ring-1 ring-emerald-500/50"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-emerald-400">ENABLE</span>
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          isPrepaidOnly ? "border-emerald-400 bg-emerald-500" : "border-slate-700"
                        }`}>
                          {isPrepaidOnly && <Check className="w-2.5 h-2.5 text-slate-950" />}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Pay Before Order</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                          Order placed ONLY after payment is settled.
                        </p>
                      </div>
                    </div>

                    {/* Option 2: DISABLE */}
                    <div
                      onClick={() => onTogglePrepaidMode && onTogglePrepaidMode(false)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        !isPrepaidOnly
                          ? "bg-amber-500/20 border-amber-500 text-white font-bold ring-1 ring-amber-500/50"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-amber-400">DISABLE</span>
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          !isPrepaidOnly ? "border-amber-400 bg-amber-500" : "border-slate-700"
                        }`}>
                          {!isPrepaidOnly && <Check className="w-2.5 h-2.5 text-slate-950" />}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Pay After Meal</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                          Order sent directly to kitchen; pay after meal.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                      <div className="font-bold text-slate-200 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Policy Workflow Rules:</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-slate-400 text-[11px]">
                        <li>
                          <strong className="text-slate-200">Enable (Pre-pay):</strong> Customer or waiter must complete payment (Scanner / Cash) before the kitchen receives the order ticket.
                        </li>
                        <li>
                          <strong className="text-slate-200">Disable (Post-pay):</strong> Allows immediate order submission and preparation; payment is collected when dining finishes.
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Card 2: Role-Based Order Visibility Matrix */}
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-300">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-white">Role-Based Order Visibility Matrix</h4>
                      <p className="text-[11px] text-slate-400">Strict isolation for guests vs full fleet visibility for staff</p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {/* Customer Row */}
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-start gap-3">
                      <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">Customer / Guest</span>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            Strict Self-Order Only
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          Customers only see their own active order and history filtered by their phone number, verified name, or device session order IDs. They are strictly prohibited from viewing orders placed by other tables or customers.
                        </p>
                      </div>
                    </div>

                    {/* Kitchen Row */}
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-start gap-3">
                      <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
                        <Utensils className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">Kitchen Display System (KDS)</span>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            All Orders Visible
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          Kitchen cooks and chefs see all active kitchen tickets across all tables, takeaway, and delivery to manage prep stations, cook sequences, and order completion timers.
                        </p>
                      </div>
                    </div>

                    {/* Cashier Row */}
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-start gap-3">
                      <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0 mt-0.5">
                        <DollarSign className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">Cashier POS & Manager Desk</span>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Full POS Authority
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          Cashiers view all table orders, generate consolidated bills, process cash/card/UPI settlements, issue tax invoices, and balance cash drawers.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Live Simulation / Test Box */}
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-sm font-bold text-white">Real-Time Table Ordering Flow Simulator</h4>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">Live Engine State</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Customer Modal Flow</span>
                    <div className="mt-2 text-white font-bold">
                      {isPrepaidOnly ? (
                        <div className="space-y-1">
                          <span className="text-amber-400">💳 Upfront Payment Screen Active</span>
                          <p className="text-[11px] text-slate-400 font-normal">
                            Table customers choose "Instant UPI QR" or "Prepay at Counter". Submit button displays "Pay ₹[Amount] & Place Order".
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <span className="text-emerald-400">🍽️ Standard Table Dining</span>
                          <p className="text-[11px] text-slate-400 font-normal">
                            Table customers can choose "Pay Later after meal" or "Prepay via UPI QR". Submit button displays "Confirm & Send to Kitchen".
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Order Security Status</span>
                    <div className="mt-2 text-white font-bold">
                      <div className="space-y-1">
                        <span className="text-emerald-400">🔒 Customer Order Privacy Active</span>
                        <p className="text-[11px] text-slate-400 font-normal">
                          Orders are strictly locked to the customer identity. Querying other guests' orders is blocked at backend & frontend.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 3: Danger Zone - Clear All Orders */}
              {onClearAllOrders && (
                <div className="p-5 rounded-2xl bg-rose-950/20 border border-rose-900/40 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400">
                        <Trash2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">Reset & Clear All Orders</h4>
                        <p className="text-[11px] text-slate-400">Permanently wipe all active and completed orders & release all occupied tables</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isClearingOrders}
                      onClick={async () => {
                        setIsClearingOrders(true);
                        try {
                          await onClearAllOrders();
                        } finally {
                          setIsClearingOrders(false);
                        }
                      }}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md flex items-center gap-2 shrink-0"
                      id="manager-purge-orders-button"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {isClearingOrders ? "Wiping Orders..." : "Clear All Orders"}
                    </button>
                  </div>
                  <p className="text-[11px] text-rose-300/80 leading-relaxed">
                    This action will delete all orders from the server, Supabase, and browser cache. Tables will be reset to AVAILABLE status.
                  </p>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Audited & Computed in Real-Time across Supabase PostgreSQL & Express Server</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold border border-slate-800 transition-colors cursor-pointer"
            >
              Export CSV
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black rounded-lg transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </motion.div>

      {/* SUB-MODAL: Open Shift Drawer */}
      <AnimatePresence>
        {isOpeningShiftModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs" onClick={() => setIsOpeningShiftModal(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-slate-900 border border-slate-800 text-white p-6 rounded-2xl max-w-md w-full shadow-2xl z-10 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Coins className="h-5 w-5 text-emerald-400" />
                  Open Shift Cash Drawer
                </h3>
                <button onClick={() => setIsOpeningShiftModal(false)} className="text-slate-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleStartShift} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Cashier / Manager Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newCashierName}
                    onChange={(e) => setNewCashierName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-medium focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Opening Cash Float (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="50"
                    value={newOpeningFloat}
                    onChange={(e) => setNewOpeningFloat(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono font-bold text-sm focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the starting cash balance placed into the cash till drawer.
                  </p>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOpeningShiftModal(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black rounded-xl transition-all cursor-pointer shadow-md"
                  >
                    Confirm & Start Shift
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SUB-MODAL: Close Shift & Reconcile */}
      <AnimatePresence>
        {closingShiftId && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs" onClick={() => setClosingShiftId(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-slate-900 border border-slate-800 text-white p-6 rounded-2xl max-w-md w-full shadow-2xl z-10 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Scale className="h-5 w-5 text-emerald-400" />
                  Shift Drawer Reconciliation & Closing
                </h3>
                <button onClick={() => setClosingShiftId(null)} className="text-slate-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-slate-400">
                    <span>Expected Cash in Drawer:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      ₹{((activeShiftDrawer?.openingFloat || 0) + financialMetrics.cashCollections - (activeShiftDrawer?.cashDrops || 0)).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400 text-[11px]">
                    <span>(Float ₹{activeShiftDrawer?.openingFloat} + Cash Sales ₹{financialMetrics.cashCollections} - Drops ₹{activeShiftDrawer?.cashDrops || 0})</span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Actual Counted Physical Cash (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={actualCountedCash}
                    onChange={(e) => setActualCountedCash(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono font-black text-base focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                {/* Live Discrepancy Indicator */}
                {(() => {
                  const expected = (activeShiftDrawer?.openingFloat || 0) + financialMetrics.cashCollections - (activeShiftDrawer?.cashDrops || 0);
                  const diff = actualCountedCash - expected;
                  return (
                    <div className={`p-3 rounded-xl border flex items-center justify-between font-bold ${
                      diff === 0 ? "bg-emerald-950/40 border-emerald-800 text-emerald-300" :
                      diff > 0 ? "bg-blue-950/40 border-blue-800 text-blue-300" :
                      "bg-rose-950/40 border-rose-800 text-rose-300"
                    }`}>
                      <span>Discrepancy:</span>
                      <span className="font-mono">
                        {diff === 0 ? "Balanced (₹0.00)" : diff > 0 ? `+₹${diff.toFixed(2)} OVER` : `-₹${Math.abs(diff).toFixed(2)} SHORT`}
                      </span>
                    </div>
                  );
                })()}

                <div>
                  <label className="block font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Closing Audit Notes
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Enter notes about shift discrepancies or handover..."
                    value={shiftClosingNotes}
                    onChange={(e) => setShiftClosingNotes(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setClosingShiftId(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCloseShift}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black rounded-xl transition-all cursor-pointer shadow-md"
                  >
                    Lock & Complete Shift
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
