import { ArrowLeft, Star, ShoppingBag, Flame } from "lucide-react";
import { BistroDish } from "./bistroTypes";
import { useState } from "react";

interface FoodDetailViewProps {
  dish: BistroDish | null;
  onBack: () => void;
  onAddToCart: (dish: BistroDish, spiceLevel?: "Mild" | "Medium" | "Spicy") => void;
}

export default function FoodDetailView({
  dish,
  onBack,
  onAddToCart,
}: FoodDetailViewProps) {
  const [selectedSpice, setSelectedSpice] = useState<"Mild" | "Medium" | "Spicy">("Medium");

  if (!dish) return null;

  return (
    <div className="flex flex-col w-full max-w-5xl mx-auto px-4 sm:px-6 my-4 pb-16" id="view-detail">
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-[#a83223] font-bold text-xs sm:text-sm mb-4 hover:underline w-max cursor-pointer"
        id="detail-back-to-menu-btn"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Menu</span>
      </button>

      <div className="bg-[#f4f3f1] rounded-3xl overflow-hidden shadow-sm border border-[#efeeeb] grid grid-cols-1 md:grid-cols-2">
        {/* Left: Big Food Image */}
        <div className="relative h-64 md:h-full min-h-[280px] w-full bg-slate-100">
          <img
            src={dish.imageUrl}
            alt={dish.name}
            className="w-full h-full object-cover"
          />
          {dish.tag && (
            <span className="absolute top-4 left-4 bg-[#2c694e] text-white px-3 py-1 rounded-full text-xs font-bold shadow-xs">
              {dish.tag}
            </span>
          )}
          <span className="absolute top-4 right-4 bg-white/90 p-1.5 rounded-lg shadow-xs">
            <div className={`w-4 h-4 border-2 flex items-center justify-center ${dish.isVeg ? "border-emerald-600" : "border-rose-600"}`}>
              <div className={`w-2 h-2 rounded-full ${dish.isVeg ? "bg-emerald-600" : "bg-rose-600"}`} />
            </div>
          </span>
        </div>

        {/* Right: Info & Controls */}
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-start gap-4">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#1a1c1a]">
                {dish.name}
              </h1>
              <span className="font-headline text-2xl sm:text-3xl font-extrabold text-[#a83223] whitespace-nowrap">
                ₹{dish.price}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[#7b542b] text-xs sm:text-sm font-semibold">
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-[#7b542b] text-[#7b542b]" />
                <span>{dish.rating.toFixed(1)}</span>
                <span className="text-[#8c716c] font-normal">({dish.reviewCount} ratings)</span>
              </span>
              <span>•</span>
              <span className="text-[#58413d] font-medium">{dish.calories || 450} kcal</span>
              {dish.prepTime && (
                <>
                  <span>•</span>
                  <span className="text-[#58413d] font-medium">{dish.prepTime}</span>
                </>
              )}
            </div>

            <div className="mt-1">
              <span className="px-2.5 py-1 rounded-md bg-[#2c694e]/10 text-[#2c694e] border border-[#2c694e]/20 text-xs font-mono font-bold inline-block">
                Available Quantity: {dish.stockQuantity ?? 25} Qty
              </span>
            </div>

            <p className="text-sm text-[#58413d] mt-2 leading-relaxed">
              {dish.description}
            </p>

            {/* Spice Level Selector */}
            <div className="mt-4 flex flex-col gap-2">
              <label className="text-xs sm:text-sm font-bold text-[#1a1c1a] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#a83223]" />
                <span>Select Spice Level</span>
              </label>
              <div className="flex gap-2">
                {(["Mild", "Medium", "Spicy"] as const).map((level) => {
                  const isSelected = selectedSpice === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setSelectedSpice(level)}
                      className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#2c694e] text-white shadow-xs"
                          : "bg-[#e9e8e5] text-[#1a1c1a] hover:bg-[#e3e2e0]"
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            onClick={() => onAddToCart(dish, selectedSpice)}
            className="w-full bg-[#a83223] text-white py-3 sm:py-3.5 rounded-full font-bold text-sm hover:bg-[#c94a38] transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer mt-2"
            id="detail-add-to-cart-btn"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Add to Cart • ₹{dish.price}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
