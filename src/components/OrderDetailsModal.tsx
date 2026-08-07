import { useState, useEffect, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Utensils, ShoppingBag, User, Phone, Clock, QrCode, Banknote, ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";

interface OrderDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (orderDetails: OrderDetails) => void;
  totalAmount: number;
  defaultCustomerName?: string;
  defaultContactNumber?: string;
}

export interface OrderDetails {
  serviceType: "dine-in" | "take-away";
  tableNumber?: string;
  customerName?: string;
  contactNumber?: string;
  pickupTime?: string;
  paymentMethod: "counter" | "scanner";
}

export default function OrderDetailsModal({
  isOpen,
  onClose,
  onConfirm,
  totalAmount,
  defaultCustomerName = "",
  defaultContactNumber = "",
}: OrderDetailsModalProps) {
  const [serviceType, setServiceType] = useState<"dine-in" | "take-away">("dine-in");
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [contactNumber, setContactNumber] = useState(defaultContactNumber);
  const [pickupTime, setPickupTime] = useState("As soon as possible (15-20 mins)");
  const [paymentMethod, setPaymentMethod] = useState<"counter" | "scanner">("counter");
  const [isQrPaid, setIsQrPaid] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (defaultCustomerName) setCustomerName(defaultCustomerName);
      if (defaultContactNumber) setContactNumber(defaultContactNumber);
    }
  }, [isOpen, defaultCustomerName, defaultContactNumber]);

  // Enforce online payment for takeaway
  const handleServiceTypeChange = (type: "dine-in" | "take-away") => {
    setServiceType(type);
    if (type === "take-away") {
      setPaymentMethod("scanner");
    } else {
      setPaymentMethod("counter");
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (serviceType === "dine-in") {
      if (!tableNumber.trim()) {
        alert("Please enter a table number.");
        return;
      }
      onConfirm({
        serviceType,
        tableNumber: tableNumber.trim(),
        customerName: customerName.trim() || undefined,
        contactNumber: contactNumber.trim() || undefined,
        paymentMethod,
      });
    } else {
      if (!customerName.trim()) {
        alert("Please enter your name.");
        return;
      }
      if (!contactNumber.trim()) {
        alert("Please enter your contact number.");
        return;
      }
      onConfirm({
        serviceType,
        customerName: customerName.trim(),
        contactNumber: contactNumber.trim(),
        pickupTime,
        paymentMethod: "scanner", // Take away requires online payment
      });
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto" id="order-details-modal">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        />

        {/* Modal container */}
        <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-xl transition-all w-full max-w-md border border-slate-100 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-sans tracking-tight">
                  Checkout Details
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Specify your service preference and payment method
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                id="close-order-modal-btn"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              
              {/* Service Type Switcher Buttons */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  1. Select Order Mode
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {/* Dine In Button */}
                  <button
                    type="button"
                    onClick={() => handleServiceTypeChange("dine-in")}
                    className={`p-3.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      serviceType === "dine-in"
                        ? "border-emerald-600 bg-emerald-50/40 ring-1.5 ring-emerald-600"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                    }`}
                    id="select-dine-in-btn"
                  >
                    <div className={`p-2 rounded-lg w-fit ${
                      serviceType === "dine-in" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                    }`}>
                      <Utensils className="h-4 w-4" />
                    </div>
                    <div className="mt-2">
                      <p className={`font-bold text-xs ${
                        serviceType === "dine-in" ? "text-emerald-900" : "text-slate-700"
                      }`}>Dine In</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Eat at our tables</p>
                    </div>
                  </button>

                  {/* Take Away Button */}
                  <button
                    type="button"
                    onClick={() => handleServiceTypeChange("take-away")}
                    className={`p-3.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      serviceType === "take-away"
                        ? "border-emerald-600 bg-emerald-50/40 ring-1.5 ring-emerald-600"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                    }`}
                    id="select-take-away-btn"
                  >
                    <div className={`p-2 rounded-lg w-fit ${
                      serviceType === "take-away" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                    }`}>
                      <ShoppingBag className="h-4 w-4" />
                    </div>
                    <div className="mt-2">
                      <p className={`font-bold text-xs ${
                        serviceType === "take-away" ? "text-emerald-900" : "text-slate-700"
                      }`}>Take Away</p>
                      <p className="text-[10px] text-amber-600 font-semibold mt-0.5">Online Payment Only</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Conditional Service Inputs */}
              <AnimatePresence mode="wait">
                {serviceType === "dine-in" ? (
                  <motion.div
                    key="dine-in-inputs"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-3"
                  >
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Table Number *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                          #
                        </span>
                        <input
                          type="text"
                          required
                          value={tableNumber}
                          onChange={(e) => setTableNumber(e.target.value)}
                          placeholder="e.g. 5, 12, VIP-1"
                          className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/25 bg-slate-50/50 text-slate-900 font-semibold"
                          id="table-number-input"
                        />
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="take-away-inputs"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-3"
                  >
                    {/* Customer Name */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Your Name *
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Enter your name"
                          className="w-full pl-8.5 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/25 bg-slate-50/50 text-slate-900 font-semibold"
                          id="customer-name-input"
                        />
                      </div>
                    </div>

                    {/* Contact Number */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Contact Number *
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="tel"
                          required
                          value={contactNumber}
                          onChange={(e) => setContactNumber(e.target.value)}
                          placeholder="Enter 10-digit mobile"
                          className="w-full pl-8.5 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/25 bg-slate-50/50 text-slate-900 font-semibold"
                          id="contact-number-input"
                        />
                      </div>
                    </div>

                    {/* Estimated Pickup Time */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Estimated Pickup Time
                      </label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <select
                          value={pickupTime}
                          onChange={(e) => setPickupTime(e.target.value)}
                          className="w-full pl-8.5 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/25 bg-slate-50/50 text-slate-900 font-semibold appearance-none cursor-pointer"
                          id="pickup-time-select"
                        >
                          <option value="As soon as possible (15-20 mins)">As soon as possible (15-20 mins)</option>
                          <option value="In 30 minutes">In 30 minutes</option>
                          <option value="In 45 minutes">In 45 minutes</option>
                          <option value="In 1 hour">In 1 hour</option>
                        </select>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Order Total Notice */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Grand Total (incl. GST)</span>
                <span className="font-extrabold text-emerald-700 font-mono text-sm">
                  ₹{totalAmount.toFixed(2)}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-xl transition-all cursor-pointer text-center"
                  id="cancel-order-details-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer text-center flex items-center justify-center gap-1.5"
                  id="confirm-place-order-btn"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Confirm & Place Order
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}

