import { MenuItem } from "../types";
import { Trash2, Edit3, AlertTriangle, Layers, Clock, Star, EyeOff, Plus, Minus } from "lucide-react";
import { motion } from "motion/react";

interface DishCardProps {
  key?: string;
  item: MenuItem;
  isKitchen?: boolean;
  isAdmin?: boolean;
  isManager?: boolean;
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
  isManager = false,
  onEdit,
  onDelete,
  onToggleAvailability,
  onAddToTray,
  onRemoveFromTray,
  trayQuantity = 0
}: DishCardProps) {
  const isKitchenMode = isKitchen ?? isAdmin ?? false;
  
  // Stock indicators
  const isAvailable = item.isAvailable !== false && item.is_available !== false;
  const isOutOfStock = (item.stockQuantity !== undefined && item.stockQuantity <= 0) || !isAvailable;
  const isLowStock = item.stockQuantity !== undefined && item.stockQuantity > 0 && item.stockQuantity <= 5;
  
  let stockBadgeColor = "bg-emerald-50 text-emerald-700 border-emerald-200";
  let stockLabel = `Stock: ${item.stockQuantity ?? 20} Qty`;
  
  if (isOutOfStock) {
    stockBadgeColor = "bg-rose-50 text-rose-700 border-rose-200";
    stockLabel = "Sold Out (0 Qty)";
  } else if (isLowStock) {
    stockBadgeColor = "bg-amber-50 text-amber-800 border-amber-200";
    stockLabel = `Low Stock (${item.stockQuantity} Qty)`;
  }

  // Dietary type
  const dietType = item.veg_or_nonveg || item.vegOrNonVeg || "veg";
  const prepTime = item.preparation_time || item.preparationTime || 15;
  const isFeatured = Boolean(item.is_featured || item.isFeatured);

  // Fallback image presets by category
  const getFallbackImage = (cat: string) => {
    const term = (cat || "").toLowerCase();
    if (term.includes("biryani")) return "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80";
    if (term.includes("drink") || term.includes("beverage")) return "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80";
    if (term.includes("dessert")) return "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80";
    if (term.includes("curry") || term.includes("main")) return "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80";
    if (term.includes("bread") || term.includes("naan") || term.includes("roti")) return "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80";
    if (term.includes("fried") || term.includes("rice")) return "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&auto=format&fit=crop&q=80";
    if (term.includes("noodle")) return "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&auto=format&fit=crop&q=80";
    if (term.includes("starter") || term.includes("tikka")) return "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80";
    return "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80";
  };

  const currentImage = (item.imageUrl || item.image || "").trim().startsWith("http") 
    ? (item.imageUrl || item.image || "").trim()
    : getFallbackImage(item.category);

  const isCustomerDisabled = isOutOfStock;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      className={`relative bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
        !isAvailable ? "opacity-75 bg-slate-50/50" : ""
      }`}
      id={`dish-card-${item.id}`}
    >
      {/* Top Badges */}
      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1">
        {/* Diet symbol */}
        <div className="flex items-center gap-1 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full shadow-xs border border-slate-200">
          <span 
            className={`h-2.5 w-2.5 rounded-full ${
              dietType === "veg" ? "bg-emerald-600" : (dietType === "non-veg" ? "bg-red-600" : "bg-amber-600")
            }`}
          />
          <span className="text-[10px] font-bold text-slate-700 uppercase">
            {dietType === "veg" ? "Veg" : (dietType === "non-veg" ? "Non-Veg" : "Egg")}
          </span>
        </div>

        {/* Featured Tag */}
        {isFeatured && (
          <div className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1 w-max">
            <Star className="h-2.5 w-2.5 fill-white" />
            Special
          </div>
        )}
      </div>

      {/* Offline indicator */}
      {!isAvailable && (
        <div className="absolute top-2.5 right-2.5 z-10 bg-slate-900/85 backdrop-blur-xs text-white px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm">
          <EyeOff className="h-3 w-3" />
          Sold Out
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
            (e.target as HTMLImageElement).src = getFallbackImage(item.category);
          }}
        />
        <div className="absolute bottom-2.5 left-2.5 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-xs border border-white/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Available: {item.stockQuantity ?? 20} Qty
        </div>
        <div className="absolute bottom-2.5 right-2.5 bg-white/95 backdrop-blur-xs border border-slate-200 text-slate-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-xs">
          <Layers className="h-2.5 w-2.5 text-slate-500" />
          {item.category}
        </div>
      </div>

      {/* Middle Content Section */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <h3 className="font-bold text-slate-900 text-base line-clamp-1">
              {item.name}
            </h3>
            <span className="font-mono font-bold text-slate-900 text-base shrink-0">
              ₹{Number(item.price || 0).toFixed(2)}
            </span>
          </div>
          
          <p className="text-xs text-slate-500 line-clamp-2 min-h-[34px] mb-3 leading-relaxed">
            {item.description || "Freshly crafted recipe cooked with fresh ingredients."}
          </p>

          <div className="flex items-center gap-3 text-xs text-slate-500 mb-2">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {prepTime} mins
            </span>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${stockBadgeColor}`}>
              {stockLabel}
            </span>
          </div>
        </div>

        {/* Dynamic Controls / Counters */}
        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
          {/* Quick Availability Toggle Switch (Kitchen / Admin view) */}
          {isKitchenMode ? (
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] font-semibold text-slate-500">
                {isAvailable ? "● Available on Menu" : "○ Offline / Sold Out"}
              </span>
              <button
                type="button"
                onClick={() => onToggleAvailability(item)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  isAvailable ? "bg-emerald-500" : "bg-slate-300"
                }`}
                title={isAvailable ? "Mark dish as sold out" : "Mark dish as available"}
                id={`toggle-availability-${item.id}`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    isAvailable ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          ) : isManager ? (
            /* Manager View Status: Available dish display */
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Available Dish
              </span>
              <span className="text-xs font-mono font-bold text-slate-700">
                ₹{Number(item.price || 0).toFixed(2)}
              </span>
            </div>
          ) : (
            /* Customer View Status */
            <span className={`text-[10px] font-bold uppercase tracking-wider ${
              isCustomerDisabled ? "text-rose-500" : "text-emerald-600"
            }`}>
              {isCustomerDisabled ? "Currently Sold Out" : "● Available Now"}
            </span>
          )}
        </div>
      </div>

      {/* Action Toolbar */}
      {isKitchenMode ? (
        <div className="bg-slate-50/80 border-t border-slate-200/70 p-2.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="p-1.5 rounded-lg hover:bg-slate-200/80 text-slate-700 transition-colors flex items-center gap-1 text-xs font-semibold"
            title="Edit dish details"
            id={`edit-btn-${item.id}`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors flex items-center gap-1 text-xs font-semibold"
            title="Delete dish from database"
            id={`delete-btn-${item.id}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      ) : isManager ? (
        /* Manager View: View only, no ordering controls */
        <div className="bg-slate-50/90 border-t border-slate-200/70 p-2.5 px-3 flex items-center justify-between text-xs">
          <span className="text-slate-500 text-[11px] font-medium">
            Manager Catalog View
          </span>
          <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-md">
            Ordering Disabled
          </span>
        </div>
      ) : (
        /* Customer Action Tray Bar */
        <div className="bg-slate-50/90 border-t border-slate-200/70 p-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {trayQuantity > 0 && (
              <span className="text-xs font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-200 rounded-full px-2.5 py-0.5 font-mono">
                {trayQuantity} in cart
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {trayQuantity > 0 && onRemoveFromTray && (
              <button
                type="button"
                onClick={() => onRemoveFromTray(item)}
                className="h-7 w-7 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 flex items-center justify-center font-bold transition-all cursor-pointer"
                title="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onAddToTray && onAddToTray(item)}
              disabled={isCustomerDisabled}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                isCustomerDisabled
                  ? "bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer active:scale-95"
              }`}
              id={`add-to-tray-btn-${item.id}`}
            >
              <Plus className="h-3.5 w-3.5" />
              {isCustomerDisabled ? "Sold Out" : trayQuantity > 0 ? "Add More" : "Add to Cart"}
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
