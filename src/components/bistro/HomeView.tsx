import { Star, Clock, ShoppingBag, ArrowRight, Plus, ChevronRight, Sparkles, Flame } from "lucide-react";
import { BistroDish, BistroView } from "./bistroTypes";
import { useState } from "react";

interface HomeViewProps {
  dishes: BistroDish[];
  onOpenDetail: (dish: BistroDish) => void;
  onAddToCart: (dish: BistroDish) => void;
  onSwitchView: (view: BistroView) => void;
  onApplyCoupon: (code: string) => void;
  searchQuery: string;
}

export default function HomeView({
  dishes,
  onOpenDetail,
  onAddToCart,
  onSwitchView,
  onApplyCoupon,
  searchQuery,
}: HomeViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = [
    { id: "All", label: "All Dishes" },
    { id: "Starters", label: "Starters" },
    { id: "Main Course", label: "Main Course" },
    { id: "Biriyani", label: "Biriyani" },
    { id: "Pizza", label: "Pizzas" },
    { id: "Desserts", label: "Desserts" },
    { id: "Beverages", label: "Beverages" },
  ];

  const filteredDishes = dishes.filter((dish) => {
    const matchesCategory = selectedCategory === "All" || dish.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      dish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dish.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Top 6 popular / bestsellers
  const popularDishes = filteredDishes.slice(0, 6);

  return (
    <div className="flex flex-col w-full pb-12" id="view-home">
      {/* 1. Restaurant Hero Banner */}
      <section className="relative w-full bg-[#f4f3f1] py-8 sm:py-12 px-4 sm:px-8 rounded-2xl my-4 max-w-7xl mx-auto overflow-hidden shadow-xs border border-[#efeeeb]">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#a83223]/5 pointer-events-none"></div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div className="flex flex-col gap-2 max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-[#b1f0ce] text-[#0e5138] font-bold text-[11px] uppercase tracking-wider">
                North Indian & Mughlai
              </span>
              <span className="flex items-center text-[#a83223] font-bold text-sm gap-1 bg-[#ffdad4]/50 px-2.5 py-0.5 rounded-full">
                <Star className="w-3.5 h-3.5 fill-[#a83223] text-[#a83223]" /> 4.8
              </span>
            </div>
            <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1a1c1a] tracking-tight">
              TableOs
            </h1>
            <p className="text-sm sm:text-base text-[#58413d]">
              Connaught Place, New Delhi • Open until 11:00 PM
            </p>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 mt-2 text-xs sm:text-sm text-[#1a1c1a]">
              <span className="flex items-center gap-1.5 font-medium">
                <Clock className="w-4 h-4 text-[#a83223]" /> 25-35 mins prep
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <ShoppingBag className="w-4 h-4 text-[#a83223]" /> Express Take Away in 15 mins
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full md:w-auto">
            <button
              onClick={() => onSwitchView("menu")}
              className="bg-[#a83223] text-white px-6 sm:px-8 py-3 rounded-full shadow-md font-bold text-sm hover:bg-[#c94a38] transition-all flex items-center justify-center gap-2 cursor-pointer group"
              id="hero-explore-menu-btn"
            >
              <span>Explore Full Menu</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Category Filter Chips */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 my-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none" id="home-categories">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`cat-btn px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#2c694e] text-white shadow-xs"
                    : "bg-[#e9e8e5] text-[#1a1c1a] hover:bg-[#e3e2e0]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Special Offers Festive Flavours Banner */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 my-4">
        <div className="w-full bg-gradient-to-r from-[#c94a38] to-[#a83223] rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-md relative overflow-hidden">
          <div className="absolute right-0 bottom-0 opacity-10 translate-x-10 translate-y-10 pointer-events-none">
            <Sparkles className="w-64 h-64" />
          </div>
          <div className="flex flex-col gap-2 z-10 max-w-xl">
            <span className="bg-white/20 text-white px-3 py-1 rounded-full text-[10px] font-bold w-max uppercase tracking-wider">
              Limited Time Offer
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-extrabold text-white">
              FESTIVE FLAVOURS FEST
            </h2>
            <p className="text-sm text-white/90">
              Get flat 10% off on all royal Mughlai platters and signature biriyanes using code{" "}
              <strong className="underline decoration-white/70">FESTIVE10</strong>.
            </p>
          </div>
          <button
            onClick={() => {
              onApplyCoupon("FESTIVE10");
              onSwitchView("cart");
            }}
            className="z-10 bg-white text-[#1a1c1a] px-6 py-2.5 rounded-full font-bold text-sm hover:bg-[#faf9f6] transition-colors shadow cursor-pointer whitespace-nowrap"
            id="claim-offer-btn"
          >
            Claim Offer
          </button>
        </div>
      </section>

      {/* 4. Popular Dishes Grid */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 my-6">
        <div className="flex justify-between items-end mb-4">
          <div>
            <span className="text-[#a83223] text-xs font-bold uppercase tracking-wider">
              Must Tries
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#1a1c1a]">
              Popular Dishes
            </h2>
          </div>
          <button
            onClick={() => onSwitchView("menu")}
            className="text-[#a83223] text-xs sm:text-sm font-bold hover:underline flex items-center gap-0.5 cursor-pointer"
            id="view-all-dishes-btn"
          >
            <span>View All</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {popularDishes.length === 0 ? (
          <div className="text-center py-12 bg-[#f4f3f1] rounded-2xl p-6">
            <p className="text-[#58413d] text-sm">No dishes found matching your selection.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" id="popular-dishes-grid">
            {popularDishes.map((dish) => (
              <div
                key={dish.id}
                className="bg-[#f4f3f1] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col border border-[#efeeeb] group"
              >
                {/* Dish Image */}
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
                          : dish.tag === "Veg Choice"
                          ? "bg-[#2c694e] text-white"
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

                  {dish.prepTime && (
                    <span className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-medium px-2 py-0.5 rounded-md">
                      {dish.prepTime}
                    </span>
                  )}
                </div>

                {/* Dish Content */}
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
                      id={`add-popular-${dish.id}`}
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
      </section>
    </div>
  );
}
