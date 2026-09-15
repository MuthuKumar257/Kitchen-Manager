import { ShoppingBag } from "lucide-react";

interface FloatingCartBtnProps {
  itemCount: number;
  onClick: () => void;
}

export default function FloatingCartBtn({
  itemCount,
  onClick,
}: FloatingCartBtnProps) {
  return (
    <div className="fixed bottom-6 right-6 z-40">
      <button
        onClick={onClick}
        className="bg-[#a83223] text-white px-5 sm:px-6 py-3 sm:py-3.5 rounded-full shadow-xl flex items-center gap-2 font-bold text-xs sm:text-sm hover:bg-[#c94a38] transition-all cursor-pointer ring-4 ring-white/60 active:scale-95"
        id="floating-cart-btn"
      >
        <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
        <span id="floating-cart-text">Cart ({itemCount})</span>
      </button>
    </div>
  );
}
