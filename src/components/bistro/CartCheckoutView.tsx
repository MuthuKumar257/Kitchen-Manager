import { useState, FormEvent, useEffect } from "react";
import { 
  Plus, Minus, Trash2, CheckCircle, Tag, ShoppingBag, Phone, User, 
  Mail, Clock, ShieldCheck, AlertCircle, Edit3, Check, LogIn, UserPlus, 
  Store, UtensilsCrossed, FileText, Users, QrCode, Banknote, ArrowRight
} from "lucide-react";
import { BistroCartItem } from "./bistroTypes";
import { CustomerProfile } from "../CustomerLoginModal";
import UpiPaymentGatewayModal, { UpiPaymentDetails } from "./UpiPaymentGatewayModal";

export interface PlaceOrderDetails {
  fulfillmentType: "dine_in" | "takeaway";
  tableNo?: string;
  guestCount?: number;
  pickupTime?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  specialNotes?: string;
  paymentMethod: string;
  subtotal: number;
  gst: number;
  deliveryFee: number;
  discount: number;
  grandTotal: number;
}

interface CartCheckoutViewProps {
  isPrepaidOnly?: boolean;
  cart: BistroCartItem[];
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  appliedCoupon: string | null;
  onApplyCoupon: (code: string) => boolean;
  customerProfile: CustomerProfile | null;
  onOpenAuthPage: (mode: "signin" | "signup") => void;
  onPlaceOrder: (details: PlaceOrderDetails) => void;
  isSubmitting?: boolean;
}

const PICKUP_TIME_OPTIONS = [
  "ASAP",
  "In 15–20 mins",
  "In 30 mins",
  "In 45 mins",
  "In 1 hour",
  "Custom Time",
];

const TABLE_OPTIONS = [
  "Table #1", "Table #2", "Table #3", "Table #4",
  "Table #5", "Table #6", "Table #7", "Table #8",
  "Table #9", "Table #10", "Table #11", "Table #12",
];

const GUEST_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 8];

export default function CartCheckoutView({
  isPrepaidOnly = false,
  cart,
  onUpdateQty,
  onRemoveItem,
  appliedCoupon,
  onApplyCoupon,
  customerProfile,
  onOpenAuthPage,
  onPlaceOrder,
  isSubmitting = false,
}: CartCheckoutViewProps) {
  // Fulfillment Type: Dine In or Take Away
  const [fulfillmentType, setFulfillmentType] = useState<"dine_in" | "takeaway">("dine_in");

  // Dine In State
  const [selectedTable, setSelectedTable] = useState<string>("Table #4");
  const [guestCount, setGuestCount] = useState<number>(2);
  const [dineInNotes, setDineInNotes] = useState<string>("");

  // Take Away State
  const [selectedPickupTime, setSelectedPickupTime] = useState<string>("ASAP");
  const [customPickupTime, setCustomPickupTime] = useState<string>("");
  const [takeawayNotes, setTakeawayNotes] = useState<string>("");
  const [needCutlery, setNeedCutlery] = useState<boolean>(true);

  // Customer Contact info state initialized from customerProfile
  const [customerName, setCustomerName] = useState<string>(customerProfile?.name || "");
  const [customerPhone, setCustomerPhone] = useState<string>(
    customerProfile?.phone || customerProfile?.contactNumber || ""
  );
  const [customerEmail, setCustomerEmail] = useState<string>(customerProfile?.email || "");

  // Error and manual editing states
  const [phoneError, setPhoneError] = useState<string>("");
  const [nameError, setNameError] = useState<string>("");
  const [isEditingFetchedDetails, setIsEditingFetchedDetails] = useState<boolean>(false);

  // Billing and Payment states - Strictly 2 options: "UPI" and "Pay at Counter"
  const [couponInput, setCouponInput] = useState<string>("");
  const [couponError, setCouponError] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Pay at Counter">("UPI");
  const [isUpiGatewayOpen, setIsUpiGatewayOpen] = useState<boolean>(false);

  // Auto-switch payment mode to UPI when manager activates Prepaid Mode
  useEffect(() => {
    if (isPrepaidOnly) {
      setPaymentMethod("UPI");
    }
  }, [isPrepaidOnly]);

  // Keep state synchronized whenever customerProfile updates (e.g. after login)
  useEffect(() => {
    if (customerProfile) {
      if (customerProfile.name) {
        setCustomerName(customerProfile.name);
      }
      if (customerProfile.phone || customerProfile.contactNumber) {
        setCustomerPhone(customerProfile.phone || customerProfile.contactNumber || "");
      }
      if (customerProfile.email) {
        setCustomerEmail(customerProfile.email);
      }
    }
  }, [customerProfile]);

  // Determine what is already available and what is missing
  const cleanPhone = customerPhone.replace(/\D/g, "");
  const hasValidPhone = cleanPhone.length >= 10;
  const hasValidName = customerName.trim().length > 0;
  const isProfileIncomplete = !hasValidPhone || !hasValidName;

  const totalItemsCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const gst = subtotal * 0.05;
  const deliveryFee = 0; // Free for both Dine In & Take Away
  
  let discount = 0;
  if (appliedCoupon === "FESTIVE10") {
    discount = subtotal * 0.1;
  }

  const grandTotal = Math.max(0, subtotal + gst + deliveryFee - discount);

  const effectivePickupTime = selectedPickupTime === "Custom Time" 
    ? (customPickupTime.trim() || "Custom Time (Specified at Counter)")
    : selectedPickupTime;

  const handleApplyCoupon = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = couponInput.trim().toUpperCase();
    if (!cleanCode) return;
    const success = onApplyCoupon(cleanCode);
    if (!success) {
      setCouponError("Invalid coupon code. Try 'FESTIVE10'.");
    } else {
      setCouponError("");
    }
  };

  const getOrderPayload = (extraNotes?: string): PlaceOrderDetails => {
    let finalNotes = "";
    if (fulfillmentType === "dine_in") {
      finalNotes = [
        `Party of ${guestCount} guest(s)`,
        dineInNotes.trim(),
        extraNotes?.trim(),
      ].filter(Boolean).join(" | ");
    } else {
      finalNotes = [
        takeawayNotes.trim(),
        needCutlery ? "Include eco-cutlery & napkins" : "No cutlery needed (Eco-friendly)",
        extraNotes?.trim(),
      ].filter(Boolean).join(" | ");
    }

    return {
      fulfillmentType,
      tableNo: fulfillmentType === "dine_in" ? selectedTable : undefined,
      guestCount: fulfillmentType === "dine_in" ? guestCount : undefined,
      pickupTime: fulfillmentType === "takeaway" ? effectivePickupTime : undefined,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim() || undefined,
      specialNotes: finalNotes,
      paymentMethod,
      subtotal,
      gst,
      deliveryFee,
      discount,
      grandTotal,
    };
  };

  const handleInitiateOrder = () => {
    if (cart.length === 0) return;

    // Requirement: Strictly require Sign In before ordering (No guest checkout)
    if (!customerProfile) {
      onOpenAuthPage("signin");
      return;
    }

    // Validate Required details
    let hasError = false;

    if (!customerName.trim()) {
      setNameError("Please enter your name for order identification.");
      hasError = true;
    } else {
      setNameError("");
    }

    if (!customerPhone.trim()) {
      setPhoneError("Mobile number is required for order updates and digital invoice.");
      hasError = true;
    } else if (cleanPhone.length < 10) {
      setPhoneError("Please enter a valid 10-digit mobile number.");
      hasError = true;
    } else {
      setPhoneError("");
    }

    if (hasError) {
      setIsEditingFetchedDetails(true);
      return;
    }

    // If user updated phone in checkout and had none, update localStorage
    if (customerProfile && !customerProfile.phone && customerPhone.trim()) {
      try {
        const updated = { ...customerProfile, phone: customerPhone.trim() };
        localStorage.setItem("customer_profile", JSON.stringify(updated));
      } catch {
        // ignore
      }
    }

    // User requirement: "if payment method was upi go to payment gateway"
    if (paymentMethod === "UPI") {
      setIsUpiGatewayOpen(true);
      return;
    }

    // Otherwise (Pay at Counter) -> Place order directly
    const payload = getOrderPayload("Payment: Pay at Counter (Pending)");
    onPlaceOrder(payload);
  };

  const handleUpiGatewaySuccess = (paymentDetails: UpiPaymentDetails) => {
    setIsUpiGatewayOpen(false);
    const payload = getOrderPayload(`UPI Paid Ref: ${paymentDetails.transactionId} | Gateway: FastUPI`);
    onPlaceOrder(payload);
  };

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 my-4 pb-20" id="view-cart">
      <div className="mb-6">
        <span className="text-[#a83223] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
          {fulfillmentType === "dine_in" ? (
            <>
              <UtensilsCrossed className="w-4 h-4" />
              <span>Dine In Table Ordering</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-4 h-4" />
              <span>Express Take Away Ordering</span>
            </>
          )}
        </span>
        <h1 className="font-headline text-2xl sm:text-4xl font-extrabold text-[#1a1c1a] mt-1">
          Review & Place Order
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Items, Fulfillment Mode & User Details */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* 1. Selected Dishes Card */}
          <div className="bg-[#f4f3f1] rounded-2xl p-5 sm:p-6 shadow-xs border border-[#efeeeb] flex flex-col gap-4">
            <h2 className="font-headline font-bold text-lg text-[#1a1c1a] border-b border-[#e9e8e5] pb-3 flex items-center justify-between" id="cart-item-count-heading">
              <span>Selected Dishes ({totalItemsCount})</span>
              <span className="text-xs text-[#58413d] font-normal">
                {fulfillmentType === "dine_in" ? "Prepared fresh for your table" : "Packaged fresh for pickup"}
              </span>
            </h2>

            {cart.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-[#58413d] text-sm">
                  Your cart is empty. Explore our menu to add royal appetizers & mains!
                </p>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-[#e9e8e5]" id="cart-items-container">
                {cart.map((item, index) => (
                  <div key={`${item.id}-${index}`} className="flex justify-between items-center py-3.5 gap-3">
                    <div className="flex items-center gap-3">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover border border-[#e9e8e5]"
                        />
                      )}
                      <div>
                        <h4 className="font-headline font-bold text-sm sm:text-base text-[#1a1c1a]">
                          {item.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-bold text-[#a83223]">
                            ₹{item.price}
                          </span>
                          {item.spiceLevel && (
                            <span className="text-[10px] bg-[#e9e8e5] text-[#58413d] px-2 py-0.5 rounded-md font-semibold">
                              {item.spiceLevel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 bg-[#e9e8e5] px-3 py-1 rounded-full border border-[#e3e2e0]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(index, -1)}
                          className="text-[#1a1c1a] hover:text-[#a83223] font-bold cursor-pointer p-0.5"
                          title="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold text-[#1a1c1a] min-w-[16px] text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(index, 1)}
                          className="text-[#1a1c1a] hover:text-[#a83223] font-bold cursor-pointer p-0.5"
                          title="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(index)}
                        className="text-[#8c716c] hover:text-[#a83223] p-1.5 cursor-pointer rounded-lg hover:bg-rose-50 transition-colors"
                        title="Remove dish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Order Fulfillment Options: Dine In OR Take Away */}
          <div className="bg-[#f4f3f1] rounded-2xl p-5 sm:p-6 shadow-xs border border-[#efeeeb] flex flex-col gap-5">
            <div className="border-b border-[#e9e8e5] pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-headline font-bold text-lg text-[#1a1c1a]">
                  Choose Order Fulfillment
                </h2>
                <p className="text-xs text-[#58413d] mt-0.5">
                  Select whether you are dining inside our bistro or picking up to take away
                </p>
              </div>
              <span className="bg-[#b1f0ce] text-[#0e5138] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 w-max">
                <Check className="w-3.5 h-3.5" />
                <span>Zero Extra Service Fee</span>
              </span>
            </div>

            {/* Fulfillment Mode Toggle Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" id="fulfillment-type-tabs">
              {/* Dine In Tab */}
              <button
                type="button"
                onClick={() => setFulfillmentType("dine_in")}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 relative ${
                  fulfillmentType === "dine_in"
                    ? "bg-[#2c694e] text-white border-[#2c694e] shadow-sm"
                    : "bg-[#efeeeb] text-[#1a1c1a] border-[#e3e2e0] hover:bg-[#e9e8e5]"
                }`}
                id="btn-select-dine-in"
              >
                <div className={`p-2.5 rounded-xl shrink-0 ${
                  fulfillmentType === "dine_in" ? "bg-white/20 text-white" : "bg-white text-[#a83223] shadow-2xs"
                }`}>
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5 font-bold text-sm sm:text-base">
                    <span>Dine In</span>
                    {fulfillmentType === "dine_in" && <Check className="w-4 h-4 ml-1" />}
                  </div>
                  <span className={`text-xs mt-0.5 leading-relaxed ${
                    fulfillmentType === "dine_in" ? "text-white/90" : "text-[#58413d]"
                  }`}>
                    Enjoy served fresh right at your table in the bistro
                  </span>
                </div>
              </button>

              {/* Take Away Tab */}
              <button
                type="button"
                onClick={() => setFulfillmentType("takeaway")}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 relative ${
                  fulfillmentType === "takeaway"
                    ? "bg-[#2c694e] text-white border-[#2c694e] shadow-sm"
                    : "bg-[#efeeeb] text-[#1a1c1a] border-[#e3e2e0] hover:bg-[#e9e8e5]"
                }`}
                id="btn-select-takeaway"
              >
                <div className={`p-2.5 rounded-xl shrink-0 ${
                  fulfillmentType === "takeaway" ? "bg-white/20 text-white" : "bg-white text-[#a83223] shadow-2xs"
                }`}>
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5 font-bold text-sm sm:text-base">
                    <span>Take Away</span>
                    {fulfillmentType === "takeaway" && <Check className="w-4 h-4 ml-1" />}
                  </div>
                  <span className={`text-xs mt-0.5 leading-relaxed ${
                    fulfillmentType === "takeaway" ? "text-white/90" : "text-[#58413d]"
                  }`}>
                    Packed fresh for quick pickup at the front counter
                  </span>
                </div>
              </button>
            </div>

            {/* FULFILLMENT FORM: DINE IN DETAILS */}
            {fulfillmentType === "dine_in" && (
              <div className="bg-white/90 rounded-2xl p-4 sm:p-5 border border-[#e9e8e5] flex flex-col gap-4 animate-in fade-in duration-200" id="dine-in-details-section">
                {/* Table Number Selector */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#1a1c1a] flex items-center gap-1.5">
                      <UtensilsCrossed className="w-4 h-4 text-[#a83223]" />
                      <span>Select Table Number</span>
                    </label>
                    <span className="text-[11px] text-[#58413d]">Check your physical table stand</span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {TABLE_OPTIONS.map((table) => {
                      const isSelected = selectedTable === table;
                      return (
                        <button
                          key={table}
                          type="button"
                          onClick={() => setSelectedTable(table)}
                          className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all text-center border cursor-pointer ${
                            isSelected
                              ? "bg-[#a83223] text-white border-[#a83223] shadow-xs"
                              : "bg-[#efeeeb] text-[#1a1c1a] border-[#e3e2e0] hover:bg-[#e9e8e5]"
                          }`}
                        >
                          {table}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Number of Guests */}
                <div className="flex flex-col gap-2 pt-2 border-t border-[#efeeeb]">
                  <label className="text-xs font-bold text-[#1a1c1a] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#2c694e]" />
                    <span>Number of Guests (Seating)</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {GUEST_COUNT_OPTIONS.map((count) => {
                      const isSelected = guestCount === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setGuestCount(count)}
                          className={`w-10 h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center border cursor-pointer ${
                            isSelected
                              ? "bg-[#2c694e] text-white border-[#2c694e] shadow-xs"
                              : "bg-[#efeeeb] text-[#1a1c1a] border-[#e3e2e0] hover:bg-[#e9e8e5]"
                          }`}
                        >
                          {count === 8 ? "8+" : count}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dine-In Special Instructions */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-[#efeeeb]">
                  <label className="text-xs font-bold text-[#1a1c1a] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-slate-500" />
                    <span>Special Table / Kitchen Requests (Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={dineInNotes}
                    onChange={(e) => setDineInNotes(e.target.value)}
                    placeholder="e.g., Serve mocktails first, high chair needed, extra spicy mint dip"
                    className="w-full p-2.5 bg-[#efeeeb] border border-[#e3e2e0] rounded-xl text-xs text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                    id="dine-in-notes-input"
                  />
                </div>
              </div>
            )}

            {/* FULFILLMENT FORM: TAKE AWAY DETAILS */}
            {fulfillmentType === "takeaway" && (
              <div className="bg-white/90 rounded-2xl p-4 sm:p-5 border border-[#e9e8e5] flex flex-col gap-4 animate-in fade-in duration-200" id="takeaway-details-section">
                {/* Preferred Pickup Time Selector */}
                <div className="flex flex-col gap-2.5">
                  <label className="text-xs font-bold text-[#1a1c1a] flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#a83223]" />
                    <span>Select Preferred Take Away / Pickup Time</span>
                  </label>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {PICKUP_TIME_OPTIONS.map((timeOption) => {
                      const isSelected = selectedPickupTime === timeOption;
                      return (
                        <button
                          key={timeOption}
                          type="button"
                          onClick={() => setSelectedPickupTime(timeOption)}
                          className={`p-2.5 sm:p-3 rounded-xl text-xs font-semibold transition-all text-left flex items-center justify-between border cursor-pointer ${
                            isSelected
                              ? "bg-[#2c694e] text-white border-[#2c694e] shadow-xs"
                              : "bg-[#efeeeb] text-[#1a1c1a] border-[#e3e2e0] hover:bg-[#e9e8e5]"
                          }`}
                        >
                          <span className="truncate">{timeOption}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>

                  {selectedPickupTime === "Custom Time" && (
                    <div className="mt-2 flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-[#58413d]">Specify Custom Pickup Time</label>
                      <input
                        type="text"
                        value={customPickupTime}
                        onChange={(e) => setCustomPickupTime(e.target.value)}
                        placeholder="e.g. 7:45 PM or After 20 minutes"
                        className="w-full p-2.5 bg-[#efeeeb] border border-[#e3e2e0] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                      />
                    </div>
                  )}
                </div>

                {/* Special Takeaway Instructions & Cutlery */}
                <div className="pt-3 border-t border-[#efeeeb] flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#1a1c1a] flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-slate-500" />
                      <span>Special Take Away Notes (Optional)</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-[#58413d] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={needCutlery}
                        onChange={(e) => setNeedCutlery(e.target.checked)}
                        className="accent-[#a83223] rounded"
                      />
                      <span>Include cutlery & napkins</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={takeawayNotes}
                    onChange={(e) => setTakeawayNotes(e.target.value)}
                    placeholder="e.g., Pack extra green chutney, spicy mint sauce, call on arrival"
                    className="w-full p-2.5 bg-[#efeeeb] border border-[#e3e2e0] rounded-xl text-xs text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                    id="takeaway-notes-input"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. Customer Authentication & Auto-Fetched Account Details Card */}
          {!customerProfile ? (
            // NOT LOGGED IN: Prominently require Sign In / Account Creation before ordering
            <div className="bg-gradient-to-br from-[#ffdad4]/60 to-[#f4f3f1] rounded-2xl p-6 shadow-sm border border-[#ffdad4] flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#a83223] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <LogIn className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline font-bold text-base text-[#1a1c1a]">
                    Sign In Required to Place {fulfillmentType === "dine_in" ? "Dine In" : "Take Away"} Order
                  </h3>
                  <p className="text-xs text-[#58413d] mt-1 leading-relaxed">
                    To connect your order to the live kitchen and receive digital billing updates, please sign in or create an account. Guest checkout is disabled.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenAuthPage("signin")}
                  className="bg-[#a83223] text-white px-5 py-2.5 rounded-full text-xs font-bold hover:bg-[#c94a38] transition-all flex items-center gap-2 shadow-xs cursor-pointer"
                  id="checkout-signin-btn"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In to Your Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuthPage("signup")}
                  className="bg-white text-[#1a1c1a] border border-[#e3e2e0] px-5 py-2.5 rounded-full text-xs font-bold hover:bg-slate-50 transition-all flex items-center gap-2 shadow-xs cursor-pointer"
                  id="checkout-signup-btn"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Create New Account</span>
                </button>
              </div>
            </div>
          ) : (
            // LOGGED IN: Auto-fetch details & ask ONLY for missing information
            <div className="bg-[#f4f3f1] rounded-2xl p-5 sm:p-6 shadow-xs border border-[#efeeeb] flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-[#e9e8e5] pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#2c694e]" />
                  <div>
                    <h2 className="font-headline font-bold text-base sm:text-lg text-[#1a1c1a]">
                      Customer Information
                    </h2>
                    <p className="text-xs text-[#58413d]">
                      {isProfileIncomplete 
                        ? "Account connected — please provide missing contact info below." 
                        : "Automatically fetched from your verified account."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="bg-[#b1f0ce] text-[#0e5138] px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>Logged In</span>
                  </span>
                  {!isProfileIncomplete && (
                    <button
                      type="button"
                      onClick={() => setIsEditingFetchedDetails((prev) => !prev)}
                      className="text-xs text-[#a83223] font-semibold hover:underline flex items-center gap-1 cursor-pointer ml-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{isEditingFetchedDetails ? "Done" : "Edit"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* View 1: When all details are fetched & user is not editing */}
              {!isProfileIncomplete && !isEditingFetchedDetails ? (
                <div className="bg-white/80 rounded-xl p-4 border border-[#e9e8e5] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="flex flex-col gap-1">
                    <span className="text-[#8c716c] font-medium flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-[#a83223]" /> Full Name
                    </span>
                    <span className="font-bold text-[#1a1c1a]">{customerName || "—"}</span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[#8c716c] font-medium flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#2c694e]" /> Mobile Number
                    </span>
                    <span className="font-bold text-[#1a1c1a]">{customerPhone || "—"}</span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[#8c716c] font-medium flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-blue-600" /> Email Address
                    </span>
                    <span className="font-bold text-[#1a1c1a] truncate">{customerEmail || "—"}</span>
                  </div>
                </div>
              ) : (
                /* View 2: When a required detail is missing OR customer clicked Edit */
                <div className="flex flex-col gap-4">
                  {isProfileIncomplete && (
                    <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>Please complete the highlighted required fields for order billing and updates.</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Customer Name */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#1a1c1a]">Customer Name *</label>
                        {!customerProfile.name && <span className="text-[10px] text-[#a83223] font-bold">Required</span>}
                      </div>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => {
                            setCustomerName(e.target.value);
                            if (nameError) setNameError("");
                          }}
                          placeholder="Your full name"
                          className={`w-full pl-9 pr-3 py-2.5 bg-[#efeeeb] border rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 ${
                            nameError ? "border-rose-400 ring-2 ring-rose-200 bg-rose-50/40" : "border-[#e3e2e0] focus:ring-[#a83223]"
                          }`}
                          id="checkout-customer-name"
                        />
                      </div>
                      {nameError && <span className="text-[11px] text-rose-600 font-semibold">{nameError}</span>}
                    </div>

                    {/* Customer Mobile Number */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#1a1c1a]">Mobile Number *</label>
                        <span className="text-[10px] font-bold text-[#a83223]">Required (10 digits)</span>
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => {
                            setCustomerPhone(e.target.value);
                            if (phoneError) setPhoneError("");
                          }}
                          placeholder="10-digit mobile number"
                          className={`w-full pl-9 pr-3 py-2.5 bg-[#efeeeb] border rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 ${
                            phoneError ? "border-rose-400 ring-2 ring-rose-200 bg-rose-50/40" : "border-[#e3e2e0] focus:ring-[#a83223]"
                          }`}
                          id="checkout-customer-phone"
                        />
                      </div>
                      {phoneError && <span className="text-[11px] text-rose-600 font-semibold">{phoneError}</span>}
                    </div>
                  </div>

                  {/* Optional Email Address */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#1a1c1a]">Email Address (Optional for E-Receipt)</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="your.email@example.com"
                        className="w-full pl-9 pr-3 py-2.5 bg-[#efeeeb] border border-[#e3e2e0] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                        id="checkout-customer-email"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Bill Details & Payment */}
        <div className="flex flex-col gap-6">
          <div className="bg-[#f4f3f1] rounded-2xl p-5 sm:p-6 shadow-xs border border-[#efeeeb] flex flex-col gap-4 sticky top-24">
            <h2 className="font-headline font-bold text-lg text-[#1a1c1a] border-b border-[#e9e8e5] pb-3 flex items-center justify-between">
              <span>Bill Summary</span>
              <span className="text-xs font-normal text-[#58413d]">
                {fulfillmentType === "dine_in" ? selectedTable : "Take Away"}
              </span>
            </h2>

            <div className="flex flex-col gap-2.5 text-xs sm:text-sm text-[#58413d]">
              <div className="flex justify-between">
                <span>Item Total</span>
                <span className="font-semibold text-[#1a1c1a]" id="bill-subtotal">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST (5%)</span>
                <span className="font-semibold text-[#1a1c1a]" id="bill-gst">₹{gst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>{fulfillmentType === "dine_in" ? "Table Service" : "Take Away Packaging"}</span>
                <span className="font-semibold text-[#2c694e]">FREE</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-[#2c694e] font-bold" id="discount-row">
                  <span>Discount ({appliedCoupon || "COUPON"})</span>
                  <span id="bill-discount">-₹{discount.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="flex justify-between font-headline font-bold text-lg text-[#1a1c1a] border-t border-[#e9e8e5] pt-3">
              <span>Grand Total</span>
              <span className="text-[#a83223]" id="bill-grand-total">₹{grandTotal.toFixed(2)}</span>
            </div>

            {/* Coupon Code Form */}
            <form onSubmit={handleApplyCoupon} className="flex flex-col gap-1 mt-1">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter FESTIVE10"
                  className="flex-grow p-2 bg-[#efeeeb] border border-[#e3e2e0] rounded-xl text-xs uppercase font-bold text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                  id="coupon-input"
                />
                <button
                  type="submit"
                  className="bg-[#2c694e] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#23533e] transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {couponError && <span className="text-xs text-rose-600 font-medium">{couponError}</span>}
              {appliedCoupon && (
                <span className="text-xs text-[#2c694e] font-bold flex items-center gap-1">
                  <Tag className="w-3 h-3" /> Coupon {appliedCoupon} applied! (10% OFF)
                </span>
              )}
            </form>

            {/* Payment Method Selector - Strictly 2 Options: UPI and Pay at Counter */}
            <div className="flex flex-col gap-2 mt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#1a1c1a]">Payment Method</label>
                <span className="text-[10px] text-[#6b7280] font-medium">Select payment mode</span>
              </div>

              {isPrepaidOnly && (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-2.5 text-xs flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    <strong>Prepaid Mode Active:</strong> Payment before order placement is enforced by restaurant policy.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* 1. UPI Option */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                    paymentMethod === "UPI"
                      ? "bg-white border-[#2c694e] text-[#1a1c1a] shadow-xs ring-1 ring-[#2c694e]/30"
                      : "bg-[#efeeeb] border-[#e3e2e0] text-[#58413d] hover:bg-[#e9e8e5]"
                  }`}
                  id="payment-opt-upi"
                >
                  <div className={`p-2 rounded-xl shrink-0 ${
                    paymentMethod === "UPI" ? "bg-[#2c694e] text-white" : "bg-white text-slate-600 shadow-2xs"
                  }`}>
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">UPI (Pay Now)</span>
                      {paymentMethod === "UPI" && <Check className="w-3.5 h-3.5 text-[#2c694e]" />}
                    </div>
                    <p className="text-[10px] text-[#6b7280] mt-0.5 leading-tight">
                      GPay, PhonePe, Paytm, QR
                    </p>
                  </div>
                </button>

                {/* 2. Pay at Counter Option */}
                <button
                  type="button"
                  onClick={() => {
                    if (isPrepaidOnly) return;
                    setPaymentMethod("Pay at Counter");
                  }}
                  disabled={isPrepaidOnly}
                  className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 ${
                    isPrepaidOnly
                      ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60"
                      : paymentMethod === "Pay at Counter"
                      ? "bg-white border-[#2c694e] text-[#1a1c1a] shadow-xs ring-1 ring-[#2c694e]/30 cursor-pointer"
                      : "bg-[#efeeeb] border-[#e3e2e0] text-[#58413d] hover:bg-[#e9e8e5] cursor-pointer"
                  }`}
                  id="payment-opt-counter"
                >
                  <div className={`p-2 rounded-xl shrink-0 ${
                    isPrepaidOnly
                      ? "bg-slate-200 text-slate-400"
                      : paymentMethod === "Pay at Counter"
                      ? "bg-[#2c694e] text-white"
                      : "bg-white text-slate-600 shadow-2xs"
                  }`}>
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">Pay at Counter</span>
                      {isPrepaidOnly ? (
                        <span className="text-[9px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">
                          Disabled
                        </span>
                      ) : paymentMethod === "Pay at Counter" && (
                        <Check className="w-3.5 h-3.5 text-[#2c694e]" />
                      )}
                    </div>
                    <p className="text-[10px] text-[#6b7280] mt-0.5 leading-tight">
                      {isPrepaidOnly ? "Disabled (Prepaid Mode Active)" : "Cash or Card at desk"}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Place Order Button */}
            {!customerProfile ? (
              <button
                type="button"
                onClick={() => onOpenAuthPage("signin")}
                disabled={cart.length === 0}
                className="w-full bg-[#a83223] text-white py-3.5 rounded-full font-bold text-sm hover:bg-[#c94a38] disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer mt-2"
                id="place-order-btn"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In to Place Order</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleInitiateOrder}
                disabled={cart.length === 0 || isSubmitting}
                className="w-full bg-[#a83223] text-white py-3.5 rounded-full font-bold text-sm hover:bg-[#c94a38] disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer mt-2"
                id="place-order-btn"
              >
                {paymentMethod === "UPI" ? (
                  <>
                    <QrCode className="w-4 h-4" />
                    <span>Proceed to UPI Payment Gateway</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>
                      {isSubmitting 
                        ? `Placing ${fulfillmentType === "dine_in" ? "Dine In" : "Take Away"} Order...` 
                        : `Confirm & Place Order (Pay at Counter)`}
                    </span>
                  </>
                )}
              </button>
            )}

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#58413d] text-center pt-1">
              {fulfillmentType === "dine_in" ? (
                <>
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#2c694e]" />
                  <span>Served directly to {selectedTable} by TableOs staff</span>
                </>
              ) : (
                <>
                  <Store className="w-3.5 h-3.5 text-[#2c694e]" />
                  <span>Direct pickup at TableOs counter</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive UPI Payment Gateway Modal */}
      <UpiPaymentGatewayModal
        isOpen={isUpiGatewayOpen}
        onClose={() => setIsUpiGatewayOpen(false)}
        amount={grandTotal}
        customerName={customerName}
        customerPhone={customerPhone}
        fulfillmentType={fulfillmentType}
        tableOrPickup={fulfillmentType === "dine_in" ? selectedTable : effectivePickupTime}
        onPaymentSuccess={handleUpiGatewaySuccess}
        onSwitchToPayAtCounter={() => {
          setIsUpiGatewayOpen(false);
          setPaymentMethod("Pay at Counter");
        }}
      />
    </div>
  );
}
