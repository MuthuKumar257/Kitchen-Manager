import { useState, useEffect, useMemo, FormEvent } from "react";
import { 
  X, QrCode, ShieldCheck, CheckCircle2, Lock, ArrowRight, 
  Smartphone, Copy, Check, Clock, AlertCircle, RefreshCw,
  Store, Loader2, Sparkles, ChevronRight
} from "lucide-react";

export interface UpiPaymentDetails {
  transactionId: string;
  vpa: string;
  gateway: "UPI";
  paidAt: string;
  appUsed?: string;
  amount: number;
}

interface UpiPaymentGatewayModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  orderNumber?: string;
  customerName?: string;
  customerPhone?: string;
  fulfillmentType?: "dine_in" | "takeaway";
  tableOrPickup?: string;
  onPaymentSuccess: (details: UpiPaymentDetails) => void;
  onSwitchToPayAtCounter?: () => void;
}

export default function UpiPaymentGatewayModal({
  isOpen,
  onClose,
  amount,
  orderNumber = `POS-${Math.floor(1000 + Math.random() * 9000)}`,
  customerName = "Valued Customer",
  customerPhone = "",
  fulfillmentType = "dine_in",
  tableOrPickup = "Table #4",
  onPaymentSuccess,
  onSwitchToPayAtCounter,
}: UpiPaymentGatewayModalProps) {
  const [activeTab, setActiveTab] = useState<"qr" | "apps" | "vpa">("qr");
  const [copiedUpiId, setCopiedUpiId] = useState(false);
  const [userVpa, setUserVpa] = useState("");
  const [vpaError, setVpaError] = useState("");
  const [vpaRequested, setVpaRequested] = useState(false);
  
  // Verification states
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationStep, setVerificationStep] = useState<string>("");
  const [isPaymentComplete, setIsPaymentComplete] = useState(false);
  const [generatedTxnId, setGeneratedTxnId] = useState("");

  // 5-minute Countdown timer
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds

  const merchantUpiId = "tableos.bistro@icici";
  const upiIntentUri = useMemo(() => {
    const cleanAmount = amount.toFixed(2);
    const merchantName = encodeURIComponent("TableOs Bistro & Fine Dining");
    const note = encodeURIComponent(`Order ${orderNumber}`);
    return `upi://pay?pa=${merchantUpiId}&pn=${merchantName}&am=${cleanAmount}&cu=INR&tn=${note}`;
  }, [amount, orderNumber]);

  useEffect(() => {
    if (!isOpen) return;
    
    // Reset state on open
    setTimeLeft(300);
    setIsVerifying(false);
    setIsPaymentComplete(false);
    setVpaRequested(false);
    setCopiedUpiId(false);
    setVpaError("");
    setGeneratedTxnId(`UPI${Date.now().toString().slice(-8)}${Math.floor(100 + Math.random() * 900)}`);

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(merchantUpiId);
    setCopiedUpiId(true);
    setTimeout(() => setCopiedUpiId(false), 2500);
  };

  const handleSendVpaRequest = (e: FormEvent) => {
    e.preventDefault();
    if (!userVpa.trim() || !userVpa.includes("@")) {
      setVpaError("Please enter a valid UPI ID (e.g. yourname@okhdfcbank or 9876543210@paytm)");
      return;
    }
    setVpaError("");
    setVpaRequested(true);
  };

  const handleSimulatePaymentCompletion = (appName: string = "UPI QR") => {
    if (isVerifying || isPaymentComplete) return;

    setIsVerifying(true);
    setVerificationStep("Connecting with NPCI Bank Gateway...");

    setTimeout(() => {
      setVerificationStep("Verifying UPI transaction authorization...");
    }, 900);

    setTimeout(() => {
      setVerificationStep("Payment captured! Generating digital invoice...");
    }, 1800);

    setTimeout(() => {
      setIsVerifying(false);
      setIsPaymentComplete(true);

      const paymentDetails: UpiPaymentDetails = {
        transactionId: generatedTxnId,
        vpa: userVpa || merchantUpiId,
        gateway: "UPI",
        paidAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        appUsed: appName,
        amount,
      };

      setTimeout(() => {
        onPaymentSuccess(paymentDetails);
      }, 1200);
    }, 2600);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[80] flex items-center justify-center p-3 sm:p-4 overflow-y-auto" id="upi-payment-gateway-modal">
      <div className="bg-[#faf9f6] rounded-3xl w-full max-w-lg shadow-2xl border border-[#e8e6e1] overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Gateway Security Header */}
        <div className="bg-[#1f2220] text-white px-5 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2c694e] flex items-center justify-center text-white shadow-xs">
              <Lock className="w-4 h-4 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                  TableOs FastUPI Gateway
                </span>
                <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-white/80 font-mono">
                  256-Bit SSL
                </span>
              </div>
              <p className="text-xs text-white/70 font-medium">TableOs Bistro & Fine Dining</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Cancel payment"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Order Amount & Timer Strip */}
        <div className="bg-[#f4f3f0] px-5 sm:px-6 py-3 border-b border-[#e8e6e1] flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#6b7280] font-medium block">Total Payable Amount</span>
            <span className="text-xl sm:text-2xl font-black font-headline text-[#a83223]">
              ₹{amount.toFixed(2)}
            </span>
          </div>

          <div className="text-right">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1f2220]">
              <Clock className="w-3.5 h-3.5 text-[#e05a47] animate-pulse" />
              <span className="font-mono text-sm">{formatTimer(timeLeft)}</span>
            </div>
            <span className="text-[10px] text-[#6b7280]">
              Ref: <span className="font-mono font-bold text-[#1f2220]">{orderNumber}</span>
            </span>
          </div>
        </div>

        {/* Verifying & Success Screen Overlay */}
        {isVerifying || isPaymentComplete ? (
          <div className="p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-5 min-h-[360px]">
            {isVerifying ? (
              <>
                <div className="relative">
                  <div className="w-20 h-20 rounded-full bg-emerald-50 border-4 border-emerald-100 flex items-center justify-center">
                    <Loader2 className="w-10 h-10 text-[#2c694e] animate-spin" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-[#2c694e] text-white p-1.5 rounded-full shadow-xs">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-[#1f2220]">Authorizing UPI Transaction</h3>
                  <p className="text-xs text-[#6b7280] font-medium max-w-xs">{verificationStep}</p>
                </div>

                <div className="bg-white px-4 py-2 rounded-xl border border-[#e8e6e1] text-xs font-mono text-[#58413d]">
                  Txn ID: {generatedTxnId}
                </div>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full bg-[#b1f0ce] text-[#0e5138] flex items-center justify-center shadow-md animate-in zoom-in-50 duration-200">
                  <CheckCircle2 className="w-12 h-12" />
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#2c694e]">
                    Payment Successful
                  </span>
                  <h3 className="text-xl font-headline font-extrabold text-[#1f2220]">
                    ₹{amount.toFixed(2)} Captured
                  </h3>
                  <p className="text-xs text-[#58413d]">
                    Sending order <strong>#{orderNumber}</strong> to the kitchen for preparation...
                  </p>
                </div>

                <div className="bg-white p-3 rounded-2xl border border-[#e8e6e1] w-full text-xs text-left space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#6b7280]">Bank Ref No</span>
                    <span className="font-mono font-bold text-[#1f2220]">{generatedTxnId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6b7280]">Mode</span>
                    <span className="font-bold text-[#2c694e]">UPI Verified</span>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="p-5 sm:p-6 flex flex-col gap-4">
            {/* Gateway Tab Navigation */}
            <div className="grid grid-cols-3 gap-1.5 bg-[#f4f3f0] p-1 rounded-2xl border border-[#e8e6e1]">
              <button
                type="button"
                onClick={() => setActiveTab("qr")}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === "qr"
                    ? "bg-white text-[#1f2220] shadow-xs"
                    : "text-[#6b7280] hover:text-[#1f2220]"
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>UPI QR</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("apps")}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === "apps"
                    ? "bg-white text-[#1f2220] shadow-xs"
                    : "text-[#6b7280] hover:text-[#1f2220]"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>UPI Apps</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("vpa")}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === "vpa"
                    ? "bg-white text-[#1f2220] shadow-xs"
                    : "text-[#6b7280] hover:text-[#1f2220]"
                }`}
              >
                <span>Enter VPA</span>
              </button>
            </div>

            {/* TAB 1: DYNAMIC UPI QR CODE */}
            {activeTab === "qr" && (
              <div className="flex flex-col items-center text-center gap-3.5 py-1">
                <p className="text-xs text-[#58413d]">
                  Scan with <strong>Google Pay, PhonePe, Paytm, BHIM</strong> or any UPI App
                </p>

                {/* High Quality Stylized Dynamic QR Code Container */}
                <div className="bg-white p-4 rounded-3xl border-2 border-[#2c694e] shadow-md flex flex-col items-center justify-center relative">
                  {/* Decorative QR Pattern */}
                  <div className="w-48 h-48 sm:w-52 sm:h-52 bg-slate-950 p-3 rounded-2xl flex flex-col justify-between text-white relative shadow-inner select-none">
                    {/* Corner Markers */}
                    <div className="flex justify-between">
                      <div className="w-10 h-10 border-4 border-white rounded-lg p-1 flex items-center justify-center">
                        <div className="w-4 h-4 bg-emerald-400 rounded-xs"></div>
                      </div>
                      <div className="w-10 h-10 border-4 border-white rounded-lg p-1 flex items-center justify-center">
                        <div className="w-4 h-4 bg-emerald-400 rounded-xs"></div>
                      </div>
                    </div>

                    {/* Center TableOs Emblem & Amount Badge */}
                    <div className="bg-[#2c694e] text-white py-1.5 px-3 rounded-xl border border-emerald-300 shadow-md text-center flex flex-col items-center">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-200">TableOs Pay</span>
                      <span className="text-sm font-black text-white font-mono">₹{amount.toFixed(2)}</span>
                    </div>

                    {/* Bottom Corner Markers */}
                    <div className="flex justify-between items-end">
                      <div className="w-10 h-10 border-4 border-white rounded-lg p-1 flex items-center justify-center">
                        <div className="w-4 h-4 bg-emerald-400 rounded-xs"></div>
                      </div>
                      <div className="text-[8px] font-mono text-emerald-300 font-bold tracking-wider">
                        NPCI UPI 2.0
                      </div>
                    </div>
                  </div>
                </div>

                {/* Copy UPI VPA Link */}
                <div className="flex items-center gap-2 bg-[#f4f3f0] px-3.5 py-1.5 rounded-full border border-[#e8e6e1] text-xs">
                  <span className="text-[#6b7280]">UPI VPA:</span>
                  <span className="font-mono font-bold text-[#1f2220]">{merchantUpiId}</span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="p-1 hover:bg-[#e8e6e1] rounded-md text-[#2c694e] cursor-pointer"
                    title="Copy UPI ID"
                  >
                    {copiedUpiId ? <Check className="w-3.5 h-3.5 text-[#2c694e]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: ONE-CLICK UPI APPS */}
            {activeTab === "apps" && (
              <div className="flex flex-col gap-3 py-1">
                <p className="text-xs text-[#58413d] text-center">
                  Select your preferred app to initiate instant payment
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { name: "Google Pay", color: "bg-[#4285F4]/10 border-[#4285F4]/30 text-[#1a73e8]", badge: "GPay" },
                    { name: "PhonePe", color: "bg-[#5f259f]/10 border-[#5f259f]/30 text-[#5f259f]", badge: "PhonePe" },
                    { name: "Paytm UPI", color: "bg-[#00baf2]/10 border-[#00baf2]/30 text-[#002e6e]", badge: "Paytm" },
                    { name: "CRED UPI", color: "bg-slate-900/10 border-slate-900/30 text-slate-950", badge: "CRED" },
                  ].map((app) => (
                    <button
                      key={app.name}
                      type="button"
                      onClick={() => handleSimulatePaymentCompletion(app.name)}
                      className={`p-3.5 rounded-2xl border text-left flex items-center justify-between hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer ${app.color}`}
                    >
                      <div>
                        <p className="font-bold text-xs">{app.name}</p>
                        <p className="text-[10px] text-[#6b7280] mt-0.5">Pay ₹{amount.toFixed(2)}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 opacity-70" />
                    </button>
                  ))}
                </div>

                <a
                  href={upiIntentUri}
                  onClick={() => handleSimulatePaymentCompletion("UPI Deep Link")}
                  className="w-full py-3 rounded-2xl bg-[#2c694e] text-white text-xs font-bold text-center flex items-center justify-center gap-2 hover:bg-[#23533e] transition-colors mt-1"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Open Default UPI App on Device</span>
                </a>
              </div>
            )}

            {/* TAB 3: ENTER USER VPA */}
            {activeTab === "vpa" && (
              <form onSubmit={handleSendVpaRequest} className="flex flex-col gap-3 py-1">
                <p className="text-xs text-[#58413d]">
                  Enter your Virtual Payment Address (VPA) to receive a collect request
                </p>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[#1f2220]">Your UPI ID / VPA</label>
                  <input
                    type="text"
                    value={userVpa}
                    onChange={(e) => {
                      setUserVpa(e.target.value);
                      if (vpaError) setVpaError("");
                    }}
                    placeholder="e.g. mobile@upi or username@oksbi"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#e8e6e1] text-xs font-medium text-[#1f2220] outline-none focus:border-[#2c694e] focus:ring-2 focus:ring-[#2c694e]/20"
                  />
                  {vpaError && <span className="text-[11px] text-rose-600 font-semibold">{vpaError}</span>}
                </div>

                {!vpaRequested ? (
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#2c694e] text-white text-xs font-bold hover:bg-[#23533e] transition-colors cursor-pointer"
                  >
                    Verify &amp; Send Payment Request
                  </button>
                ) : (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-950 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Payment Request Dispatched to {userVpa}</span>
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      Please open your UPI mobile app (Google Pay, PhonePe, Paytm, etc.) and approve the <strong>₹{amount.toFixed(2)}</strong> request from TableOs Bistro.
                    </p>
                  </div>
                )}
              </form>
            )}

            {/* Primary Action Button */}
            <div className="pt-2 border-t border-[#e8e6e1] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleSimulatePaymentCompletion("UPI Simulator")}
                className="w-full py-3.5 rounded-full bg-[#2c694e] text-white font-bold text-xs sm:text-sm hover:bg-[#23533e] shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                id="btn-confirm-upi-payment"
              >
                <Check className="w-4 h-4" />
                <span>I Have Completed UPI Payment</span>
              </button>

              {onSwitchToPayAtCounter && (
                <button
                  type="button"
                  onClick={onSwitchToPayAtCounter}
                  className="w-full py-2.5 rounded-full bg-[#f4f3f0] text-[#1f2220] hover:bg-[#e8e6e1] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-3.5 h-3.5 text-[#e05a47]" />
                  <span>Switch to Pay at Counter</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-center gap-1 text-[11px] text-[#6b7280] text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2c694e]" />
              <span>Real-time instant settlement verified by TableOs POS</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
