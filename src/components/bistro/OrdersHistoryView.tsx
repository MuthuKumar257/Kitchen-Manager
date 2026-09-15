import { PlacedOrder } from "../EditOrderModal";
import { BistroView } from "./bistroTypes";
import { RotateCcw, Calendar, UtensilsCrossed, ShoppingBag, Receipt } from "lucide-react";

interface OrdersHistoryViewProps {
  orders: PlacedOrder[];
  onReorder: (order: PlacedOrder) => void;
  onSwitchView: (view: BistroView) => void;
  onTrackOrder: (order: PlacedOrder) => void;
  onViewInvoice?: (order: PlacedOrder) => void;
}

export default function OrdersHistoryView({
  orders,
  onReorder,
  onTrackOrder,
  onViewInvoice,
}: OrdersHistoryViewProps) {
  // Demo fallback order if user has not placed one yet
  const displayOrders = orders.length > 0 ? orders : [
    {
      id: "ord-demo-8721",
      orderNo: "POS-8721",
      tableId: "Table 4",
      customerName: "Aarav Rastogi",
      status: "delivered" as const,
      timestamp: "14 October 2024, 8:45 PM",
      items: [
        { name: "Tandoori Paneer Tikka", qty: 1, price: 285 },
        { name: "Butter Garlic Naan", qty: 2, price: 75 },
        { name: "Dal Makhani", qty: 1, price: 260 },
      ],
      total: 695,
      deliveryType: "dine_in",
      serviceType: "dine-in",
    }
  ];

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 my-6 pb-20" id="view-orders">
      <div className="mb-6">
        <span className="text-[#a83223] text-xs font-bold uppercase tracking-wider">
          Past Culinary Journeys
        </span>
        <h1 className="font-headline text-3xl sm:text-4xl font-extrabold text-[#1a1c1a]">
          Order History
        </h1>
      </div>

      <div className="flex flex-col gap-4">
        {displayOrders.map((order, index) => {
          const isDelivered = order.status === "delivered" || order.status === "paid" || order.status === "settled" || order.status === "completed";
          const isPreparing = order.status === "preparing" || order.status === "in_kitchen";
          const isReady = order.status === "ready";
          const isDineIn = order.deliveryType === "dine_in" || order.serviceType === "dine-in" || !!order.tableId;

          const isPaid = Boolean(
            (order as any).settled === true ||
            (order as any).payment_status === "PAID" ||
            (order as any).paymentMethod === "UPI" ||
            (order as any).paymentMethod === "scanner" ||
            (order as any).details?.paymentMethod === "scanner" ||
            ((order as any).specialNotes && (order as any).specialNotes.includes("UPI Paid"))
          );

          return (
            <div
              key={order.id || index}
              className="bg-[#f4f3f1] rounded-2xl p-5 sm:p-6 shadow-xs border border-[#efeeeb] flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-sm transition-all"
            >
              <div className="flex flex-col gap-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-headline font-bold text-sm sm:text-base text-[#1a1c1a]">
                    #{order.orderNo || order.id?.slice(0, 8)}
                  </span>
                  
                  {/* Fulfillment Type Tag */}
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isDineIn 
                      ? "bg-[#2c694e]/10 text-[#2c694e] border border-[#2c694e]/20" 
                      : "bg-[#a83223]/10 text-[#a83223] border border-[#a83223]/20"
                  }`}>
                    {isDineIn ? (
                      <>
                        <UtensilsCrossed className="w-3 h-3" />
                        <span>Dine In ({order.tableId || "Table #4"})</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3 h-3" />
                        <span>Take Away</span>
                      </>
                    )}
                  </span>

                  {/* Status Tag */}
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isDelivered
                        ? "bg-[#b1f0ce] text-[#0e5138]"
                        : isPreparing
                        ? "bg-[#ffdad4] text-[#a83223] animate-pulse"
                        : "bg-[#ffdcbd] text-[#623f18]"
                    }`}
                  >
                    {isReady ? (isDineIn ? "Ready to Serve" : "Ready for Pickup") : order.status}
                  </span>

                  {/* Payment Status Tag */}
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    isPaid
                      ? "bg-emerald-100 text-emerald-900 border-emerald-300 font-extrabold"
                      : "bg-amber-100 text-amber-900 border-amber-300 font-semibold"
                  }`}>
                    {isPaid ? "✓ Paid Online / Settled" : "● Pay at Counter"}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#58413d]">
                  {order.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                </p>

                <div className="flex items-center gap-2 text-xs text-[#8c716c]">
                  <Calendar className="w-3 h-3" />
                  <span>{order.timestamp || "Recently"}</span>
                  <span>•</span>
                  <span className="font-bold text-[#a83223]">₹{order.total.toFixed(2)}</span>
                  <span>•</span>
                  <span>TableOs</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => onViewInvoice ? onViewInvoice(order as any) : onTrackOrder(order as any)}
                  className="px-3.5 py-2 rounded-full bg-[#2c694e] text-white text-xs font-bold hover:bg-[#1e4835] transition-colors cursor-pointer flex items-center justify-center gap-1.5 flex-1 md:flex-initial shadow-xs"
                  id={`view-invoice-btn-${order.id || index}`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>View Tax Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTrackOrder(order as any)}
                  className="px-3.5 py-2 rounded-full bg-[#e9e8e5] text-[#1a1c1a] text-xs font-bold hover:bg-[#e3e2e0] transition-colors cursor-pointer flex-1 md:flex-initial text-center"
                >
                  Live Status
                </button>
                <button
                  type="button"
                  onClick={() => onReorder(order as any)}
                  className="px-3.5 py-2 rounded-full bg-[#a83223] text-white text-xs font-bold hover:bg-[#c94a38] transition-colors cursor-pointer flex items-center justify-center gap-1.5 flex-1 md:flex-initial shadow-2xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reorder</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
