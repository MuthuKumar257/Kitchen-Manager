import { useState, useEffect, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Utensils, ShoppingBag, User, Phone, Clock, QrCode, Banknote, ShieldCheck, CheckCircle2, AlertCircle, ChevronDown, Receipt } from "lucide-react";
import { PlacedOrder } from "../types";

interface OrderDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (orderDetails: OrderDetails) => void;
  totalAmount: number;
  defaultCustomerName?: string;
  defaultContactNumber?: string;
  defaultTableNumber?: string;
  activeExistingBill?: PlacedOrder | null;
}

export interface OrderDetails {
  serviceType: "dine-in" | "take-away";
  tableNumber?: string;
  customerName?: string;
  contactNumber?: string;
  pickupTime?: string;
  paymentMethod: "counter" | "scanner";
}

export const RESTAURANT_TABLES = [
  { id: "1", label: "Table 1 (Main Hall - 2 Seater)" },
  { id: "2", label: "Table 2 (Window Booth - 4 Seater)" },
  { id: "3", label: "Table 3 (Main Hall - 4 Seater)" },
  { id: "4", label: "Table 4 (Window Booth - 4 Seater)" },
  { id: "5", label: "Table 5 (Garden Patio - 6 Seater)" },
  { id: "6", label: "Table 6 (Garden Patio - 6 Seater)" },
  { id: "7", label: "Table 7 (Family Lounge - 8 Seater)" },
  { id: "8", label: "Table 8 (Family Lounge - 8 Seater)" },
  { id: "9", label: "Table 9 (Executive - 4 Seater)" },
  { id: "10", label: "Table 10 (Executive - 4 Seater)" },
  { id: "11", label: "Table 11 (Open Terrace - 4 Seater)" },
  { id: "12", label: "Table 12 (Open Terrace - 4 Seater)" },
  { id: "13", label: "Table 13 (Fine Dine - 2 Seater)" },
  { id: "14", label: "Table 14 (Fine Dine - 4 Seater)" },
  { id: "15", label: "Table 15 (Fine Dine - 6 Seater)" },
  { id: "16", label: "Table 16 (Premium Booth - 4 Seater)" },
  { id: "17", label: "Table 17 (VIP Cabin - 8 Seater)" },
  { id: "18", label: "Table 18 (VIP Cabin - 8 Seater)" },
  { id: "19", label: "Table 19 (Presidential - 10 Seater)" },
  { id: "20", label: "Table 20 (Banquet Table - 12 Seater)" },
  { id: "custom", label: "Other / Custom Table Number..." }
];

export default function OrderDetailsModal({
  isOpen,
  onClose,
  onConfirm,
  totalAmount,
  defaultCustomerName = "",
  defaultContactNumber = "",
  defaultTableNumber = "1",
  activeExistingBill
}: OrderDetailsModalProps) {
  const [serviceType, setServiceType] = useState<"dine-in" | "take-away">("dine-in");
  const [selectedTableOption, setSelectedTableOption] = useState<string>(defaultTableNumber || "1");
  const [customTableNumber, setCustomTableNumber] = useState("");
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [contactNumber, setContactNumber] = useState(defaultContactNumber);
  const [pickupTime, setPickupTime] = useState("As soon as possible (15-20 mins)");
  const [paymentMethod, setPaymentMethod] = useState<"counter" | "scanner">("counter");

  useEffect(() => {
    if (isOpen) {
      if (activeExistingBill) {
        setServiceType(activeExistingBill.serviceType || "dine-in");
        if (activeExistingBill.details?.customerName) setCustomerName(activeExistingBill.details.customerName);
        if (activeExistingBill.details?.contactNumber) setContactNumber(activeExistingBill.details.contactNumber);
        const tbl = activeExistingBill.details?.tableNumber || activeExistingBill.tableNumber;
        if (tbl) {
          const isStandard = RESTAURANT_TABLES.some(t => t.id === tbl);
          if (isStandard) {
            setSelectedTableOption(tbl);
            setCustomTableNumber("");
          } else {
            setSelectedTableOption("custom");
            setCustomTableNumber(tbl);
          }
        }
      } else {
        if (defaultCustomerName) setCustomerName(defaultCustomerName);
        if (defaultContactNumber) setContactNumber(defaultContactNumber);
        if (defaultTableNumber) {
          const isStandard = RESTAURANT_TABLES.some(t => t.id === defaultTableNumber);
          if (isStandard) {
            setSelectedTableOption(defaultTableNumber);
            setCustomTableNumber("");
          } else {
            setSelectedTableOption("custom");
            setCustomTableNumber(defaultTableNumber);
          }
        } else {
          setSelectedTableOption("1");
        }
      }
    }
  }, [isOpen, defaultCustomerName, defaultContactNumber, defaultTableNumber, activeExistingBill]);

  // Enforce online payment for takeaway
  const handleServiceTypeChange = (type: "dine-in" | "take-away") => {
    setServiceType(type);
    if (type === "take-away") {
      setPaymentMethod("scanner");
    } else {
      setPaymentMethod("counter");
    }
  };

  const effectiveTableNumber = selectedTableOption === "custom" ? customTableNumber.trim() : selectedTableOption;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (serviceType === "dine-in") {
      if (!effectiveTableNumber) {
        alert("Please select or enter a table number.");
        return;
      }
      onConfirm({
        serviceType,
        tableNumber: effectiveTableNumber,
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
                  Select your table and dining preferences
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                id="close-order-modal-btn"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              
              {/* Active Bill Consolidation Notice */}
              {activeExistingBill && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                      <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                      Adding to Same Active Bill
                    </span>
                    <span className="text-[10px] font-mono font-extrabold bg-emerald-200/80 text-emerald-900 px-2 py-0.5 rounded-md">
                      Bill #{activeExistingBill.order_number || activeExistingBill.id}
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    These items will be merged as <strong>Round {(activeExistingBill.rounds?.length || 1) + 1}</strong> into your running dining bill. You will receive one consolidated invoice.
                  </p>
                </div>
              )}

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
                      <p className="text-[10px] text-slate-400 mt-0.5">Select table from dropdown</p>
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
                    className="space-y-3.5"
                  >
                    {/* Table Dropdown Menu */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Select Table (Dropdown Menu) *
                        </label>
                        <span className="text-[10px] text-emerald-600 font-semibold">
                          Selected: Table #{effectiveTableNumber || "1"}
                        </span>
                      </div>
                      
                      <div className="relative">
                        <Utensils className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600 pointer-events-none" />
                        <select
                          value={selectedTableOption}
                          onChange={(e) => setSelectedTableOption(e.target.value)}
                          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/25 bg-slate-50/50 appearance-none cursor-pointer"
                          id="table-selection-dropdown"
                        >
                          <optgroup label="Standard Dining Hall & Window Booths">
                            {RESTAURANT_TABLES.slice(0, 4).map((tbl) => (
                              <option key={tbl.id} value={tbl.id}>
                                {tbl.label}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Garden Patio & Family Lounge">
                            {RESTAURANT_TABLES.slice(4, 8).map((tbl) => (
                              <option key={tbl.id} value={tbl.id}>
                                {tbl.label}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Executive & Open Terrace">
                            {RESTAURANT_TABLES.slice(8, 12).map((tbl) => (
                              <option key={tbl.id} value={tbl.id}>
                                {tbl.label}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Fine Dining, VIP Cabins & Suites">
                            {RESTAURANT_TABLES.slice(12, 20).map((tbl) => (
                              <option key={tbl.id} value={tbl.id}>
                                {tbl.label}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Other">
                            <option value="custom">Other / Custom Table Number...</option>
                          </optgroup>
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      </div>

                      {/* Custom Table Input if "custom" option is chosen */}
                      {selectedTableOption === "custom" && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="mt-2"
                        >
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            Enter Custom Table Identifier *
                          </label>
                          <input
                            type="text"
                            required
                            value={customTableNumber}
                            onChange={(e) => setCustomTableNumber(e.target.value)}
                            placeholder="e.g. VIP-2, Cabin-4, Rooftop-7"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/25 bg-white text-slate-900 font-semibold"
                            id="custom-table-number-input"
                          />
                        </motion.div>
                      )}
                    </div>

                    {/* Customer Info (Optional for Dine In) */}
                    <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Guest Name
                        </label>
                        <div className="relative">
                          <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="e.g. Rahul"
                            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 bg-slate-50/50"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Mobile Number
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="tel"
                            value={contactNumber}
                            onChange={(e) => setContactNumber(e.target.value)}
                            placeholder="10-digit mobile"
                            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 bg-slate-50/50"
                          />
                        </div>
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

