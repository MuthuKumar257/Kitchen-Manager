import React, { useState, useEffect, useMemo } from "react";
import { 
  Users, 
  Clock, 
  Receipt, 
  Plus, 
  CheckCircle, 
  AlertCircle, 
  Coffee, 
  Search, 
  RefreshCw, 
  History, 
  X, 
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import { RestaurantTable } from "../types";
import { PlacedOrder } from "./EditOrderModal";
import { SettlementRecord } from "./CashierPosModal";

interface TableManagementViewProps {
  tables: RestaurantTable[];
  orders: PlacedOrder[];
  settlements: Record<string, SettlementRecord>;
  onSelectTableForBilling?: (tableNumber: string, activeOrder?: PlacedOrder) => void;
  onViewBillReceipt?: (order: PlacedOrder) => void;
  onUpdateTableStatus?: (tableId: string, status: RestaurantTable["status"]) => void;
}

export default function TableManagementView({
  tables,
  orders,
  settlements,
  onSelectTableForBilling,
  onViewBillReceipt,
  onUpdateTableStatus
}: TableManagementViewProps) {
  const [selectedSection, setSelectedSection] = useState<string>("All");
  const [searchTable, setSearchTable] = useState<string>("");
  const [historyModalTable, setHistoryModalTable] = useState<RestaurantTable | null>(null);

  // Group tables by section
  const sections = useMemo(() => {
    const s = new Set<string>();
    tables.forEach(t => {
      const sec = t.area || t.section;
      if (sec) s.add(sec);
    });
    return ["All", ...Array.from(s)];
  }, [tables]);

  // Match active order for each table
  const tableOrderMap = useMemo(() => {
    const map: Record<string, { activeOrder?: PlacedOrder; allOrders: PlacedOrder[] }> = {};
    
    tables.forEach(t => {
      const tableOrders = orders.filter(o => 
        o.serviceType === "dine-in" && 
        (o.details?.tableNumber === t.table_number || o.details?.tableNumber === t.id)
      );

      // Find currently active unpaid / non-delivered order
      const active = tableOrders.find(o => !settlements[o.id] && o.status !== "Delivered");
      map[t.table_number] = {
        activeOrder: active,
        allOrders: tableOrders
      };
    });

    return map;
  }, [tables, orders, settlements]);

  // Filtered tables
  const filteredTables = useMemo(() => {
    return tables.filter(t => {
      const tableSec = t.area || t.section || "Main Hall";
      const matchesSection = selectedSection === "All" || tableSec === selectedSection;
      const matchesSearch = !searchTable.trim() || 
        t.table_number.includes(searchTable) || 
        (t.name && t.name.toLowerCase().includes(searchTable.toLowerCase())) ||
        tableSec.toLowerCase().includes(searchTable.toLowerCase());
      return matchesSection && matchesSearch;
    });
  }, [tables, selectedSection, searchTable]);

  // Summary counts
  const totalTables = tables.length;
  const occupiedTables = tables.filter(t => {
    const mapping = tableOrderMap[t.table_number];
    return t.status.toLowerCase() === "occupied" || !!mapping?.activeOrder;
  }).length;
  const availableTables = totalTables - occupiedTables;

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden" id="table-management-view">
      {/* Header & Controls */}
      <div className="p-4 bg-slate-950/80 border-b border-slate-800 space-y-3 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Coffee className="h-5 w-5 text-emerald-400" />
              Restaurant Floor & Table Live Management
            </h3>
            <p className="text-xs text-slate-400">
              Live floorplan status, active dining orders, customer occupancy, and table history
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-2 text-xs">
            <div className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl">
              <span className="text-slate-400">Total:</span> <strong className="text-white font-mono">{totalTables}</strong>
            </div>
            <div className="px-3 py-1.5 bg-emerald-950/60 border border-emerald-800/60 rounded-xl text-emerald-300">
              <span>Available:</span> <strong className="font-mono">{availableTables}</strong>
            </div>
            <div className="px-3 py-1.5 bg-rose-950/60 border border-rose-800/60 rounded-xl text-rose-300">
              <span>Occupied:</span> <strong className="font-mono">{occupiedTables}</strong>
            </div>
          </div>
        </div>

        {/* Section Filters & Search */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Section Chips */}
          <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800 overflow-x-auto">
            {sections.map((sec) => (
              <button
                key={sec}
                onClick={() => setSelectedSection(sec)}
                className={`px-3 py-1 rounded-md text-xs font-bold transition whitespace-nowrap ${
                  selectedSection === sec
                    ? "bg-emerald-500 text-slate-950 shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="relative ml-auto max-w-xs w-full">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTable}
              onChange={(e) => setSearchTable(e.target.value)}
              placeholder="Search table # or hall..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Grid of Tables */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredTables.map((table) => {
            const mapping = tableOrderMap[table.table_number] || { allOrders: [] };
            const activeOrder = mapping.activeOrder;
            const isOccupied = table.status.toLowerCase() === "occupied" || !!activeOrder;
            const isReserved = table.status.toLowerCase() === "reserved";
            
            let statusColor = "border-emerald-800/80 bg-emerald-950/20";
            let statusBadge = "bg-emerald-950 text-emerald-400 border-emerald-800";
            let statusLabel = "Available";

            if (isOccupied) {
              statusColor = "border-rose-800/80 bg-rose-950/30";
              statusBadge = "bg-rose-950 text-rose-300 border-rose-800 animate-pulse";
              statusLabel = "Occupied / Dining";
            } else if (isReserved) {
              statusColor = "border-amber-800/80 bg-amber-950/20";
              statusBadge = "bg-amber-950 text-amber-300 border-amber-800";
              statusLabel = "Reserved";
            }

            return (
              <div
                key={table.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between transition-all hover:scale-[1.01] shadow-sm ${statusColor}`}
                id={`table-card-${table.table_number}`}
              >
                {/* Top Row */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black text-white font-mono">
                          Table {table.table_number}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge}`}>
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        {table.name || table.area || table.section || "Dining Hall"} • {table.capacity || 4} Seater
                      </p>
                    </div>
                  </div>

                  {/* Active Order Details */}
                  {activeOrder ? (
                    <div className="mt-3 p-2.5 bg-slate-950/80 rounded-xl border border-slate-800 text-xs space-y-1.5">
                      <div className="flex items-center justify-between text-slate-300 font-medium">
                        <span className="text-emerald-400 font-bold font-mono">#{activeOrder.id}</span>
                        <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 font-bold">
                          {activeOrder.status}
                        </span>
                      </div>
                      <p className="text-slate-300 font-medium line-clamp-1">
                        {activeOrder.items.map(it => `${it.qty}x ${it.name}`).join(", ")}
                      </p>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 font-mono text-slate-200">
                        <span className="text-[11px] text-slate-400">Running Total:</span>
                        <strong className="text-emerald-400 font-bold">₹{Number(activeOrder.total).toFixed(2)}</strong>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 p-3 bg-slate-950/40 rounded-xl border border-slate-800/50 text-center">
                      <p className="text-xs text-slate-500">Ready for walk-in guests or reservations</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setHistoryModalTable(table)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer"
                    title="View Table Order History"
                  >
                    <History className="h-3.5 w-3.5 text-slate-400" />
                    <span>History</span>
                  </button>

                  {activeOrder && onSelectTableForBilling && (
                    <button
                      type="button"
                      onClick={() => onSelectTableForBilling(table.table_number, activeOrder)}
                      className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      <span>Settle Bill</span>
                    </button>
                  )}

                  {!activeOrder && onSelectTableForBilling && (
                    <button
                      type="button"
                      onClick={() => onSelectTableForBilling(table.table_number)}
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-lg text-xs flex items-center gap-1 transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Take Order</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Table Order History Modal */}
      {historyModalTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] shadow-2xl">
            <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-white flex items-center gap-2">
                  <History className="h-4 w-4 text-emerald-400" />
                  Table {historyModalTable.table_number} Order History
                </h4>
                <p className="text-xs text-slate-400">
                  {historyModalTable.name || historyModalTable.section} • Past dining sessions and invoices
                </p>
              </div>
              <button
                onClick={() => setHistoryModalTable(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-3">
              {tableOrderMap[historyModalTable.table_number]?.allOrders.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  No orders recorded for this table yet.
                </div>
              ) : (
                tableOrderMap[historyModalTable.table_number]?.allOrders.map((ord) => {
                  const set = settlements[ord.id];
                  const isSettled = !!set || ord.status === "Delivered";

                  return (
                    <div key={ord.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-emerald-400">#{ord.id}</span>
                        <span className="text-slate-400">{ord.timestamp || ord.created_at || "Recent"}</span>
                      </div>
                      <p className="text-slate-300 font-medium">
                        {ord.items.map(it => `${it.qty}x ${it.name}`).join(", ")}
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isSettled ? "bg-emerald-950 text-emerald-400 border border-emerald-800" : "bg-amber-950 text-amber-400 border border-amber-800"
                        }`}>
                          {isSettled ? "SETTLED / PAID" : ord.status}
                        </span>
                        <div className="flex items-center gap-2">
                          <strong className="font-mono text-white text-sm">₹{Number(set?.netPayable || ord.total).toFixed(2)}</strong>
                          {onViewBillReceipt && (
                            <button
                              type="button"
                              onClick={() => {
                                setHistoryModalTable(null);
                                onViewBillReceipt(ord);
                              }}
                              className="px-2 py-1 bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 rounded text-[11px] font-bold transition"
                            >
                              Receipt
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setHistoryModalTable(null)}
                className="px-4 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
