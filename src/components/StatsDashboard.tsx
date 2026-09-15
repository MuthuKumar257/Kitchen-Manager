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
      color: "bg-[#f5f3ee] text-[#56423c] border-[#e4e2dd]",
      description: "Dishes registered on menu"
    },
    {
      label: "Active & Available",
      value: availableItems,
      icon: ShoppingBag,
      color: "bg-[#b9efc5]/40 text-[#346645] border-[#346645]/20",
      description: "Ready to serve customers"
    },
    {
      label: "Sold Out / Low Stock",
      value: outOfStockItems,
      icon: AlertCircle,
      color: outOfStockItems > 0 ? "bg-[#ffdad6]/60 text-[#ba1a1a] border-[#ba1a1a]/20" : "bg-[#f5f3ee] text-[#8a726a] border-[#e4e2dd]",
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
            className={`p-4 rounded-2xl border border-[#e4e2dd] bg-white shadow-xs flex flex-col justify-between`}
            id={`stat-card-${index}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#56423c]">
                {stat.label}
              </span>
              <div className={`p-2 rounded-xl ${stat.color} border`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[#1b1c19] tracking-tight">
                {stat.value}
              </div>
              <p className="text-[10px] text-[#8a726a] mt-1 font-medium">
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
          className="p-4 rounded-2xl border border-[#346645]/30 bg-gradient-to-br from-[#346645]/10 via-[#346645]/5 to-white shadow-xs flex flex-col justify-between cursor-pointer hover:border-[#346645] hover:shadow-md transition-all group"
          id="stat-card-cash-flow-analytics"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#346645] flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-[#346645]" />
              Manager Cash Flow &amp; Analytics
            </span>
            <div className="p-2 rounded-xl bg-[#346645] text-white shadow-xs group-hover:scale-105 transition-transform">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-[#1b1c19] tracking-tight">
              ₹{netCashFlow.toFixed(2)}
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#346645] font-bold mt-1">
              <span>{orders.length} orders settled/logged</span>
              <span className="underline group-hover:text-[#1b1c19] font-extrabold flex items-center gap-0.5">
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
          className="p-4 rounded-2xl border border-[#e4e2dd] bg-white shadow-xs flex flex-col justify-between"
          id="stat-card-kitchen-queue"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#56423c] flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[#e05a47]" />
              Orders in Prep Queue
            </span>
            <div className="p-2 rounded-xl bg-[#ffddbb]/60 text-[#885200] border border-[#e4e2dd]">
              <Utensils className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-[#1b1c19] tracking-tight">
              {activeOrdersInPrep}
            </div>
            <p className="text-[10px] text-[#8a726a] mt-1 font-medium">
              {activeOrdersInPrep === 0 ? "All kitchen orders completed" : "Active tickets awaiting fulfillment"}
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

