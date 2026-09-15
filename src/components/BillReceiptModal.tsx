import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, Printer, CheckCircle, Receipt, Building2, Banknote, QrCode, CheckCircle2, 
  ShieldCheck, Loader2, Sparkles, Smartphone, ArrowRight, Lock, Check, RefreshCw
} from "lucide-react";

export interface BillOrder {
  id: string;
  timestamp: string;
  items: { name: string; qty: number; price: number; originalPrice?: number; round?: number }[];
  rounds?: { round: number; timestamp: string; items: any[] }[];
  total: number;
  serviceType: "dine-in" | "take-away";
  paymentMethod?: "counter" | "scanner";
  details: {
    tableNumber?: string;
    customerName?: string;
    contactNumber?: string;
    pickupTime?: string;
  };
  discountAmount?: number;
  isGstEnabled?: boolean;
  gstRatePercent?: number;
  cgst?: number;
  sgst?: number;
  serviceCharge?: number;
  packagingCharge?: number;
  deliveryCharge?: number;
}

interface BillReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: BillOrder | null;
  isSettled?: boolean;
  isCashier?: boolean;
  onUpdateBillStatus?: (orderId: string, isPaid: boolean) => void;
}

export default function BillReceiptModal({
  isOpen,
  onClose,
  order,
  isSettled = false,
  isCashier = false,
  onUpdateBillStatus
}: BillReceiptModalProps) {
  const [paymentMode, setPaymentMode] = useState<"counter" | "scanner">("counter");
  const [isPaid, setIsPaid] = useState(false);
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>("gpay");
  const [isProcessingGateway, setIsProcessingGateway] = useState(false);
  const [gatewayStep, setGatewayStep] = useState<string>("");
  const [gatewayTxnId, setGatewayTxnId] = useState<string>("");

  useEffect(() => {
    if (order) {
      setPaymentMode(order.paymentMethod || (order.serviceType === "take-away" ? "scanner" : "counter"));
      setIsPaid(Boolean(isSettled));
      if (isSettled && !gatewayTxnId) {
        setGatewayTxnId(`UPI-${order.id.replace(/[^0-9]/g, '') || Math.floor(100000 + Math.random() * 900000)}`);
      }
    }
  }, [order, isSettled]);

  // Consolidate identical items by name & price so duplicate rows never appear on the bill
  // NOTE: Must be called unconditionally before any early returns to satisfy React Rules of Hooks
  const itemsList = useMemo(() => {
    if (!order) return [];
    const raw = order.items || [];
    const map = new Map<string, (typeof raw)[0]>();
    for (const it of raw) {
      const p = Number(it.price !== undefined ? it.price : 0);
      const key = `${(it.name || "").trim().toLowerCase()}_${p}`;
      const existing = map.get(key);
      if (existing) {
        const mergedQty = (Number(existing.qty) || 1) + (Number(it.qty) || 1);
        map.set(key, {
          ...existing,
          qty: mergedQty,
          round: Math.max(existing.round || 1, it.round || 1)
        });
      } else {
        map.set(key, { ...it, qty: Number(it.qty) || 1, price: p });
      }
    }
    return Array.from(map.values());
  }, [order?.items]);

  if (!isOpen || !order) return null;
  const subtotal = itemsList.reduce((acc, item) => acc + (item.price || 0) * (item.qty || 1), 0);
  const discountAmount = order.discountAmount || 0;
  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const isGstEnabled = order.isGstEnabled !== false;
  const gstRatePercent = isGstEnabled ? (order.gstRatePercent !== undefined ? order.gstRatePercent : 8) : 0;
  const halfGstRate = gstRatePercent / 2;

  const cgst = order.cgst !== undefined ? order.cgst : (taxableAmount * halfGstRate / 100);
  const sgst = order.sgst !== undefined ? order.sgst : (taxableAmount * halfGstRate / 100);

  const packagingCharge = order.packagingCharge || 0;
  const serviceCharge = order.serviceCharge || 0;
  const deliveryCharge = order.deliveryCharge || 0;

  const calculatedGrandTotal = Number((taxableAmount + cgst + sgst + packagingCharge + serviceCharge + deliveryCharge).toFixed(2));
  const grandTotal = (order.total && order.total > 0) ? order.total : calculatedGrandTotal;

  const handlePrint = () => {
    window.print();
  };

  // Simulate realistic Payment Gateway transaction
  const handleProcessOnlineGatewayPayment = () => {
    if (isProcessingGateway || isPaid) return;

    setIsProcessingGateway(true);
    setGatewayStep("Connecting to Banking Gateway Node...");

    setTimeout(() => {
      setGatewayStep(`Authenticating with ${selectedUpiApp.toUpperCase()} & NPCI...`);
    }, 900);

    setTimeout(() => {
      setGatewayStep(`Capturing ₹${grandTotal.toFixed(2)} payment authorization...`);
    }, 1800);

    setTimeout(() => {
      const generatedTxn = `UPI-GW-${Math.floor(10000000 + Math.random() * 90000000)}`;
      setGatewayTxnId(generatedTxn);
      setIsProcessingGateway(false);
      setIsPaid(true);
      if (onUpdateBillStatus) {
        onUpdateBillStatus(order.id, true);
      }
    }, 2700);
  };

  const upiApps = [
    { id: "gpay", name: "Google Pay", color: "bg-blue-500 text-white" },
    { id: "phonepe", name: "PhonePe", color: "bg-purple-600 text-white" },
    { id: "paytm", name: "Paytm UPI", color: "bg-sky-500 text-white" },
    { id: "bhim", name: "BHIM / Cred", color: "bg-emerald-600 text-white" },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto" id="bill-receipt-modal">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs print:hidden"
        />

        {/* Modal Container */}
        <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-6 print:p-0">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-2xl transition-all w-full max-w-md border border-slate-200 flex flex-col print:shadow-none print:border-none print:max-w-none print:w-full max-h-[90vh]"
          >
            {/* Action Bar (Hidden in print) */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50 print:hidden shrink-0">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <Receipt className="h-4.5 w-4.5 text-emerald-600" />
                <span>Final Dining Bill & Tax Invoice</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                  id="print-invoice-btn"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Bill
                </button>
                <button
                  onClick={onClose}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
                  id="close-bill-modal-btn"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto flex-1">
              {/* Printable Bill Thermal Slip Area */}
              <div className="p-6 bg-white space-y-4 font-mono text-slate-900 text-xs leading-relaxed" id="printable-bill-area">
                {/* Restaurant Header */}
                <div className="text-center pb-4 border-b border-dashed border-slate-300">
                  <div className="flex justify-center mb-1">
                    <Building2 className="h-6 w-6 text-emerald-700" />
                  </div>
                  <h2 className="font-extrabold text-sm uppercase text-slate-900 tracking-tight font-sans">
                    Dr. N.G.P. Institute Dining Kitchen
                  </h2>
                  <p className="text-[10px] text-slate-500 font-sans mt-0.5">
                    Kalapatti Road, Coimbatore - 641048 | GSTIN: 33AAAAA0000A1Z5
                  </p>
                  
                  {/* Bill Status Indicator */}
                  <div className="mt-2.5 flex items-center justify-center gap-2 flex-wrap font-sans">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide ${
                      isPaid
                        ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                        : "bg-amber-100 text-amber-900 border border-amber-300"
                    }`}>
                      <CheckCircle className={`h-3.5 w-3.5 ${isPaid ? "text-emerald-600" : "text-amber-600"}`} />
                      BILL STATUS: {isPaid ? "PAID & SETTLED" : "PENDING PAYMENT"}
                    </span>
                  </div>
                </div>

                {/* Bill & Order Details */}
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] border-b border-dashed border-slate-300 pb-3">
                  <div>
                    <span className="text-slate-500">Bill / Order ID: </span>
                    <strong className="text-slate-900 font-bold">{order.id}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500">Date/Time: </span>
                    <span className="text-slate-700">{order.timestamp || new Date().toLocaleTimeString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Service: </span>
                    <span className="capitalize font-semibold text-slate-800">
                      {order.serviceType === "dine-in" 
                        ? `Dine-In (Table #${order.details?.tableNumber || "1"})` 
                        : `Take-Away (${order.details?.pickupTime || "Immediate"})`}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500">Customer: </span>
                    <span className="font-semibold text-slate-800">{order.details?.customerName || "Guest"}</span>
                  </div>
                  {order.details?.contactNumber && (
                    <div className="col-span-2">
                      <span className="text-slate-500">Contact Phone: </span>
                      <span className="font-semibold text-slate-800">{order.details.contactNumber}</span>
                    </div>
                  )}
                  {gatewayTxnId && isPaid && (
                    <div className="col-span-2 text-emerald-800 font-bold bg-emerald-50 p-1.5 rounded-sm border border-emerald-200 mt-1">
                      <span>Gateway Txn Ref: </span>
                      <span className="font-mono">{gatewayTxnId}</span>
                    </div>
                  )}
                  {order.rounds && order.rounds.length > 1 && (
                    <div className="col-span-2 bg-emerald-50/80 border border-emerald-200 text-emerald-900 rounded p-1.5 mt-1 flex items-center justify-between text-[11px]">
                      <span className="font-bold flex items-center gap-1">
                        <Receipt className="h-3 w-3 text-emerald-600" />
                        Consolidated Dining Bill
                      </span>
                      <span className="font-mono font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded text-[10px]">
                        {order.rounds.length} Ordering Rounds Included
                      </span>
                    </div>
                  )}
                </div>

                {/* Items Table */}
                <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
                  <div className="flex justify-between font-bold text-slate-600 border-b border-slate-200 pb-1 text-[10px] uppercase">
                    <span className="w-1/2">Item Description</span>
                    <span className="w-1/6 text-center">Qty</span>
                    <span className="w-1/6 text-right">Price</span>
                    <span className="w-1/6 text-right">Amount</span>
                  </div>
                  
                  {itemsList.map((item, index) => (
                    <div key={index} className="flex justify-between text-[11px] text-slate-800">
                      <span className="w-1/2 truncate font-medium flex items-center gap-1">
                        {item.name}
                        {item.round && item.round > 1 && (
                          <span className="text-[9px] font-mono font-bold px-1 py-0.2 bg-blue-100 text-blue-800 rounded">
                            R{item.round}
                          </span>
                        )}
                      </span>
                      <span className="w-1/6 text-center">{item.qty || 1}</span>
                      <span className="w-1/6 text-right font-mono">₹{(item.price || 0).toFixed(2)}</span>
                      <span className="w-1/6 text-right font-mono font-bold">₹{((item.price || 0) * (item.qty || 1)).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {/* Calculation Breakdown */}
                <div className="space-y-1 text-right text-[11px] pt-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Items Subtotal</span>
                    <span className="font-mono">₹{subtotal.toFixed(2)}</span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex justify-between text-rose-600 font-medium">
                      <span>Special Discount</span>
                      <span className="font-mono">-₹{discountAmount.toFixed(2)}</span>
                    </div>
                  )}

                  {isGstEnabled && gstRatePercent > 0 && (
                    <>
                      <div className="flex justify-between text-slate-500 text-[10px]">
                        <span>CGST ({halfGstRate}%)</span>
                        <span className="font-mono">₹{cgst.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-slate-500 text-[10px]">
                        <span>SGST ({halfGstRate}%)</span>
                        <span className="font-mono">₹{sgst.toFixed(2)}</span>
                      </div>
                    </>
                  )}

                  {packagingCharge > 0 && (
                    <div className="flex justify-between text-slate-600 text-[11px]">
                      <span>Eco Packaging Charge</span>
                      <span className="font-mono">₹{packagingCharge.toFixed(2)}</span>
                    </div>
                  )}

                  {serviceCharge > 0 && (
                    <div className="flex justify-between text-slate-600 text-[11px]">
                      <span>Service Charge</span>
                      <span className="font-mono">₹{serviceCharge.toFixed(2)}</span>
                    </div>
                  )}

                  {deliveryCharge > 0 && (
                    <div className="flex justify-between text-slate-600 text-[11px]">
                      <span>Express Delivery / Parcel Charge</span>
                      <span className="font-mono">₹{deliveryCharge.toFixed(2)}</span>
                    </div>
                  )}

                  <div className="border-t border-slate-300 pt-2 flex justify-between font-extrabold text-sm text-slate-900">
                    <span>GRAND TOTAL</span>
                    <span className="font-mono text-emerald-700">₹{grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Interactive Payment Option Section after Bill Generation */}
                {!isPaid && (
                  <div className="print:hidden border-t border-dashed border-slate-300 pt-3 space-y-3 font-sans">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Select Payment Mode
                      </p>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {isCashier ? "Cashier Terminal Mode" : "Customer Portal Mode"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMode("counter");
                        }}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                          paymentMode === "counter"
                            ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-bold"
                            : "border-slate-200 text-slate-600"
                        }`}
                        id="bill-pay-at-counter-btn"
                      >
                        <Banknote className="h-4 w-4 text-emerald-700 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">Pay at Counter / Cash</p>
                          <p className="text-[10px] text-slate-500 font-normal">Cash on Delivery</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMode("scanner")}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                          paymentMode === "scanner"
                            ? "border-blue-600 bg-blue-50 text-blue-950 font-bold"
                            : "border-slate-200 text-slate-600"
                        }`}
                        id="bill-pay-via-scanner-btn"
                      >
                        <QrCode className="h-4 w-4 text-blue-700 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">Online Pay / Gateway</p>
                          <p className="text-[10px] text-slate-500 font-normal">UPI Scanner Gateway</p>
                        </div>
                      </button>
                    </div>

                    {/* 1. CASH / PAY AT COUNTER HANDLING */}
                    {paymentMode === "counter" && (
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-700 flex items-center gap-1.5">
                            <Banknote className="h-4 w-4 text-emerald-600" />
                            Cash / Counter Settlement:
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-md font-bold text-[10px] border ${
                            isPaid 
                              ? "bg-emerald-100 text-emerald-900 border-emerald-300" 
                              : "bg-amber-100 text-amber-900 border-amber-300"
                          }`}>
                            {isPaid ? "✓ Settled by Cashier" : "Pending Cash Collection"}
                          </span>
                        </div>

                        {isCashier ? (
                          /* Cashier authorized settlement button */
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                const nextState = !isPaid;
                                setIsPaid(nextState);
                                if (onUpdateBillStatus) {
                                  onUpdateBillStatus(order.id, nextState);
                                }
                              }}
                              className={`w-full py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                                isPaid
                                  ? "bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300"
                                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
                              }`}
                              id="cashier-settle-cash-btn"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {isPaid ? "Reopen Bill (Revert to Unpaid)" : "Verify Cash Collection & Settle Bill"}
                            </button>
                          </div>
                        ) : (
                          /* Customer informational notice (Customer cannot arbitrarily mark cash paid) */
                          <div className="p-2.5 bg-amber-50/80 border border-amber-200/80 rounded-lg text-[11px] text-amber-900 flex items-start gap-2">
                            <Lock className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold">Cashier Verification Required</p>
                              <p className="text-[10px] text-amber-800 mt-0.5 leading-relaxed">
                                Cash on delivery and counter payments can only be settled directly by the cashier upon cash collection at the billing counter.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 2. ONLINE PAYMENT GATEWAY & SCANNER HANDLING */}
                    {paymentMode === "scanner" && (
                      <div className="p-4 bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl text-white space-y-3.5 border border-slate-800 shadow-lg">
                        
                        {/* Gateway Header */}
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                              <QrCode className="h-4 w-4" />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                                UPI Instant Payment Gateway
                                <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 text-[9px] font-mono rounded">
                                  LIVE
                                </span>
                              </h4>
                              <p className="text-[10px] text-slate-400">Dr. N.G.P. Institute Dining Kitchen</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 block font-sans">Amount Due</span>
                            <span className="text-sm font-extrabold font-mono text-emerald-400">₹{grandTotal.toFixed(2)}</span>
                          </div>
                        </div>

                        {/* Payment Status Banner */}
                        {isPaid ? (
                          <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 rounded-xl text-center space-y-1">
                            <div className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-emerald-500 text-slate-950 mb-1">
                              <Check className="h-5 w-5 stroke-[3]" />
                            </div>
                            <h5 className="text-xs font-extrabold text-emerald-300">Payment Successful & Verified!</h5>
                            <p className="text-[10px] text-emerald-400 font-mono">
                              Gateway Ref: {gatewayTxnId || `UPI-${order.id}`} • Settled
                            </p>
                          </div>
                        ) : (
                          <>
                            {/* QR Code and Scanner Frame */}
                            <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-850 p-3 rounded-xl border border-slate-750">
                              <div className="bg-white p-2 rounded-xl shrink-0 shadow-md relative group">
                                <svg viewBox="0 0 100 100" className="w-24 h-24">
                                  <rect x="0" y="0" width="100" height="100" fill="#ffffff" />
                                  <path d="M10 10 h25 v25 h-25 z M15 15 h15 v15 h-15 z M18 18 h9 v9 h-9 z" fill="#0f172a" />
                                  <path d="M65 10 h25 v25 h-25 z M70 15 h15 v15 h-15 z M73 18 h9 v9 h-9 z" fill="#0f172a" />
                                  <path d="M10 65 h25 v25 h-25 z M15 70 h15 v15 h-15 z M18 73 h9 v9 h-9 z" fill="#0f172a" />
                                  <rect x="40" y="10" width="8" height="8" fill="#0f172a" />
                                  <rect x="50" y="15" width="8" height="8" fill="#0f172a" />
                                  <rect x="40" y="25" width="12" height="6" fill="#0f172a" />
                                  <rect x="10" y="40" width="8" height="18" fill="#0f172a" />
                                  <rect x="25" y="45" width="15" height="8" fill="#0f172a" />
                                  <rect x="45" y="40" width="10" height="10" fill="#0f172a" />
                                  <rect x="60" y="40" width="12" height="18" fill="#0f172a" />
                                  <rect x="78" y="45" width="12" height="8" fill="#0f172a" />
                                  <rect x="40" y="60" width="18" height="8" fill="#0f172a" />
                                  <rect x="65" y="65" width="8" height="20" fill="#0f172a" />
                                  <rect x="78" y="75" width="12" height="12" fill="#0f172a" />
                                </svg>
                                <div className="absolute inset-0 border-2 border-emerald-500/40 rounded-xl pointer-events-none animate-pulse" />
                              </div>

                              <div className="flex-1 text-center sm:text-left space-y-1.5">
                                <p className="text-[11px] font-bold text-slate-200">
                                  Scan with any UPI / Banking App
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  VPA: <span className="font-mono text-emerald-400 font-bold">ngpit.dining@okicici</span>
                                </p>
                                <div className="flex items-center justify-center sm:justify-start gap-1 text-[9px] text-slate-400">
                                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                                  <span>256-Bit Encrypted Gateway</span>
                                </div>
                              </div>
                            </div>

                            {/* UPI App Selection */}
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Choose App to Complete Payment
                              </p>
                              <div className="grid grid-cols-2 gap-1.5">
                                {upiApps.map((app) => (
                                  <button
                                    key={app.id}
                                    type="button"
                                    onClick={() => setSelectedUpiApp(app.id)}
                                    className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all flex items-center justify-between cursor-pointer border ${
                                      selectedUpiApp === app.id
                                        ? "bg-slate-800 border-emerald-400 text-white"
                                        : "bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200"
                                    }`}
                                  >
                                    <span>{app.name}</span>
                                    {selectedUpiApp === app.id && (
                                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Gateway Trigger Button */}
                            <button
                              type="button"
                              disabled={isProcessingGateway}
                              onClick={handleProcessOnlineGatewayPayment}
                              className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
                                isProcessingGateway
                                  ? "bg-slate-800 text-slate-400 cursor-not-allowed"
                                  : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold"
                              }`}
                              id="trigger-gateway-pay-btn"
                            >
                              {isProcessingGateway ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                                  <span>{gatewayStep || "Verifying Transaction..."}</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-4 w-4" />
                                  <span>Pay ₹{grandTotal.toFixed(2)} via {selectedUpiApp.toUpperCase()} Gateway</span>
                                </>
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Payment Footer Note */}
                <div className="text-center pt-3 border-t border-dashed border-slate-300 font-sans">
                  <p className="text-[11px] font-bold text-slate-800">Thank you for dining with us!</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Please present this receipt at the cashier counter upon departure.</p>
                </div>
              </div>
            </div>

            {/* Footer Close Button */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 print:hidden flex gap-2 shrink-0">
              <button
                onClick={onClose}
                className="w-full py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer text-center"
                id="close-bill-receipt-footer-btn"
              >
                Done / Close Receipt
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
