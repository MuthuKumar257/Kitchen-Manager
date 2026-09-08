import { MenuItem, PlacedOrder, SettlementRecord } from "../types";
import { ChefHat, ShoppingBag, AlertCircle, TrendingUp, DollarSign, Clock, Utensils } from "lucide-react";
import { motion } from "motion/react";

interface StatsDashboardProps {
  items: MenuItem[];
  orders?: PlacedOrder[];
  settlements?: Record<string, SettlementRecord>;
  isManager?: boolean;
  onOpenAnalytics?: () => void;
}

export default function StatsDashboard({ 
  items, 
  orders = [], 
  settlements = {}, 
  isManager = false,
  onOpenAnalytics 
}: StatsDashboardProps) {
  const totalItems = items.length;
  const availableItems = items.filter(i => i.isAvailable && i.stockQuantity > 0).length;
  const outOfStockItems = items.filter(i => !i.isAvailable || i.stockQuantity === 0).length;
  const activeOrdersInPrep = orders.filter(o => o.status !== "Delivered").length;

  // Calculate gross revenue (only computed if manager is viewing)
  let grossRevenue = 0;
  let netCashFlow = 0;
  if (isManager) {
    orders.forEach(ord => {
      const st = settlements[ord.id];
      if (st) {
        grossRevenue += st.subtotal || ord.subtotal || ord.total;
        netCashFlow += st.netPayable || ord.total;
      } else {
        grossRevenue += ord.subtotal || ord.total;
        netCashFlow += ord.total;
      }
    });
  }

  const stats = [
    {
      label: "Total Dishes",
      value: totalItems,
      icon: ChefHat,
      color: "bg-blue-50 text-blue-600 border-blue-100",
      description: "Dishes registered on menu"
    },
    {
      label: "Active & Available",
      value: availableItems,
      icon: ShoppingBag,
      color: "bg-emerald-50 text-emerald-600 border-emerald-100",
      description: "Ready to serve customers"
    },
    {
      label: "Sold Out / Low Stock",
      value: outOfStockItems,
      icon: AlertCircle,
      color: outOfStockItems > 0 ? "bg-amber-50 text-amber-600 border-amber-100" : "bg-slate-50 text-slate-400 border-slate-100",
      description: "Needs attention or prep"
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            className={`p-4 rounded-xl border bg-white shadow-xs flex flex-col justify-between`}
            id={`stat-card-${index}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {stat.label}
              </span>
              <div className={`p-2 rounded-lg ${stat.color} border`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-slate-900 tracking-tight">
                {stat.value}
              </div>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">
                {stat.description}
              </p>
            </div>
          </motion.div>
        );
      })}

      {/* 4th Card: Manager Cash Flow (ONLY FOR MANAGER) vs. Kitchen Active Prep Queue (FOR KITCHEN) */}
      {isManager ? (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          onClick={onOpenAnalytics}
          className="p-4 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-white shadow-xs flex flex-col justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all group"
          id="stat-card-cash-flow-analytics"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
              Manager Cash Flow & Analytics
            </span>
            <div className="p-2 rounded-lg bg-emerald-500 text-white shadow-xs group-hover:scale-105 transition-transform">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-emerald-900 tracking-tight">
              ₹{netCashFlow.toFixed(2)}
            </div>
            <div className="flex items-center justify-between text-[10px] text-emerald-700 font-bold mt-1">
              <span>{orders.length} orders settled/logged</span>
              <span className="text-emerald-800 underline group-hover:text-emerald-950 font-extrabold flex items-center gap-0.5">
                Open Executive Module &rarr;
              </span>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs flex flex-col justify-between"
          id="stat-card-kitchen-queue"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-amber-500" />
              Orders in Prep Queue
            </span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
              <Utensils className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-slate-900 tracking-tight">
              {activeOrdersInPrep}
            </div>
            <p className="text-[10px] text-slate-400 mt-1 font-medium">
              {activeOrdersInPrep === 0 ? "All kitchen orders completed" : "Active tickets awaiting fulfillment"}
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

