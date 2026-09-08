import React, { useState, useEffect, useMemo } from "react";
import { 
  Search, 
  Calendar, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Receipt, 
  CreditCard, 
  Banknote, 
  Smartphone, 
  Clock, 
  User, 
  Utensils, 
  RefreshCw,
  Eye,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { PlacedOrder } from "./EditOrderModal";
import { SettlementRecord } from "./CashierPosModal";

interface CashierOrderHistoryProps {
  orders: PlacedOrder[];
  settlements: Record<string, SettlementRecord>;
  onViewBill: (order: PlacedOrder) => void;
}

export default function CashierOrderHistory({
  orders,
  settlements,
  onViewBill
}: CashierOrderHistoryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState<"today" | "yesterday" | "week" | "month" | "all">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(8);
  const [isLoading, setIsLoading] = useState(false);

  // Combine and sort orders
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const settlement = settlements[order.id];
      const isSettled = !!settlement || order.status === "Delivered";
      
      // Search filter
      const matchesSearch = !searchTerm.trim() || 
        order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.details?.customerName && order.details.customerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (order.details?.tableNumber && order.details.tableNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (order.items || []).some(it => it.name.toLowerCase().includes(searchTerm.toLowerCase()));

      // Status filter
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;

      // Payment filter
      let matchesPayment = true;
      if (paymentFilter === "settled") {
        matchesPayment = isSettled;
      } else if (paymentFilter === "pending") {
        matchesPayment = !isSettled;
      } else if (paymentFilter === "cash") {
        matchesPayment = settlement?.paymentMethod === "cash";
      } else if (paymentFilter === "card") {
        matchesPayment = settlement?.paymentMethod === "card";
      } else if (paymentFilter === "upi") {
        matchesPayment = settlement?.paymentMethod === "upi" || order.paymentMethod === "scanner";
      }

      // Service type filter
      const matchesService = serviceFilter === "all" || order.serviceType === serviceFilter;

      // Date filtering
      let matchesDate = true;
      if (dateFilter !== "all") {
        const orderDate = new Date(order.created_at || order.timestamp || Date.now());
        const now = new Date();
        if (dateFilter === "today") {
          matchesDate = orderDate.toDateString() === now.toDateString();
        } else if (dateFilter === "yesterday") {
          const yesterday = new Date();
          yesterday.setDate(now.getDate() - 1);
          matchesDate = orderDate.toDateString() === yesterday.toDateString();
        } else if (dateFilter === "week") {
          const weekAgo = new Date();
          weekAgo.setDate(now.getDate() - 7);
          matchesDate = orderDate >= weekAgo;
        } else if (dateFilter === "month") {
          const monthAgo = new Date();
          monthAgo.setDate(now.getDate() - 30);
          matchesDate = orderDate >= monthAgo;
        }
      }

      return matchesSearch && matchesStatus && matchesPayment && matchesService && matchesDate;
    });
  }, [orders, settlements, searchTerm, dateFilter, statusFilter, paymentFilter, serviceFilter]);

  // Paginated records
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / itemsPerPage));
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredOrders.slice(start, start + itemsPerPage);
  }, [filteredOrders, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, dateFilter, statusFilter, paymentFilter, serviceFilter, itemsPerPage]);

  // Aggregate stats
  const totalRevenue = useMemo(() => {
    return filteredOrders.reduce((sum, ord) => {
      const settlement = settlements[ord.id];
      return sum + (settlement?.netPayable || ord.total || 0);
    }, 0);
  }, [filteredOrders, settlements]);

  const settledCount = useMemo(() => {
    return filteredOrders.filter(ord => !!settlements[ord.id] || ord.status === "Delivered").length;
  }, [filteredOrders, settlements]);

  const pendingCount = filteredOrders.length - settledCount;

  // Export to CSV
  const handleExportCsv = () => {
    const headers = ["Order ID", "Date/Time", "Service", "Table", "Customer", "Items", "Subtotal", "Discount", "GST", "Total", "Status", "Payment Method"];
    const rows = filteredOrders.map(ord => {
      const set = settlements[ord.id];
      const itemsList = ord.items.map(it => `${it.qty}x ${it.name}`).join("; ");
      return [
        ord.id,
        ord.timestamp || ord.created_at || "",
        ord.serviceType,
        ord.details?.tableNumber || "N/A",
        ord.details?.customerName || "Walk-In",
        `"${itemsList}"`,
        set?.subtotal || ord.total,
        set?.discountAmount || ord.discountAmount || 0,
        set ? ((set.cgst || 0) + (set.sgst || 0)).toFixed(2) : "0.00",
        set?.netPayable || ord.total,
        ord.status,
        set?.paymentMethod ? set.paymentMethod.toUpperCase() : "PENDING"
      ].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Order_History_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden" id="cashier-order-history-view">
      {/* Top Filter Bar */}
      <div className="p-4 bg-slate-950/80 border-b border-slate-800 space-y-3 shrink-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              id="history-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Order ID, Table, Customer, or Dish..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* KPI Summary badges */}
          <div className="flex items-center gap-2 overflow-x-auto text-xs">
            <div className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center gap-1.5">
              <span className="text-slate-400">Total Orders:</span>
              <strong className="text-white font-mono">{filteredOrders.length}</strong>
            </div>
            <div className="px-3 py-1.5 bg-emerald-950/50 border border-emerald-800/60 rounded-xl flex items-center gap-1.5">
              <span className="text-emerald-400">Total Settled:</span>
              <strong className="text-emerald-300 font-mono">₹{totalRevenue.toFixed(2)}</strong>
            </div>
            <div className="px-3 py-1.5 bg-amber-950/50 border border-amber-800/60 rounded-xl flex items-center gap-1.5">
              <span className="text-amber-400">Pending:</span>
              <strong className="text-amber-300 font-mono">{pendingCount}</strong>
            </div>
            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0"
              title="Download CSV Audit Report"
            >
              <Download className="h-3.5 w-3.5 text-emerald-400" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Second Filter Row: Date presets & Dropdowns */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Date range presets */}
          <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800">
            {(["all", "today", "yesterday", "week", "month"] as const).map((period) => (
              <button
                key={period}
                onClick={() => setDateFilter(period)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase transition ${
                  dateFilter === period
                    ? "bg-emerald-500 text-slate-950 shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {period}
              </button>
            ))}
          </div>

          {/* Payment filter */}
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 outline-none focus:border-emerald-500"
          >
            <option value="all">All Payment Statuses</option>
            <option value="settled">Settled Bills Only</option>
            <option value="pending">Pending Settlement Only</option>
            <option value="cash">Cash Settled</option>
            <option value="card">Card Settled</option>
            <option value="upi">UPI / Online Settled</option>
          </select>

          {/* Order Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 outline-none focus:border-emerald-500"
          >
            <option value="all">All Kitchen Statuses</option>
            <option value="Order Placed">Order Placed</option>
            <option value="Order Confirmed">Order Confirmed</option>
            <option value="Being Prepared">Being Prepared</option>
            <option value="Order Ready">Order Ready</option>
            <option value="Delivered">Delivered / Settled</option>
            <option value="Completed">Completed</option>
          </select>

          {/* Service filter */}
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 outline-none focus:border-emerald-500"
          >
            <option value="all">All Dining Types</option>
            <option value="dine-in">Dine-In (Table)</option>
            <option value="take-away">Takeaway / Parcel</option>
          </select>

          <span className="text-[11px] text-slate-500 ml-auto">
            Showing {paginatedOrders.length} of {filteredOrders.length} records
          </span>
        </div>
      </div>

      {/* Orders Table Container */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredOrders.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-slate-950/40 rounded-2xl border border-slate-800/80">
            <Receipt className="h-10 w-10 text-slate-600 mb-2" />
            <h4 className="text-sm font-bold text-slate-300">No Orders Match the Selected Filters</h4>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              Try adjusting the date range, search keyword, or status filters to view previous orders.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Time & Service</th>
                  <th className="p-3">Table / Guest</th>
                  <th className="p-3">Dishes & Quantity</th>
                  <th className="p-3 text-right">Bill Total</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Payment</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900/60 font-sans">
                {paginatedOrders.map((order) => {
                  const settlement = settlements[order.id];
                  const isSettled = !!settlement || order.status === "Delivered";
                  const totalItemsCount = (order.items || []).reduce((s, it) => s + (it.qty || 1), 0);

                  return (
                    <tr key={order.id} className="hover:bg-slate-800/50 transition-colors">
                      {/* ID */}
                      <td className="p-3 font-mono font-bold text-emerald-400">
                        #{order.id}
                      </td>

                      {/* Time & Service */}
                      <td className="p-3">
                        <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                          <Clock className="h-3 w-3 text-slate-500" />
                          <span>{order.timestamp || order.created_at || "Recent"}</span>
                        </div>
                        <span className={`inline-block mt-0.5 text-[9px] font-bold uppercase px-1.5 py-0.2 rounded ${
                          order.serviceType === "dine-in" 
                            ? "bg-blue-950 text-blue-400 border border-blue-800" 
                            : "bg-purple-950 text-purple-400 border border-purple-800"
                        }`}>
                          {order.serviceType}
                        </span>
                      </td>

                      {/* Table / Customer */}
                      <td className="p-3">
                        <div className="font-semibold text-slate-200">
                          {order.serviceType === "dine-in" && order.details?.tableNumber ? (
                            <span className="text-emerald-400">Table {order.details.tableNumber}</span>
                          ) : (
                            <span className="text-purple-400">Takeaway</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1">
                          <User className="h-3 w-3 text-slate-500" />
                          <span>{order.details?.customerName || "Walk-In Guest"}</span>
                        </div>
                      </td>

                      {/* Items */}
                      <td className="p-3 max-w-xs">
                        <p className="text-slate-300 font-medium line-clamp-1">
                          {(order.items || []).map(it => `${it.qty || 1}x ${it.name}`).join(", ")}
                        </p>
                        <span className="text-[10px] text-slate-500">
                          {totalItemsCount} items total
                        </span>
                      </td>

                      {/* Total */}
                      <td className="p-3 text-right font-mono font-bold text-slate-100">
                        ₹{(settlement?.netPayable || order.total || 0).toFixed(2)}
                      </td>

                      {/* Kitchen Status */}
                      <td className="p-3 text-center">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          order.status === "Delivered" || order.status === "Completed"
                            ? "bg-emerald-950 text-emerald-400 border-emerald-800"
                            : order.status === "Order Ready"
                            ? "bg-blue-950 text-blue-400 border-blue-800"
                            : "bg-amber-950 text-amber-400 border-amber-800"
                        }`}>
                          {order.status}
                        </span>
                      </td>

                      {/* Payment Status */}
                      <td className="p-3 text-center">
                        {isSettled ? (
                          <div className="inline-flex flex-col items-center">
                            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              {settlement?.paymentMethod ? settlement.paymentMethod.toUpperCase() : "PAID"}
                            </span>
                            {settlement?.settledAt && (
                              <span className="text-[9px] text-slate-500 mt-0.5">{settlement.settledAt}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-400 bg-amber-950/70 border border-amber-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <AlertCircle className="h-2.5 w-2.5" />
                            PENDING
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => onViewBill(order)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-emerald-600 hover:text-slate-950 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 ml-auto transition cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="p-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between shrink-0 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">Rows per page:</span>
          <select
            value={itemsPerPage}
            onChange={(e) => setItemsPerPage(Number(e.target.value))}
            className="px-2 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 outline-none"
          >
            <option value={5}>5</option>
            <option value={8}>8</option>
            <option value={15}>15</option>
            <option value={25}>25</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-medium">
            Page <strong className="text-white">{currentPage}</strong> of <strong className="text-white">{totalPages}</strong>
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg text-slate-300"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg text-slate-300"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
