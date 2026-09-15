import { Sparkles, ShoppingBag, Tag, ArrowRight } from "lucide-react";
import { BistroView } from "./bistroTypes";

interface OffersViewProps {
  onApplyCoupon: (code: string) => void;
  onSwitchView: (view: BistroView) => void;
}

export default function OffersView({
  onApplyCoupon,
  onSwitchView,
}: OffersViewProps) {
  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 my-6 pb-20" id="view-offers">
      <div className="mb-6">
        <span className="text-[#a83223] text-xs font-bold uppercase tracking-wider">
          Discounts & Promos
        </span>
        <h1 className="font-headline text-3xl sm:text-4xl font-extrabold text-[#1a1c1a]">
          Special Offers
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Offer 1: Festive 10 */}
        <div className="bg-gradient-to-br from-[#c94a38] to-[#a83223] rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 opacity-15 pointer-events-none">
            <Sparkles className="w-48 h-48" />
          </div>
          <div className="flex flex-col gap-3 z-10">
            <span className="bg-white/20 text-white px-3 py-1 rounded-full text-[11px] font-bold w-max uppercase tracking-wider flex items-center gap-1">
              <Tag className="w-3 h-3" />
              <span>Festive Special</span>
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-extrabold text-white">
              10% OFF ON ALL ORDERS
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">
              Use coupon code <strong className="underline decoration-white/70">FESTIVE10</strong> during checkout to save instantly on your royal meal.
            </p>
          </div>
          <button
            onClick={() => {
              onApplyCoupon("FESTIVE10");
              onSwitchView("cart");
            }}
            className="z-10 bg-white text-[#1a1c1a] px-6 py-3 rounded-full text-xs sm:text-sm font-bold w-max hover:bg-[#faf9f6] transition-all shadow-md cursor-pointer flex items-center gap-1.5"
            id="offer-apply-festive10"
          >
            <span>Apply to Cart</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Offer 2: Free Take Away Packaging */}
        <div className="bg-gradient-to-br from-[#2c694e] to-[#1a4a35] rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 opacity-15 pointer-events-none">
            <ShoppingBag className="w-48 h-48" />
          </div>
          <div className="flex flex-col gap-3 z-10">
            <span className="bg-white/20 text-white px-3 py-1 rounded-full text-[11px] font-bold w-max uppercase tracking-wider flex items-center gap-1">
              <ShoppingBag className="w-3 h-3" />
              <span>Take Away Special</span>
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-extrabold text-white">
              100% FREE TAKE AWAY PACKAGING
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">
              Freshly prepared, packed hot in eco-friendly tamper-proof containers ready for pickup at our restaurant counter.
            </p>
          </div>
          <button
            onClick={() => onSwitchView("menu")}
            className="z-10 bg-white text-[#1a1c1a] px-6 py-3 rounded-full text-xs sm:text-sm font-bold w-max hover:bg-[#faf9f6] transition-all shadow-md cursor-pointer flex items-center gap-1.5"
            id="offer-order-now-btn"
          >
            <span>Explore Menu & Order</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
