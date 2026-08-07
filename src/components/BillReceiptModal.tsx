import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Printer, CheckCircle, Receipt, Building2, Banknote, QrCode, CheckCircle2 } from "lucide-react";

export interface BillOrder {
  id: string;
  timestamp: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  serviceType: "dine-in" | "take-away";
  paymentMethod?: "counter" | "scanner";
  details: {
    tableNumber?: string;
    customerName?: string;
    contactNumber?: string;
    pickupTime?: string;
  };
}

interface BillReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: BillOrder | null;
}

export default function BillReceiptModal({
  isOpen,
  onClose,
  order,
}: BillReceiptModalProps) {
  if (!isOpen || !order) return null;

  const [paymentMode, setPaymentMode] = useState<"counter" | "scanner">(
    order.paymentMethod || (order.serviceType === "take-away" ? "scanner" : "counter")
  );
  const [isPaid, setIsPaid] = useState(
    order.paymentMethod === "scanner" || order.serviceType === "take-away"
  );

  const subtotal = order.items.reduce((acc, item) => acc + item.price * item.qty, 0);
  const cgst = subtotal * 0.04;
  const sgst = subtotal * 0.04;
  const grandTotal = subtotal + cgst + sgst;

  const handlePrint = () => {
    window.print();
  };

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
                  <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold font-sans">
                    <CheckCircle className="h-3 w-3" />
                    EATING COMPLETED • BILL GENERATED
                  </div>
                </div>

                {/* Bill & Order Details */}
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] border-b border-dashed border-slate-300 pb-3">
                  <div>
                    <span className="text-slate-500">Bill No: </span>
                    <span className="font-bold">{order.id}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500">Date: </span>
                    <span className="font-bold">{order.timestamp}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Service: </span>
                    <span className="font-bold uppercase">
                      {order.serviceType === "dine-in" ? `Dine-In (Table #${order.details.tableNumber || "1"})` : "Takeaway"}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500">Customer: </span>
                    <span className="font-bold">{order.details.customerName || "Walk-in Guest"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Payment Mode: </span>
                    <span className="font-bold uppercase text-emerald-800 font-sans">
                      {paymentMode === "scanner" ? "UPI QR Scanner (Online)" : "Pay at Counter"}
                    </span>
                  </div>
                  {order.details.contactNumber && (
                    <div>
                      <span className="text-slate-500">Phone: </span>
                      <span>{order.details.contactNumber}</span>
                    </div>
                  )}
                </div>

                {/* Itemized Table */}
                <div className="py-1">
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-300 text-slate-500">
                        <th className="py-1 font-bold">Item Description</th>
                        <th className="py-1 text-center font-bold">Qty</th>
                        <th className="py-1 text-right font-bold">Price</th>
                        <th className="py-1 text-right font-bold">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {order.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-1.5 font-sans font-semibold text-slate-800">{item.name}</td>
                          <td className="py-1.5 text-center font-bold text-slate-700">{item.qty}</td>
                          <td className="py-1.5 text-right font-mono">₹{item.price.toFixed(2)}</td>
                          <td className="py-1.5 text-right font-mono font-bold">₹{(item.price * item.qty).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Financial Totals */}
                <div className="border-t border-dashed border-slate-300 pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Food Subtotal</span>
                    <span className="font-mono">₹{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 text-[11px]">
                    <span>CGST (4.0%)</span>
                    <span className="font-mono">₹{cgst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 text-[11px]">
                    <span>SGST (4.0%)</span>
                    <span className="font-mono">₹{sgst.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-slate-300 pt-2 flex justify-between font-extrabold text-sm text-slate-900">
                    <span>GRAND TOTAL</span>
                    <span className="font-mono text-emerald-700">₹{grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Interactive Payment Option Section after Bill Generation */}
                <div className="print:hidden border-t border-dashed border-slate-300 pt-3 space-y-3 font-sans">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Bill Payment Option
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMode("counter");
                        setIsPaid(false);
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
                        <p className="text-xs font-bold">Pay at Counter</p>
                        <p className="text-[10px] text-slate-500 font-normal">Cash or Card</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMode("scanner")}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                        paymentMode === "scanner"
                          ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-bold"
                          : "border-slate-200 text-slate-600"
                      }`}
                      id="bill-pay-via-scanner-btn"
                    >
                      <QrCode className="h-4 w-4 text-blue-700 shrink-0" />
                      <div>
                        <p className="text-xs font-bold">UPI QR Scanner</p>
                        <p className="text-[10px] text-slate-500 font-normal">Scan to Pay</p>
                      </div>
                    </button>
                  </div>

                  {/* QR Code Display if Scanner selected */}
                  {paymentMode === "scanner" && (
                    <div className="p-3 bg-slate-900 rounded-xl text-white text-center space-y-2">
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-slate-400">Scan QR Code to Pay</span>
                        <span className="text-emerald-400 font-bold font-mono">₹{grandTotal.toFixed(2)}</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg inline-block mx-auto">
                        <svg viewBox="0 0 100 100" className="w-24 h-24 mx-auto">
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
                      </div>
                      <div className="text-[10px] text-slate-300 font-mono">
                        UPI: <span className="text-emerald-400 font-bold">ngpit.dining@okicici</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsPaid(!isPaid)}
                        className={`w-full py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          isPaid
                            ? "bg-emerald-500 text-slate-950 font-extrabold"
                            : "bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isPaid ? "✓ Payment Verified & Paid" : "Mark as Paid via QR"}
                      </button>
                    </div>
                  )}
                </div>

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

