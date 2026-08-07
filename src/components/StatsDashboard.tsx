import { MenuItem } from "../types";
import { ChefHat, ShoppingBag, AlertCircle } from "lucide-react";
import { motion } from "motion/react";

interface StatsDashboardProps {
  items: MenuItem[];
}

export default function StatsDashboard({ items }: StatsDashboardProps) {
  const totalItems = items.length;
  const availableItems = items.filter(i => i.isAvailable && i.stockQuantity > 0).length;
  const outOfStockItems = items.filter(i => !i.isAvailable || i.stockQuantity === 0).length;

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
      label: "Sold Out / Warning",
      value: outOfStockItems,
      icon: AlertCircle,
      color: outOfStockItems > 0 ? "bg-amber-50 text-amber-600 border-amber-100" : "bg-slate-50 text-slate-400 border-slate-100",
      description: "Needs attention or prep"
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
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
    </div>
  );
}
