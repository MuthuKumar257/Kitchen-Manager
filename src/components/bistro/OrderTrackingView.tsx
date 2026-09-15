import { Receipt, CheckCheck, UtensilsCrossed, ShoppingBag, CheckCircle2, Phone, Headphones, ArrowRight, Clock, Store, Users, Bell } from "lucide-react";
import { ActiveCustomerOrder, BistroView } from "./bistroTypes";

interface OrderTrackingViewProps {
  order: ActiveCustomerOrder | null;
  onSwitchView: (view: BistroView) => void;
}

export default function OrderTrackingView({
  order,
  onSwitchView,
}: OrderTrackingViewProps) {
  // If no order exists yet, show default placeholder or demo order
  const displayOrder: ActiveCustomerOrder = order || {
    orderId: "POS-8842",
    status: "Preparing",
    estimatedMinutes: 15,
    items: [
      { name: "Hyderabadi Chicken Biriyani", qty: 1, price: 345 },
      { name: "Classic Butter Chicken", qty: 1, price: 395 },
      { name: "Butter Garlic Naan", qty: 2, price: 75 },
    ],
    total: 815,
    deliveryType: "dine_in",
    tableNo: "Table #4",
    placedAt: "Just now",
  };

  const isDineIn = displayOrder.deliveryType === "dine_in";

  const dineInSteps = [
    { label: "Order Placed", icon: Receipt },
    { label: "Kitchen Confirmed", icon: CheckCheck },
    { label: "Cooking", icon: UtensilsCrossed },
    { label: "Served at Table", icon: Bell },
    { label: "Completed", icon: CheckCircle2 },
  ];

  const takeawaySteps = [
    { label: "Order Placed", icon: Receipt },
    { label: "Confirmed", icon: CheckCheck },
    { label: "Preparing", icon: UtensilsCrossed },
    { label: "Ready for Pickup", icon: ShoppingBag },
    { label: "Completed", icon: CheckCircle2 },
  ];

  const steps = isDineIn ? dineInSteps : takeawaySteps;

  const getStepIndex = (status: string) => {
    switch (status) {
      case "Placed": return 0;
      case "Confirmed": return 1;
      case "Preparing": return 2;
      case "Ready for Pickup":
      case "Served at Table":
      case "Out for Delivery": return 3;
      case "Completed": return 4;
      default: return 2;
    }
  };

  const currentStep = getStepIndex(displayOrder.status);

  return (
    <div className="flex flex-col w-full max-w-4xl mx-auto px-4 sm:px-6 my-6 pb-20" id="view-tracking">
      {/* Header */}
      <div className="mb-6 text-center">
        <span className="bg-[#b1f0ce] text-[#0e5138] px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
          {isDineIn ? (
            <>
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Dine In Live Order Tracker</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Take Away Live Status</span>
            </>
          )}
        </span>
        <h1 className="font-headline text-3xl sm:text-4xl font-extrabold text-[#1a1c1a] mt-3">
          {isDineIn ? `Dine In Order #${displayOrder.orderId}` : `Take Away Order #${displayOrder.orderId}`}
        </h1>
        <p className="text-sm sm:text-base text-[#58413d] mt-1">
          {isDineIn ? (
            <>
              Assigned to <strong className="text-[#a83223] font-bold">{displayOrder.tableNo || "Table #4"}</strong> • Freshly served in ~<strong className="text-[#a83223] font-bold">{displayOrder.estimatedMinutes} mins</strong>
            </>
          ) : (
            <>
              Estimated pickup ready in <strong className="text-[#a83223] font-bold">{displayOrder.estimatedMinutes} mins</strong>
            </>
          )}
        </p>
      </div>

      {/* Main Tracker Card */}
      <div className="bg-[#f4f3f1] rounded-3xl p-6 sm:p-10 shadow-sm border border-[#efeeeb] flex flex-col gap-8">
        {/* Timeline Progression */}
        <div className="relative flex flex-col sm:flex-row justify-between items-center gap-6 sm:gap-2">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isPassed = idx < currentStep;
            const isCurrent = idx === currentStep;
            
            return (
              <div key={step.label} className="flex flex-col items-center text-center gap-2 z-10 w-24 sm:w-28">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    isCurrent
                      ? "w-14 h-14 bg-[#a83223] text-white shadow-md animate-pulse"
                      : isPassed
                      ? "bg-[#2c694e] text-white shadow-xs"
                      : "bg-[#e9e8e5] text-[#8c716c]"
                  }`}
                >
                  <Icon className={isCurrent ? "w-6 h-6" : "w-5 h-5"} />
                </div>
                <span
                  className={`text-xs font-bold ${
                    isCurrent
                      ? "text-[#a83223]"
                      : isPassed
                      ? "text-[#1a1c1a]"
                      : "text-[#8c716c]"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Order Summary Snapshot */}
        <div className="bg-white/80 rounded-2xl p-4 sm:p-5 border border-[#e9e8e5] flex flex-col gap-3">
          <div className="flex justify-between items-center text-xs font-bold text-[#58413d] border-b border-[#efeeeb] pb-2">
            <span className="flex items-center gap-1.5">
              {isDineIn ? (
                <>
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#a83223]" />
                  <span>Dine In Service Details ({displayOrder.tableNo || "Table #4"})</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5 text-[#a83223]" />
                  <span>Take Away Summary</span>
                </>
              )}
            </span>
            <span>Total: ₹{displayOrder.total.toFixed(2)}</span>
          </div>

          <div className="flex flex-col gap-1.5 text-xs text-[#1a1c1a]">
            {displayOrder.items.map((it, i) => (
              <div key={i} className="flex justify-between">
                <span>{it.qty}x {it.name}</span>
                <span className="font-semibold text-slate-700">₹{(it.price * it.qty).toFixed(2)}</span>
              </div>
            ))}
          </div>
          
          <div className="pt-2.5 border-t border-[#efeeeb] flex flex-col sm:flex-row justify-between gap-2 text-xs text-[#58413d]">
            {isDineIn ? (
              <>
                <div className="flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#a83223]" />
                  <span><strong>Seating:</strong> {displayOrder.tableNo || "Table #4"} (Indoor Dining)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-[#2c694e]" />
                  <span><strong>Service:</strong> Direct Table Service • TableOs</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#a83223]" />
                  <span><strong>Pickup Time:</strong> {displayOrder.pickupTime || "As soon as ready (~15-20 mins)"}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-[#2c694e]" />
                  <span><strong>Pickup Counter:</strong> TableOs, Connaught Place</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Support & Action Section */}
        <div className="border-t border-[#e9e8e5] pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#ffdad4] flex items-center justify-center text-[#a83223] shrink-0">
              <Headphones className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-headline font-bold text-sm text-[#1a1c1a]">
                {isDineIn ? "Need assistance at your table?" : "Need assistance with your pickup?"}
              </h4>
              <p className="text-xs text-[#58413d]">
                {isDineIn 
                  ? "Call your floor server for extra napkins, sauces, or instant reorders."
                  : "Call the bistro front desk to adjust pickup timing or ask questions."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="tel:+919876543210"
              className="bg-[#2c694e] text-white px-5 py-2.5 rounded-full text-xs font-bold hover:bg-[#23533e] transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{isDineIn ? "Call Waitstaff" : "Call Counter"}</span>
            </a>
            <button
              onClick={() => onSwitchView("menu")}
              className="bg-white text-slate-800 border border-slate-200 px-4 py-2.5 rounded-full text-xs font-bold hover:bg-slate-50 transition-colors shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <span>Order More</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
