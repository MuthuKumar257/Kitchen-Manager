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
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
        />

        <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            className="relative transform overflow-hidden rounded-2xl bg-slate-900 text-slate-100 text-left shadow-2xl transition-all w-full max-w-3xl border border-slate-800 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 bg-slate-950 shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <ChefHat className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">
                    Kitchen Order Ticket (KOT) History & Log
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Real-time prep tracker, order transitions, and completed orders archive
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Filter Bar */}
            <div className="p-4 bg-slate-950/50 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="relative flex-1 max-w-xs">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search KOT # or table..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-emerald-500"
                >
                  <option value="all">All Kitchen Statuses</option>
                  <option value="Being Prepared">Being Prepared</option>
                  <option value="Order Ready">Order Ready</option>
                  <option value="Delivered">Delivered / Completed</option>
                </select>
              </div>
            </div>

            {/* Orders List */}
            <div className="p-6 overflow-y-auto flex-1 space-y-3">
              {filtered.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  No kitchen orders match the criteria.
                </div>
              ) : (
                filtered.map((order) => {
                  return (
                    <div
                      key={order.id}
                      className="bg-slate-950/80 rounded-xl border border-slate-800/80 p-4 space-y-2.5 hover:border-slate-700 transition"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-emerald-400">#{order.id}</span>
                          <span className="text-xs text-slate-400">
                            {order.serviceType === "dine-in" ? `Table ${order.details?.tableNumber || "1"}` : "Takeaway"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {order.timestamp || "Recent"}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            order.status === "Delivered"
                              ? "bg-emerald-950 text-emerald-400 border-emerald-800"
                              : order.status === "Order Ready"
                              ? "bg-blue-950 text-blue-400 border-blue-800"
                              : "bg-amber-950 text-amber-400 border-amber-800"
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>

                      {/* Items */}
                      <div className="bg-slate-900 rounded-lg p-2.5 space-y-1 text-xs">
                        {(order.items || []).map((it, idx) => (
                          <div key={idx} className="flex justify-between text-slate-300 font-medium">
                            <span><strong className="text-emerald-400 font-bold">{it.qty || 1}x</strong> {it.name}</span>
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
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition"
                            >
                              Mark Ready to Serve ✓
                            </button>
                          )}
                          {order.status === "Order Ready" && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(order.id, "Delivered")}
                              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition"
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
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition"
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
