import React, { useState, useEffect } from "react";
import { MenuItem } from "../types";
import { X, Plus, Save, Sparkles, AlertCircle } from "lucide-react";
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
    name: "Burger & Sandwiches",
    url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Crispy Fries / Sides",
    url: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Healthy Salad / Veggies",
    url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Gourmet Pasta / Noodles",
    url: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Decadent Cake / Desserts",
    url: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80",
  },
  {
    name: "Matcha / Cocktails",
    url: "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=600&auto=format&fit=crop&q=80",
  },
];

const CATEGORIES = ["Mains", "Sides", "Desserts", "Drinks"];

export default function DishFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingItem
}: DishFormModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Mains");
  const [price, setPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("10");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset fields when opening or switching modes
  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setPrice(editingItem.price.toString());
      setStockQuantity(editingItem.stockQuantity.toString());
      setDescription(editingItem.description || "");
      setImageUrl(editingItem.imageUrl || "");
    } else {
      setName("");
      setCategory("Mains");
      setPrice("");
      setStockQuantity("10");
      setDescription("");
      setImageUrl("");
    }
    setErrors({});
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = "Dish name is required.";
    }

    const parsedPrice = parseFloat(price);
    if (!price || isNaN(parsedPrice) || parsedPrice < 0) {
      newErrors.price = "Enter a valid positive price.";
    }

    const parsedStock = parseInt(stockQuantity, 10);
    if (!stockQuantity || isNaN(parsedStock) || parsedStock < 0) {
      newErrors.stockQuantity = "Enter a valid non-negative stock count.";
    }

    if (!category) {
      newErrors.category = "Category selection is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      name: name.trim(),
      category,
      price: parseFloat(price),
      stockQuantity: parseInt(stockQuantity, 10),
      description: description.trim(),
      imageUrl: imageUrl.trim()
    });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
        />

        {/* Modal Panel content */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="relative bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden z-10 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-1.5">
                {editingItem ? "Edit Menu Dish" : "Add New Dish"}
                <Sparkles className="h-4 w-4 text-emerald-500" />
              </h2>
              <p className="text-xs text-slate-500">
                {editingItem ? "Update culinary specs and inventory counts" : "Introduce a fresh dish to the current menu catalog"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
              id="close-modal-btn"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form container scrollable */}
          <form onSubmit={handleSubmit} className="overflow-y-auto p-6 flex-1 space-y-4">
            {/* Dish Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Dish Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Garlic Honey Glazed Ribs"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-3.5 py-2 rounded-lg border text-sm focus:outline-hidden focus:ring-2 focus:ring-slate-400 ${
                  errors.name ? "border-rose-300 bg-rose-50/20" : "border-slate-200"
                }`}
                id="form-dish-name"
              />
              {errors.name && (
                <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> {errors.name}
                </p>
              )}
            </div>

            {/* Price and Stock Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Price (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={`w-full px-3.5 py-2 rounded-lg border text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-slate-400 ${
                    errors.price ? "border-rose-300 bg-rose-50/20" : "border-slate-200"
                  }`}
                  id="form-dish-price"
                />
                {errors.price && (
                  <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> {errors.price}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Initial Stock Count *
                </label>
                <input
                  type="number"
                  placeholder="10"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className={`w-full px-3.5 py-2 rounded-lg border text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-slate-400 ${
                    errors.stockQuantity ? "border-rose-300 bg-rose-50/20" : "border-slate-200"
                  }`}
                  id="form-dish-stock"
                />
                {errors.stockQuantity && (
                  <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> {errors.stockQuantity}
                  </p>
                )}
              </div>
            </div>

            {/* Category Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Category Selection *
              </label>
              <div className="grid grid-cols-4 gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 text-xs rounded-lg border font-medium transition-colors ${
                      category === cat
                        ? "bg-slate-900 border-slate-900 text-white"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                    id={`form-cat-${cat}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Description
              </label>
              <textarea
                placeholder="Give a short mouthwatering recipe summary or list of ingredients..."
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-slate-400"
                id="form-dish-desc"
              />
            </div>

            {/* Image URL input */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Dish Image URL
              </label>
              <input
                type="url"
                placeholder="https://images.unsplash.com/photo-..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-slate-400"
                id="form-dish-image-url"
              />
              
              {/* Image presets */}
              <div className="mt-2.5">
                <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Or pick a style preset:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className="group flex flex-col items-center bg-slate-50 border border-slate-200/80 rounded-lg p-1 hover:bg-slate-100/70 transition-all text-center"
                      title={preset.name}
                    >
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="h-8 w-12 object-cover rounded-md group-hover:scale-105 transition-transform"
                      />
                      <span className="text-[9px] font-medium text-slate-500 mt-0.5 truncate w-full px-1">
                        {preset.name.split(" ")[0]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </form>

          {/* Action Toolbar */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              className="px-4.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
              id="form-submit-btn"
            >
              {editingItem ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {editingItem ? "Save Changes" : "Create Dish"}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
