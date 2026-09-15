import { Star, Plus, Filter, Check } from "lucide-react";
import { BistroDish } from "./bistroTypes";
import { useState } from "react";

interface MenuViewProps {
  dishes: BistroDish[];
  onOpenDetail: (dish: BistroDish) => void;
  onAddToCart: (dish: BistroDish) => void;
  searchQuery: string;
}

export default function MenuView({
  dishes,
  onOpenDetail,
  onAddToCart,
  searchQuery,
}: MenuViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [vegOnly, setVegOnly] = useState<boolean>(false);

  const categories = [
    { id: "All", label: "All" },
    { id: "Starters", label: "Starters" },
    { id: "Main Course", label: "Main Course" },
    { id: "Biriyani", label: "Biriyani" },
    { id: "Pizza", label: "Pizza" },
    { id: "Desserts", label: "Desserts" },
    { id: "Beverages", label: "Beverages" },
  ];

  const getCategoryCount = (catId: string) => {
    if (catId === "All") return dishes.length;
    return dishes.filter((d) => d.category === catId).length;
  };

  const filteredDishes = dishes.filter((dish) => {
    const matchesCategory = selectedCategory === "All" || dish.category === selectedCategory;
    const matchesVeg = !vegOnly || dish.isVeg;
    const matchesSearch =
      !searchQuery ||
      dish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dish.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesVeg && matchesSearch;
  });

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 my-4 pb-16" id="view-menu">
      {/* Title & Filters Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center my-4 gap-4">
        <div>
          <span className="text-[#a83223] text-xs font-bold uppercase tracking-wider">
            Culinary Catalog
          </span>
          <h1 className="font-headline text-2xl sm:text-4xl font-extrabold text-[#1a1c1a]">
            Our Full Menu
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedCategory("All")}
            className="px-4 py-2 rounded-full bg-[#2c694e] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>All Categories</span>
          </button>
          <button
            onClick={() => setVegOnly(!vegOnly)}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              vegOnly
                ? "bg-[#2c694e] text-white shadow-xs ring-2 ring-[#2c694e]/30"
                : "bg-[#e9e8e5] text-[#1a1c1a] hover:bg-[#e3e2e0]"
            }`}
            id="veg-only-filter-btn"
          >
            <div className={`w-3.5 h-3.5 rounded-xs border-2 flex items-center justify-center ${vegOnly ? "border-white bg-white" : "border-emerald-700 bg-transparent"}`}>
              {vegOnly && <div className="w-1.5 h-1.5 rounded-full bg-[#2c694e]" />}
            </div>
            <span>Veg Only</span>
          </button>
        </div>
      </div>

      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none mb-6" id="menu-categories">
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const count = getCategoryCount(cat.id);
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`menu-cat-btn px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-all ${
                isSelected
                  ? "bg-[#a83223] text-white shadow-xs font-bold"
                  : "bg-[#e9e8e5] text-[#1a1c1a] hover:bg-[#e3e2e0]"
              }`}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Full Dishes Grid */}
      {filteredDishes.length === 0 ? (
        <div className="text-center py-16 bg-[#f4f3f1] rounded-2xl p-6 my-4 border border-[#efeeeb]">
          <p className="text-[#58413d] text-base font-medium">No dishes match the selected filters.</p>
          <button
            onClick={() => {
              setSelectedCategory("All");
              setVegOnly(false);
            }}
            className="mt-3 text-xs text-[#a83223] font-bold hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" id="full-menu-grid">
          {filteredDishes.map((dish) => (
            <div
              key={dish.id}
              className="bg-[#f4f3f1] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col border border-[#efeeeb] group"
              data-category={dish.category}
              data-veg={dish.isVeg ? "true" : "false"}
            >
              <div
                className="relative h-48 sm:h-52 w-full cursor-pointer overflow-hidden"
                onClick={() => onOpenDetail(dish)}
              >
                <img
                  src={dish.imageUrl}
                  alt={dish.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                {dish.tag && (
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-xs ${
                      dish.tag === "Chef Special"
                        ? "bg-[#a83223] text-white"
                        : "bg-[#2c694e] text-white"
                    }`}
                  >
                    {dish.tag}
                  </span>
                )}
                {/* Image Stock Quantity Overlay */}
                <span className="absolute bottom-2 left-2 bg-[#2c694e]/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-xs border border-white/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  Stock: {dish.stockQuantity ?? 25} Qty
                </span>

                {/* Veg/Non-Veg Dot Indicator */}
                <span className="absolute top-3 right-3 bg-white/90 p-1 rounded-md shadow-xs">
                  <div className={`w-3.5 h-3.5 border-2 flex items-center justify-center ${dish.isVeg ? "border-emerald-600" : "border-rose-600"}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${dish.isVeg ? "bg-emerald-600" : "bg-rose-600"}`} />
                  </div>
                </span>
              </div>

              <div className="p-4 sm:p-5 flex flex-col flex-grow justify-between gap-3">
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h3
                      onClick={() => onOpenDetail(dish)}
                      className="font-headline font-bold text-base sm:text-lg text-[#1a1c1a] cursor-pointer hover:text-[#a83223] transition-colors line-clamp-1"
                    >
                      {dish.name}
                    </h3>
                    <span className="font-headline font-bold text-base sm:text-lg text-[#a83223] whitespace-nowrap">
                      ₹{dish.price}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#58413d] line-clamp-2 mt-1 leading-relaxed">
                    {dish.description}
                  </p>
                  {/* Explicit Available Quantity Badge */}
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#2c694e]/10 text-[#2c694e] border border-[#2c694e]/20 font-mono">
                      Available Quantity: {dish.stockQuantity ?? 25} Qty
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#e9e8e5]/60">
                  <span className="flex items-center text-[#7b542b] text-xs font-bold gap-1">
                    <Star className="w-3.5 h-3.5 fill-[#7b542b] text-[#7b542b]" />
                    <span>{dish.rating.toFixed(1)}</span>
                    <span className="text-[#8c716c] font-normal">({dish.reviewCount})</span>
                  </span>

                  <button
                    onClick={() => onAddToCart(dish)}
                    className="bg-[#a83223] text-white px-3.5 py-1.5 rounded-full text-xs font-bold hover:bg-[#c94a38] transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                    id={`add-menu-${dish.id}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
