import React, { useState, useMemo } from "react";
import { 
  X, 
  ShoppingBag, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Receipt, 
  Utensils, 
  RotateCcw, 
  MapPin, 
  User, 
  ChevronRight,
  ShieldCheck,
  Calendar,
  Phone,
  Mail,
  Award,
  Search,
  Filter,
  Plus,
  LogOut,
  Check,
  Sparkles,
  CreditCard,
  ChefHat
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PlacedOrder, TableBooking } from "../types";
import { SettlementRecord } from "./CashierPosModal";

function consolidateItems<T extends { name: string; price?: number; qty?: number; round?: number }>(items: T[]): T[] {
  if (!items || items.length === 0) return [];
  const map = new Map<string, T>();
  for (const it of items) {
    const p = Number(it.price !== undefined ? it.price : 0);
    const key = `${(it.name || "").trim().toLowerCase()}_${p}`;
    const existing = map.get(key);
    if (existing) {
      const mergedQty = (Number(existing.qty) || 1) + (Number(it.qty) || 1);
      map.set(key, {
        ...existing,
        qty: mergedQty,
        round: Math.max(existing.round || 1, it.round || 1)
      });
    } else {
      map.set(key, { ...it, qty: Number(it.qty) || 1, price: p });
    }
  }
  return Array.from(map.values());
}

interface CustomerOrderHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PlacedOrder[];
  settlements: Record<string, SettlementRecord>;
  customerName?: string;
  customerPhone?: string;
  customerProfile?: { 
    name: string; 
    phone: string; 
    email?: string;
    photoURL?: string;
    authProvider?: "google" | "email" | "demo" | string;
    emailVerified?: boolean;
  } | null;
  tableBookings?: TableBooking[];
  myOrderIds?: string[];
  onViewReceipt: (order: PlacedOrder) => void;
  onReorder?: (order: PlacedOrder) => void;
  onOrderMore?: () => void;
  onOpenBookTable?: () => void;
  onUpdateProfile?: (profile: { name: string; phone: string; email?: string }) => void;
  onLogout?: () => void;
}

export default function CustomerOrderHistoryModal({
  isOpen,
  onClose,
  orders,
  settlements,
  customerName,
  customerPhone,
  customerProfile,
  tableBookings = [],
  myOrderIds = [],
  onViewReceipt,
  onReorder,
  onOrderMore,
  onOpenBookTable,
  onUpdateProfile,
  onLogout
}: CustomerOrderHistoryModalProps) {
  const [activeTab, setActiveTab] = useState<"active_bill" | "past_bills" | "reservations" | "profile">("active_bill");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "dine-in" | "take-away" | "paid" | "pending">("all");

  // Profile edit states
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(customerProfile?.name || customerName || "");
  const [editPhone, setEditPhone] = useState(customerProfile?.phone || customerPhone || "");
  const [editEmail, setEditEmail] = useState(customerProfile?.email || "");

  const effectiveName = customerProfile?.name || customerName || "";
  const effectivePhone = customerProfile?.phone || customerPhone || "";

  // Filter orders for this customer, with fallback to all orders so invoices are always viewable
  const customerOrders = useMemo(() => {
    if (!orders || orders.length === 0) return [];
    const filtered = orders.filter(ord => {
      // 1. If customer has a registered phone, match phone
      if (effectivePhone && effectivePhone.length >= 7) {
        if (ord.details?.contactNumber === effectivePhone || ord.contactNumber === effectivePhone) {
          return true;
        }
      }

      // 2. If customer has a registered name (non-generic), match customer name
      if (effectiveName && effectiveName.toLowerCase() !== "guest" && effectiveName.toLowerCase() !== "walk-in guest") {
        if (ord.details?.customerName?.toLowerCase() === effectiveName.toLowerCase() || 
            ord.customerName?.toLowerCase() === effectiveName.toLowerCase()) {
          return true;
        }
      }

      // 3. Match orders placed from this browser / device session
      if (myOrderIds && myOrderIds.length > 0) {
        if (myOrderIds.includes(ord.id) || (ord.order_number && myOrderIds.includes(String(ord.order_number)))) {
          return true;
        }
      }

      return false;
    });

    if (filtered.length > 0) return filtered;
    return orders;
  }, [orders, effectivePhone, effectiveName, myOrderIds]);

  // Current active (unsettled) order for this customer
  const activeOrder = useMemo(() => {
    return customerOrders.find(ord => {
      const isSettled = Boolean(settlements[ord.id] || ord.payment_status === "PAID" || ord.status === "Delivered");
      return !isSettled;
    }) || null;
  }, [customerOrders, settlements]);

  // Filter reservations strictly for this customer
  const myBookings = useMemo(() => {
    return tableBookings.filter(b => {
      if (effectivePhone && b.contactNumber === effectivePhone) return true;
      if (effectiveName && effectiveName.toLowerCase() !== "guest" && b.customerName.toLowerCase() === effectiveName.toLowerCase()) return true;
      return false;
    });
  }, [tableBookings, effectivePhone, effectiveName]);

  // Historical spend summary
  const lifetimeSpend = useMemo(() => {
    return customerOrders.reduce((sum, ord) => {
      const sett = settlements[ord.id];
      return sum + (sett?.netPayable || ord.total || 0);
    }, 0);
  }, [customerOrders, settlements]);

  // Filtered past orders
  const filteredPastOrders = useMemo(() => {
    return customerOrders.filter(ord => {
      // Type filter
      if (filterType === "dine-in" && ord.serviceType !== "dine-in") return false;
      if (filterType === "take-away" && ord.serviceType !== "take-away") return false;
      
      const isSettled = Boolean(
        settlements[ord.id] ||
        (ord.order_number && settlements[ord.order_number]) ||
        ord.settled === true ||
        ord.payment_status === "PAID" ||
        ord.status === "Delivered" ||
        ord.paymentMethod === "UPI" ||
        ord.paymentMethod === "scanner" ||
        ord.details?.paymentMethod === "scanner" ||
        (ord.specialNotes && ord.specialNotes.includes("UPI Paid"))
      );
      if (filterType === "paid" && !isSettled) return false;
      if (filterType === "pending" && isSettled) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const idMatch = ord.id.toLowerCase().includes(q) || (ord.order_number && ord.order_number.toLowerCase().includes(q));
        const itemMatch = ord.items.some(it => it.name.toLowerCase().includes(q));
        if (!idMatch && !itemMatch) return false;
      }

      return true;
    });
  }, [customerOrders, filterType, searchQuery, settlements]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateProfile) {
      onUpdateProfile({
        name: editName.trim() || effectiveName,
        phone: editPhone.trim() || effectivePhone,
        email: editEmail.trim()
      });
    }
    setIsEditingProfile(false);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto" id="customer-account-history-modal">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
        />

        <div className="flex min-h-full items-center justify-center p-3 sm:p-5 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-2xl transition-all w-full max-w-3xl border border-slate-200 flex flex-col max-h-[90vh]"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center font-bold">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                    Customer Account & Order History
                    {activeOrder && (
                      <span className="text-[10px] bg-emerald-500 text-slate-950 font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                        Active Bill Open
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {effectiveName ? `Logged in: ${effectiveName}` : "Guest Diner Profile"} 
                    {effectivePhone ? ` • ${effectivePhone}` : ""}
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                id="close-account-history-btn"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 bg-slate-50 border-b border-slate-200 shrink-0 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Active Dining Bill</span>
                <span className="text-sm font-extrabold font-mono text-emerald-700">
                  {activeOrder ? `₹${activeOrder.total.toFixed(2)}` : "None"}
                </span>
                <span className="text-[10px] text-slate-400 block truncate">
                  {activeOrder ? `${activeOrder.serviceType === "dine-in" ? `Table #${activeOrder.details?.tableNumber || "1"}` : "Takeaway"}` : "All settled"}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Orders</span>
                <span className="text-sm font-extrabold font-mono text-slate-900">
                  {customerOrders.length}
                </span>
                <span className="text-[10px] text-slate-400 block">Across all visits</span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Lifetime Spend</span>
                <span className="text-sm font-extrabold font-mono text-slate-900">
                  ₹{lifetimeSpend.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400 block">Verified orders</span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Member Tier</span>
                <span className="text-sm font-extrabold text-amber-600 flex items-center gap-1">
                  <Award className="h-3.5 w-3.5" />
                  Gold Diner
                </span>
                <span className="text-[10px] text-slate-400 block">Preferred status</span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 bg-slate-100/70 px-4 pt-2 gap-2 shrink-0 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab("active_bill")}
                className={`px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === "active_bill"
                    ? "bg-white text-emerald-800 border-t-2 border-emerald-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Receipt className="h-3.5 w-3.5" />
                <span>Active Running Bill</span>
                {activeOrder && (
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("past_bills")}
                className={`px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === "past_bills"
                    ? "bg-white text-emerald-800 border-t-2 border-emerald-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Past Bills & Receipts ({customerOrders.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("reservations")}
                className={`px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === "reservations"
                    ? "bg-white text-emerald-800 border-t-2 border-emerald-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Table Bookings ({myBookings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className={`px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === "profile"
                    ? "bg-white text-emerald-800 border-t-2 border-emerald-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Account Profile</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 bg-slate-50/50">
              {/* ======================================================== */}
              {/* TAB 1: ACTIVE RUNNING BILL (SAME BILL CONSOLIDATION)      */}
              {/* ======================================================== */}
              {activeTab === "active_bill" && (
                <div className="space-y-4">
                  {!activeOrder ? (
                    <div className="text-center py-12 px-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                      <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                        <CheckCircle2 className="h-7 w-7" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">No Active Dining Bill</h4>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                          You have no pending orders or unsettled bills. When you place an order, items ordered later will automatically merge into the same bill!
                        </p>
                      </div>
                      {onOrderMore && (
                        <button
                          type="button"
                          onClick={() => {
                            onOrderMore();
                            onClose();
                          }}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Explore Menu & Place Order</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border-2 border-emerald-500/80 p-5 shadow-md space-y-4">
                      {/* Active Bill Banner */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-extrabold text-emerald-800">
                              Bill #{activeOrder.order_number || activeOrder.id}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                              <Clock className="h-3 w-3 animate-pulse" />
                              Active Tab • Pending Settlement
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                            <span className="font-bold text-slate-800">
                              {activeOrder.serviceType === "dine-in" 
                                ? `🍽️ Dine-In Table #${activeOrder.details?.tableNumber || "1"}` 
                                : `🥡 Takeaway (${activeOrder.details?.pickupTime || "Immediate"})`}
                            </span>
                            <span>•</span>
                            <span>Ordered: {activeOrder.timestamp}</span>
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">Current Running Total</span>
                          <span className="font-mono text-xl font-extrabold text-emerald-700">
                            ₹{activeOrder.total.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Consolidation Information */}
                      <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>
                            <strong>Single Unified Bill:</strong> Any additional dishes you order from this table/account are automatically added to this bill.
                          </span>
                        </div>
                        {activeOrder.rounds && activeOrder.rounds.length > 1 && (
                          <span className="px-2 py-0.5 bg-emerald-200/80 text-emerald-950 font-bold font-mono text-[10px] rounded-md shrink-0">
                            {activeOrder.rounds.length} Rounds Included
                          </span>
                        )}
                      </div>

                      {/* Rounds & Items Breakdown */}
                      <div className="space-y-3">
                        <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <ChefHat className="h-3.5 w-3.5 text-emerald-600" />
                          Consolidated Items Breakdown
                        </h5>

                        {activeOrder.rounds && activeOrder.rounds.length > 1 ? (
                          <div className="space-y-3">
                            {activeOrder.rounds.map((rnd) => (
                              <div key={rnd.round} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                <div className="flex items-center justify-between text-xs font-bold text-slate-800 border-b border-slate-200 pb-1">
                                  <span className="flex items-center gap-1 text-emerald-800">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                                    Round {rnd.round} {rnd.round > 1 ? "(Add-on)" : "(Initial Order)"}
                                  </span>
                                  <span className="text-[10px] font-normal text-slate-500 font-mono">
                                    {rnd.timestamp}
                                  </span>
                                </div>
                                <div className="space-y-1 text-xs">
                                  {rnd.items.map((it, idx) => (
                                    <div key={idx} className="flex justify-between text-slate-700">
                                      <span>
                                        <strong className="text-slate-900 font-bold">{it.qty}x</strong> {it.name}
                                      </span>
                                      <span className="font-mono text-slate-600">
                                        ₹{((it.price || 0) * (it.qty || 1)).toFixed(2)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                            {consolidateItems(activeOrder.items).map((it, idx) => (
                              <div key={idx} className="flex justify-between items-center text-slate-700">
                                <span className="flex items-center gap-1.5">
                                  <strong className="text-slate-900 font-bold">{it.qty}x</strong> {it.name}
                                  {it.round && it.round > 1 && (
                                    <span className="text-[9px] font-mono font-bold px-1 py-0.2 bg-blue-100 text-blue-800 rounded">
                                      R{it.round}
                                    </span>
                                  )}
                                </span>
                                <span className="font-mono text-slate-700 font-semibold">
                                  ₹{((it.price || 0) * (it.qty || 1)).toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Bill Calculation Summary */}
                        <div className="pt-2 border-t border-slate-200 space-y-1 text-right text-xs text-slate-600">
                          <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span className="font-mono">₹{(activeOrder.subtotal || activeOrder.total).toFixed(2)}</span>
                          </div>
                          {activeOrder.tax !== undefined && activeOrder.tax > 0 && (
                            <div className="flex justify-between">
                              <span>GST Tax ({activeOrder.gstRatePercent ?? 5}%)</span>
                              <span className="font-mono">₹{activeOrder.tax.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex justify-between font-extrabold text-slate-900 pt-1 border-t border-slate-200 text-sm">
                            <span>Consolidated Total</span>
                            <span className="font-mono text-emerald-800">₹{activeOrder.total.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Official GST Tax Invoice Available</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {onOrderMore && (
                            <button
                              type="button"
                              onClick={() => {
                                onOrderMore();
                                onClose();
                              }}
                              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
                            >
                              <Plus className="h-3.5 w-3.5 text-emerald-600" />
                              <span>+ Order More (Same Bill)</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onViewReceipt(activeOrder)}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            <span>View & Print Bill Receipt</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ======================================================== */}
              {/* TAB 2: PAST BILLS & TAX INVOICES                          */}
              {/* ======================================================== */}
              {activeTab === "past_bills" && (
                <div className="space-y-4">
                  {/* Search and Filters */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search bills by order ID or food name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
                      {(["all", "dine-in", "take-away", "paid", "pending"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setFilterType(t)}
                          className={`px-3 py-1.5 text-xs font-bold rounded-xl capitalize transition-all cursor-pointer whitespace-nowrap ${
                            filterType === t
                              ? "bg-slate-900 text-white"
                              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredPastOrders.length === 0 ? (
                    <div className="text-center py-12 px-4 bg-white rounded-2xl border border-slate-200 space-y-2">
                      <ShoppingBag className="h-10 w-10 text-slate-300 mx-auto" />
                      <h4 className="text-sm font-bold text-slate-700">No Orders Found</h4>
                      <p className="text-xs text-slate-400">
                        {searchQuery ? "Try searching with a different term." : "You have not placed any orders matching this filter."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredPastOrders.map((ord) => {
                        const settlement = settlements[ord.id] || (ord.order_number ? settlements[ord.order_number] : undefined);
                        const isSettled = Boolean(
                          settlement ||
                          ord.settled === true ||
                          ord.payment_status === "PAID" ||
                          ord.status === "Delivered" ||
                          ord.paymentMethod === "UPI" ||
                          ord.paymentMethod === "scanner" ||
                          ord.details?.paymentMethod === "scanner" ||
                          (ord.specialNotes && ord.specialNotes.includes("UPI Paid"))
                        );
                        const roundsCount = ord.rounds ? ord.rounds.length : 1;

                        return (
                          <div
                            key={ord.id}
                            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:shadow-md transition space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-emerald-800 text-sm">
                                    #{ord.order_number || ord.id}
                                  </span>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    isSettled
                                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                      : "bg-amber-50 text-amber-800 border-amber-200 animate-pulse"
                                  }`}>
                                    {isSettled ? "✓ Paid & Settled" : "● Payment Pending"}
                                  </span>

                                  {roundsCount > 1 && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                                      {roundsCount} Rounds
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3 text-slate-400" />
                                    {ord.timestamp || ord.created_at || "Recent"}
                                  </span>
                                  <span>•</span>
                                  <span className="font-semibold text-slate-700">
                                    {ord.serviceType === "dine-in" ? `Table ${ord.details?.tableNumber || "1"}` : "Takeaway / Parcel"}
                                  </span>
                                </p>
                              </div>

                              <div className="text-right">
                                <span className="font-mono font-extrabold text-base text-slate-900">
                                  ₹{(settlement?.netPayable || ord.total || 0).toFixed(2)}
                                </span>
                                <p className="text-[10px] text-slate-500">
                                  {isSettled ? (settlement ? `via ${settlement.paymentMethod.toUpperCase()}` : "Settled") : "At Counter"}
                                </p>
                              </div>
                            </div>

                            {/* Items list */}
                            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1 text-xs">
                              {consolidateItems(ord.items).map((it, idx) => (
                                <div key={idx} className="flex justify-between items-center text-slate-700">
                                  <span>
                                    <strong className="text-slate-900 font-bold">{it.qty}x</strong> {it.name}
                                    {it.round && it.round > 1 && (
                                      <span className="ml-1 text-[9px] font-mono px-1 py-0.2 bg-slate-200 rounded text-slate-700">
                                        R{it.round}
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-mono text-slate-600">
                                    ₹{((it.price || 0) * (it.qty || 1)).toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>

                            {/* Actions */}
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                              <span className="text-[11px] text-slate-400">
                                {ord.items.length} items ordered
                              </span>

                              <div className="flex items-center gap-2">
                                {onReorder && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onReorder(ord);
                                      onClose();
                                    }}
                                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>Reorder</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => onViewReceipt(ord)}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                >
                                  <Receipt className="h-3.5 w-3.5" />
                                  <span>View Tax Invoice</span>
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

              {/* ======================================================== */}
              {/* TAB 3: TABLE RESERVATIONS                                */}
              {/* ======================================================== */}
              {activeTab === "reservations" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Your Table Bookings</h4>
                      <p className="text-[11px] text-slate-500">Reserved dining tables for future dining sessions</p>
                    </div>
                    {onOpenBookTable && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenBookTable();
                          onClose();
                        }}
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Reserve a Table</span>
                      </button>
                    )}
                  </div>

                  {myBookings.length === 0 ? (
                    <div className="text-center py-12 px-4 bg-white rounded-2xl border border-slate-200 space-y-2">
                      <Calendar className="h-10 w-10 text-slate-300 mx-auto" />
                      <h4 className="text-sm font-bold text-slate-700">No Table Reservations</h4>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        You have not reserved any dining tables yet. Book a table in advance for family dinners and gatherings!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {myBookings.map((bk) => (
                        <div key={bk.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-slate-900">
                              Table #{bk.tableId || "1"} • {bk.guests} Guests
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              ✓ {bk.status.toUpperCase()}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 flex items-center gap-3">
                            <span>📅 {bk.date}</span>
                            <span>⏰ {bk.timeSlot}</span>
                            <span>👤 {bk.customerName}</span>
                          </div>
                          {bk.specialRequests && (
                            <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg italic">
                              &quot;{bk.specialRequests}&quot;
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ======================================================== */}
              {/* TAB 4: ACCOUNT PROFILE & SETTINGS                         */}
              {/* ======================================================== */}
              {activeTab === "profile" && (
                <div className="space-y-4">
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg">
                          {(effectiveName || "C").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{effectiveName || "Guest Customer"}</h4>
                          <p className="text-xs text-slate-500">{effectivePhone || "No phone linked"}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(!isEditingProfile)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
                      >
                        {isEditingProfile ? "Cancel" : "Edit Profile"}
                      </button>
                    </div>

                    {isEditingProfile ? (
                      <form onSubmit={handleSaveProfile} className="space-y-3 pt-2">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-500"
                            placeholder="Your full name"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Mobile Phone</label>
                          <input
                            type="tel"
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-500"
                            placeholder="10-digit contact number"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Email (Optional)</label>
                          <input
                            type="email"
                            value={editEmail}
                            onChange={(e) => setEditEmail(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-500"
                            placeholder="your.email@example.com"
                          />
                        </div>

                        <div className="pt-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingProfile(false)}
                            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-xs hover:bg-emerald-700"
                          >
                            Save Changes
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-3 text-xs">
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            Account Name
                          </span>
                          <span className="font-bold text-slate-900">{effectiveName || "—"}</span>
                        </div>

                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            Contact Number
                          </span>
                          <span className="font-bold font-mono text-slate-900">{effectivePhone || "—"}</span>
                        </div>

                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            Email Address
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{customerProfile?.email || "Not specified"}</span>
                            {customerProfile?.authProvider === "google" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                                <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 24 24">
                                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
                                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                                </svg>
                                Google Verified
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Award className="h-3.5 w-3.5 text-amber-500" />
                            Dining Tier
                          </span>
                          <span className="font-bold text-amber-700">Gold Diner (Exclusive privileges)</span>
                        </div>
                      </div>
                    )}

                    {onLogout && customerProfile && (
                      <div className="pt-3 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            onLogout();
                            onClose();
                          }}
                          className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign Out of Account</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0 text-xs">
              <span className="text-slate-500 font-medium">
                Dr. N.G.P. Institute Dining • Customer Account & Tax Invoices
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold transition cursor-pointer"
              >
                Close Portal
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
