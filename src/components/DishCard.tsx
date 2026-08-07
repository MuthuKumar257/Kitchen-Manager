import { MenuItem } from "../types";
import { Trash2, Edit3, AlertTriangle, Layers, Flame, EyeOff } from "lucide-react";
import { motion } from "motion/react";

interface DishCardProps {
  key?: string;
  item: MenuItem;
  isKitchen?: boolean;
  isAdmin?: boolean;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: string) => void;
  onToggleAvailability: (item: MenuItem) => void;
  onAddToTray?: (item: MenuItem) => void;
  onRemoveFromTray?: (item: MenuItem) => void;
  trayQuantity?: number;
}

export default function DishCard({
  item,
  isKitchen,
  isAdmin,
  onEdit,
  onDelete,
  onToggleAvailability,
  onAddToTray,
  onRemoveFromTray,
  trayQuantity = 0
}: DishCardProps) {
  const isKitchenMode = isKitchen ?? isAdmin ?? false;
  // Determine stock styling
  const isOutOfStock = item.stockQuantity === 0;
  const isLowStock = item.stockQuantity > 0 && item.stockQuantity <= 5;
  
  let stockBadgeColor = "bg-emerald-50 text-emerald-700 border-emerald-100";
  let stockLabel = `${item.stockQuantity} in stock`;
  
  if (isOutOfStock) {
    stockBadgeColor = "bg-rose-50 text-rose-700 border-rose-100";
    stockLabel = "Sold Out";
  } else if (isLowStock) {
    stockBadgeColor = "bg-amber-50 text-amber-700 border-amber-100";
    stockLabel = `Low Stock (${item.stockQuantity})`;
  }

  // Fallback image presets by category
  const getFallbackImage = (cat: string) => {
    const term = cat.toLowerCase();
    if (term.includes("drink")) return "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=60";
    if (term.includes("dessert")) return "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=500&auto=format&fit=crop&q=60";
    if (term.includes("side")) return "https://images.unsplash.com/photo-1534080391025-09795d197360?w=500&auto=format&fit=crop&q=60";
    return "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60";
  };

  const currentImage = item.imageUrl && item.imageUrl.startsWith("http") 
    ? item.imageUrl 
    : getFallbackImage(item.category);

  const isCustomerDisabled = !item.isAvailable || isOutOfStock;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.25 }}
      className={`relative bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between ${
        !item.isAvailable ? "opacity-75" : ""
      }`}
      id={`dish-card-${item.id}`}
    >
      {/* Visual Indicator Overlay for Unavailable Items */}
      {!item.isAvailable && (
        <div className="absolute top-3 left-3 z-10 bg-slate-900/80 backdrop-blur-xs text-white px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-sm">
          <EyeOff className="h-3 w-3" />
          Offline
        </div>
      )}

      {/* Top Image Section */}
      <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
        <img
          src={currentImage}
          alt={item.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          onError={(e) => {
            // Replace with fallback on error
            (e.target as HTMLImageElement).src = getFallbackImage(item.category);
          }}
        />
        <div className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-xs border border-slate-200 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
          <Layers className="h-2.5 w-2.5 text-slate-500" />
          {item.category}
        </div>
      </div>

      {/* Middle Content Section */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <h3 className="font-semibold text-slate-900 text-base line-clamp-1">
              {item.name}
            </h3>
            <span className="font-mono font-semibold text-slate-900 text-sm shrink-0">
              ₹{item.price.toFixed(2)}
            </span>
          </div>
          
          <p className="text-xs text-slate-500 line-clamp-2 min-h-[32px] mb-4 leading-relaxed">
            {item.description || "No description provided for this culinary creation."}
          </p>
        </div>

        {/* Dynamic Controls / Counters */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2">
            {/* Stock pill */}
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${stockBadgeColor}`}>
              {stockLabel}
            </span>
            {isOutOfStock && (
              <span className="text-rose-500" title="Out of stock warning">
                <AlertTriangle className="h-3.5 w-3.5 animate-pulse" />
              </span>
            )}
          </div>

          {/* Quick Availability Toggle Switch (Kitchen view) */}
          {isKitchenMode ? (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                {item.isAvailable ? "Active" : "Disabled"}
              </span>
              <button
                onClick={() => onToggleAvailability(item)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  item.isAvailable ? "bg-emerald-500" : "bg-slate-300"
                }`}
                title={item.isAvailable ? "Mark dish as unavailable" : "Mark dish as available"}
                id={`toggle-availability-${item.id}`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    item.isAvailable ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          ) : (
            /* Customer View Status Badge */
            <span className={`text-[10px] font-bold uppercase tracking-wider ${
              isCustomerDisabled ? "text-rose-500" : "text-emerald-600"
            }`}>
              {isCustomerDisabled ? "Not Available" : "Order Ready"}
            </span>
          )}
        </div>
      </div>

      {/* Action Toolbar */}
      {isKitchenMode ? (
        <div className="bg-slate-50/75 border-t border-slate-200/65 p-2.5 flex items-center justify-end gap-2">
          <button
            onClick={() => onEdit(item)}
            className="p-1.5 rounded-md hover:bg-slate-200/80 text-slate-600 transition-colors flex items-center gap-1 text-xs font-medium"
            title="Edit dish details"
            id={`edit-btn-${item.id}`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="p-1.5 rounded-md hover:bg-rose-50 text-rose-600 transition-colors flex items-center gap-1 text-xs font-medium"
            title="Delete dish from menu"
            id={`delete-btn-${item.id}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      ) : (
        /* Customer Action Tray Bar */
        <div className="bg-slate-50/90 border-t border-slate-200/60 p-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {trayQuantity > 0 && (
              <span className="text-xs font-bold text-slate-800 bg-emerald-100 border border-emerald-200 rounded-full px-2 py-0.5 font-mono">
                {trayQuantity} added
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {trayQuantity > 0 && onRemoveFromTray && (
              <button
                onClick={() => onRemoveFromTray(item)}
                className="px-2 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-all"
                title="Remove one from tray"
              >
                -
              </button>
            )}
            <button
              onClick={() => onAddToTray && onAddToTray(item)}
              disabled={isCustomerDisabled}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                isCustomerDisabled
                  ? "bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
              }`}
              id={`add-to-tray-btn-${item.id}`}
            >
              {isCustomerDisabled ? "Unavailable" : trayQuantity > 0 ? "Add More +" : "Add to Tray +"}
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
