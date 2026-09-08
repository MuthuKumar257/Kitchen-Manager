import React, { useState, useEffect } from "react";
import { MenuItem } from "../types";
import { X, Save, Sparkles, AlertCircle, Clock, Utensils, Tag, RotateCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface DishFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<MenuItem>) => void;
  editingItem?: MenuItem | null;
}

// Food style presets for fast image-picking
const IMAGE_PRESETS = [
  {
    name: "Biryani & Rice",
    url: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Curries & Gravies",
    url: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Tandoori & Starters",
    url: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Naan & Breads",
    url: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Fried Rice & Indo-Chinese",
    url: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Noodles & Wok",
    url: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Crispy Fries / Snacks",
    url: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Desserts & Sweets",
    url: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Lassi / Beverages",
    url: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80",
  },
];

const CATEGORIES = [
  "Biryani", 
  "Starters", 
  "Mains", 
  "Curries", 
  "Breads", 
  "Fried Rice", 
  "Noodles", 
  "Snacks", 
  "Desserts", 
  "Beverages", 
  "Sides"
];

// Quick dish templates for 1-click instant fill
const QUICK_TEMPLATES = [
  { name: "Chicken Dum Biryani", category: "Biryani", price: "240", vegOrNonVeg: "non-veg" as const, image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80", prep: "20" },
  { name: "Paneer Butter Masala", category: "Curries", price: "190", vegOrNonVeg: "veg" as const, image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80", prep: "15" },
  { name: "Tandoori Chicken (Half)", category: "Starters", price: "260", vegOrNonVeg: "non-veg" as const, image: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80", prep: "20" },
  { name: "Butter Garlic Naan", category: "Breads", price: "55", vegOrNonVeg: "veg" as const, image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80", prep: "10" },
  { name: "Classic Mango Lassi", category: "Beverages", price: "80", vegOrNonVeg: "veg" as const, image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80", prep: "5" }
];

export default function DishFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingItem
}: DishFormModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Biryani");
  const [customCategory, setCustomCategory] = useState("");
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [price, setPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("30");
  const [preparationTime, setPreparationTime] = useState("15");
  const [vegOrNonVeg, setVegOrNonVeg] = useState<"veg" | "non-veg" | "egg">("veg");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset fields when opening or switching modes
  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name || "");
      const isPredefinedCat = CATEGORIES.includes(editingItem.category || "");
      if (isPredefinedCat) {
        setCategory(editingItem.category || "Biryani");
        setIsCustomCategory(false);
        setCustomCategory("");
      } else {
        setCategory("Custom");
        setIsCustomCategory(true);
        setCustomCategory(editingItem.category || "");
      }
      setPrice(editingItem.price !== undefined ? editingItem.price.toString() : "");
      setStockQuantity((editingItem.stockQuantity || 30).toString());
      setPreparationTime((editingItem.preparation_time || editingItem.preparationTime || 15).toString());
      setVegOrNonVeg((editingItem.veg_or_nonveg || editingItem.vegOrNonVeg || "veg") as "veg" | "non-veg" | "egg");
      setIsFeatured(Boolean(editingItem.is_featured || editingItem.isFeatured));
      setIsAvailable(editingItem.isAvailable !== false && editingItem.is_available !== false);
      setDescription(editingItem.description || "");
      setImageUrl(editingItem.imageUrl || editingItem.image || "");
    } else {
      setName("");
      setCategory("Biryani");
      setIsCustomCategory(false);
      setCustomCategory("");
      setPrice("");
      setStockQuantity("30");
      setPreparationTime("15");
      setVegOrNonVeg("veg");
      setIsFeatured(false);
      setIsAvailable(true);
      setDescription("");
      setImageUrl("");
    }
    setErrors({});
    setIsSubmitting(false);
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handleApplyTemplate = (tpl: typeof QUICK_TEMPLATES[0]) => {
    setName(tpl.name);
    setCategory(tpl.category);
    setIsCustomCategory(false);
    setPrice(tpl.price);
    setVegOrNonVeg(tpl.vegOrNonVeg);
    setImageUrl(tpl.image);
    setPreparationTime(tpl.prep);
    setStockQuantity("30");
    setErrors({});
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = "Dish name is required.";
    }

    const cleanPrice = price.toString().replace(/[^0-9.]/g, "");
    const parsedPrice = parseFloat(cleanPrice);
    if (!cleanPrice || isNaN(parsedPrice) || parsedPrice <= 0) {
      newErrors.price = "Enter a valid positive price (e.g. 150).";
    }

    const finalCat = isCustomCategory ? customCategory.trim() : category;
    if (!finalCat) {
      newErrors.category = "Category is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    const cleanPrice = parseFloat(price.toString().replace(/[^0-9.]/g, "")) || 100;
    const cleanStock = parseInt(stockQuantity, 10);
    const cleanPrep = parseInt(preparationTime, 10);
    const finalCategory = (isCustomCategory ? customCategory.trim() : category) || "Biryani";

    const payload: Partial<MenuItem> = {
      name: name.trim(),
      category: finalCategory,
      price: cleanPrice,
      stockQuantity: isNaN(cleanStock) ? 30 : Math.max(0, cleanStock),
      preparation_time: isNaN(cleanPrep) || cleanPrep <= 0 ? 15 : cleanPrep,
      preparationTime: isNaN(cleanPrep) || cleanPrep <= 0 ? 15 : cleanPrep,
      veg_or_nonveg: vegOrNonVeg,
      vegOrNonVeg: vegOrNonVeg,
      is_featured: isFeatured,
      isFeatured: isFeatured,
      isAvailable,
      is_available: isAvailable,
      description: description.trim(),
      imageUrl: imageUrl.trim() || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80",
      image: imageUrl.trim() || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80"
    };

    try {
      await onSubmit(payload);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" id="dish-form-modal-overlay">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
        />

        {/* Modal Panel content */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden z-10 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-1.5 font-sans">
                {editingItem ? "Edit Menu Dish" : "Add New Dish to Database"}
                <Sparkles className="h-4 w-4 text-emerald-500" />
              </h2>
              <p className="text-xs text-slate-500">
                {editingItem ? "Update dish details, pricing, and availability in database" : "Dish will be immediately stored in the database and synced across portals"}
              </p>
            </div>
            <button
              onClick={onClose}
              id="close-dish-modal-btn"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-left">
            {/* Quick Dish Templates (for new dishes) */}
            {!editingItem && (
              <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                    Quick Fill Popular Dish:
                  </span>
                  <span className="text-[10px] text-emerald-600 font-normal">Click to autofill</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.name}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl)}
                      className="px-2.5 py-1 bg-white hover:bg-emerald-600 hover:text-white text-slate-700 text-xs font-medium rounded-lg border border-emerald-200 shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <span>{tpl.vegOrNonVeg === "veg" ? "🥬" : "🍗"}</span>
                      <span>{tpl.name}</span>
                      <span className="text-emerald-700 font-bold font-mono group-hover:text-white">₹{tpl.price}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Dish Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Dish Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="dish-name-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Hyderabadi Chicken Dum Biryani"
                className={`w-full px-3.5 py-2.5 bg-slate-50 border ${
                  errors.name ? "border-red-400 ring-2 ring-red-100" : "border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                } rounded-xl text-sm text-slate-900 outline-none transition`}
              />
              {errors.name && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> {errors.name}
                </p>
              )}
            </div>

            {/* Category & Diet Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomCategory(!isCustomCategory)}
                    className="text-[11px] text-emerald-600 hover:underline cursor-pointer"
                  >
                    {isCustomCategory ? "Select Predefined" : "+ Custom"}
                  </button>
                </div>

                {isCustomCategory ? (
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Enter custom category"
                    className={`w-full px-3 py-2.5 bg-slate-50 border ${
                      errors.category ? "border-red-400 ring-2 ring-red-100" : "border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    } rounded-xl text-sm text-slate-900 outline-none`}
                  />
                ) : (
                  <select
                    id="dish-category-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
                {errors.category && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> {errors.category}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Diet Type
                </label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setVegOrNonVeg("veg")}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                      vegOrNonVeg === "veg" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    🥬 Veg
                  </button>
                  <button
                    type="button"
                    onClick={() => setVegOrNonVeg("non-veg")}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                      vegOrNonVeg === "non-veg" ? "bg-red-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    🍗 Non-Veg
                  </button>
                  <button
                    type="button"
                    onClick={() => setVegOrNonVeg("egg")}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                      vegOrNonVeg === "egg" ? "bg-amber-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    🥚 Egg
                  </button>
                </div>
              </div>
            </div>

            {/* Price, Stock & Prep Time */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Price (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  id="dish-price-input"
                  step="any"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="280"
                  className={`w-full px-3 py-2.5 bg-slate-50 border ${
                    errors.price ? "border-red-400 ring-2 ring-red-100" : "border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  } rounded-xl text-sm text-slate-900 outline-none`}
                />
                {errors.price && (
                  <p className="text-[11px] text-red-500 mt-0.5">{errors.price}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Prep Time (min)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    id="dish-preptime-input"
                    min="1"
                    value={preparationTime}
                    onChange={(e) => setPreparationTime(e.target.value)}
                    placeholder="15"
                    className="w-full pl-7 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-emerald-500"
                  />
                  <Clock className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Stock Units
                </label>
                <input
                  type="number"
                  id="dish-stock-input"
                  min="0"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  placeholder="30"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Description
              </label>
              <textarea
                id="dish-description-input"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Succulent chicken slow-cooked with basmati rice, saffron, and fresh herbs..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 resize-none"
              />
            </div>

            {/* Image URL & Quick Style Presets */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Photo URL
                </label>
                <span className="text-[11px] text-slate-400">Presets below</span>
              </div>
              <input
                type="url"
                id="dish-image-input"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />

              {/* Presets Chips */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setImageUrl(preset.url)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                      imageUrl === preset.url
                        ? "bg-emerald-50 border-emerald-300 text-emerald-700 font-semibold"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Feature & Availability Toggles */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span className="text-xs font-semibold text-slate-700">⭐ Mark as Chef's Special / Featured</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span className={`text-xs font-bold ${isAvailable ? "text-emerald-700" : "text-red-600"}`}>
                  {isAvailable ? "● Available to Order" : "○ Sold Out"}
                </span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                id="cancel-dish-btn"
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="save-dish-btn"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold text-white shadow-sm flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <RotateCw className="h-4 w-4 animate-spin" />
                    <span>Saving Dish...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>{editingItem ? "Save Changes" : "Add to Database"}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
