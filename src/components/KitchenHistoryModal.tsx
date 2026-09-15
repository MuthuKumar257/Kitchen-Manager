import React, { useState, useMemo } from "react";
import { 
  X, 
  ChefHat, 
  Clock, 
  CheckCircle2, 
  Search, 
  Filter, 
  Utensils, 
  FileText,
  Flame,
  Layers,
  ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PlacedOrder } from "./EditOrderModal";

interface KitchenHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PlacedOrder[];
  onUpdateStatus?: (orderId: string, status: PlacedOrder["status"]) => void;
}

export default function KitchenHistoryModal({
  isOpen,
  onClose,
  orders,
  onUpdateStatus
}: KitchenHistoryModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    return orders.filter(ord => {
      // Draft walk-in bills only show to kitchen once cashier clicks Place Order
      if (ord.status === "draft" || ord.status === "created") {
        return false;
      }
      const matchesSearch = !searchTerm.trim() ||
        ord.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (ord.details?.tableNumber && ord.details.tableNumber.includes(searchTerm)) ||
        (ord.items || []).some(it => it.name.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = statusFilter === "all" || ord.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto" id="kitchen-history-modal">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#30312e]/40 backdrop-blur-xs"
        />

        <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            className="relative transform overflow-hidden rounded-3xl bg-[#faf9f6] text-[#1b1c19] text-left shadow-2xl transition-all w-full max-w-3xl border border-[#e4e2dd] flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#e4e2dd] px-6 py-4 bg-[#faf9f6] shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#346645] text-white flex items-center justify-center font-bold shadow-xs">
                  <ChefHat className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1b1c19] tracking-tight">
                    Kitchen Order Ticket (KOT) History &amp; Log
                  </h3>
                  <p className="text-xs text-[#56423c] mt-0.5">
                    Real-time prep tracker, order transitions, and completed orders archive
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#eae8e3] flex items-center justify-center text-[#1b1c19] hover:bg-[#e4e2dd] transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Filter Bar */}
            <div className="p-4 bg-[#f5f3ee] border-b border-[#e4e2dd] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="relative flex-1 max-w-xs">
                <Search className="h-3.5 w-3.5 text-[#56423c] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search KOT # or table..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#e4e2dd] rounded-xl text-xs text-[#1b1c19] placeholder-[#8a726a] outline-none focus:border-[#e05a47]"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-[#e4e2dd] rounded-xl text-xs text-[#1b1c19] outline-none focus:border-[#e05a47]"
                >
                  <option value="all">All Kitchen Statuses</option>
                  <option value="Being Prepared">Being Prepared</option>
                  <option value="Order Ready">Order Ready</option>
                  <option value="Delivered">Delivered / Completed</option>
                </select>
              </div>
            </div>

            {/* Orders List */}
            <div className="p-6 overflow-y-auto flex-1 space-y-3 bg-[#faf9f6]">
              {filtered.length === 0 ? (
                <div className="text-center py-12 text-[#8a726a] text-xs">
                  No kitchen orders match the criteria.
                </div>
              ) : (
                filtered.map((order) => {
                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-2xl border border-[#e4e2dd] p-4 space-y-2.5 hover:border-[#e05a47]/40 transition shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#e05a47]">#{order.id}</span>
                          <span className="text-xs text-[#56423c] font-medium">
                            {order.serviceType === "dine-in" ? `Table ${order.details?.tableNumber || "1"}` : "Takeaway"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#56423c] flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[#8a726a]" />
                            {order.timestamp || "Recent"}
                          </span>
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            order.status === "Delivered"
                              ? "bg-[#b9efc5] text-[#00210e] border-[#346645]/30"
                              : order.status === "Order Ready"
                              ? "bg-[#ffdcc1] text-[#885200] border-[#e4e2dd]"
                              : "bg-[#ffddbb] text-[#603900] border-[#e4e2dd]"
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>

                      {/* Items */}
                      <div className="bg-[#f5f3ee] rounded-xl p-3 space-y-1.5 border border-[#e4e2dd]/60">
                        {(order.items || []).map((it, idx) => (
                          <div key={idx} className="flex items-center justify-between text-[#1b1c19]">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-[#346645] text-white font-mono font-bold text-xs shadow-2xs">
                                {it.qty || 1}x Qty
                              </span>
                              <span className="font-bold text-xs text-[#1b1c19]">{it.name}</span>
                            </div>
                            <span className="text-[11px] font-mono text-[#8a726a]">₹{((it.price || 0) * (it.qty || 1)).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Progression Controls */}
                      {onUpdateStatus && order.status !== "Delivered" && (
                        <div className="flex items-center justify-end gap-2 pt-1">
                          {order.status === "Being Prepared" && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(order.id, "Order Ready")}
                              className="px-3.5 py-1.5 bg-[#e05a47] hover:bg-[#c94a38] text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer active:scale-95"
                            >
                              Mark Ready to Serve ✓
                            </button>
                          )}
                          {order.status === "Order Ready" && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(order.id, "Delivered")}
                              className="px-3.5 py-1.5 bg-[#346645] hover:bg-[#285036] text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer active:scale-95"
                            >
                              Mark Served / Completed ✓
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-[#f5f3ee] border-t border-[#e4e2dd] flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-[#eae8e3] hover:bg-[#e4e2dd] text-[#1b1c19] rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
