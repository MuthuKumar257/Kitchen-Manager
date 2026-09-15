import { useState, FormEvent, useEffect, useRef, KeyboardEvent, ClipboardEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, User, Mail, Lock, Phone, CheckCircle, LogIn, UserPlus, ExternalLink, ShieldCheck, ArrowLeft, RefreshCw, KeyRound } from "lucide-react";
import { CustomerProfile, signInWithGoogle } from "../lib/authService";

export type { CustomerProfile };

interface CustomerLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (profile: CustomerProfile) => void;
  onManagerLogin?: () => void;
  onKitchenLogin?: () => void;
  onCashierLogin?: () => void;
  onOpenFullAuthPage?: (mode: "signin" | "signup") => void;
}

export default function CustomerLoginModal({
  isOpen,
  onClose,
  onLoginSuccess,
  onManagerLogin,
  onKitchenLogin,
  onCashierLogin,
  onOpenFullAuthPage,
}: CustomerLoginModalProps) {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Compulsory Customer OTP State
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpTimer, setOtpTimer] = useState(60);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let interval: any;
    if (isOtpStep && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isOtpStep, otpTimer]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setErrorMsg("");
    try {
      const profile = await signInWithGoogle();
      onLoginSuccess(profile);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Google sign in failed.");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const isManagerCredentials = (idInput: string, passInput: string) => {
    const id = idInput.trim().toLowerCase();
    const pass = passInput.trim();
    return (
      (id === "manager" || id === "admin" || id === "1234" || 
       id === "manager@tableos.com" || id === "admin@tableos.com" ||
       id === "manager@bistro.com" || id === "admin@bistro.com" ||
       id === "manager@restaurant.com" || id === "admin@restaurant.com") &&
      (pass === "manager123" || pass === "admin123" || pass === "1234" || pass === "manager" || pass === "admin")
    );
  };

  const isKitchenCredentials = (idInput: string, passInput: string) => {
    const id = idInput.trim().toLowerCase();
    const pass = passInput.trim();
    return (
      (id === "kitchen" || id === "kithen" || id === "cook" || id === "chef" ||
       id === "kitchen@tableos.com" || id === "chef@tableos.com" || id === "kitchen@bistro.com") &&
      (pass === "kitchen123" || pass === "kitchen" || pass === "1234" || pass === "chef123" || pass === "cook123")
    );
  };

  const isCashierCredentials = (idInput: string, passInput: string) => {
    const id = idInput.trim().toLowerCase();
    const pass = passInput.trim();
    return (
      (id === "cashier" || id === "casier" || id === "pos" || id === "billing" ||
       id === "cashier@tableos.com" || id === "pos@tableos.com" || id === "cashier@bistro.com") &&
      (pass === "cashier123" || pass === "cashier" || pass === "1234" || pass === "pos123" || pass === "billing123")
    );
  };

  const triggerManagerRedirect = () => {
    sessionStorage.setItem("manager_authenticated", "true");
    sessionStorage.setItem("manager_active", "true");
    localStorage.setItem("manager_authenticated", "true");
    window.history.pushState({}, "", "/manager");
    window.dispatchEvent(new Event("popstate"));
    if (onManagerLogin) {
      onManagerLogin();
    }
    onClose();
  };

  const triggerKitchenRedirect = () => {
    sessionStorage.setItem("kitchen_authenticated", "true");
    sessionStorage.setItem("kitchen_active", "true");
    localStorage.setItem("kitchen_authenticated", "true");
    window.history.pushState({}, "", "/kitchen");
    window.dispatchEvent(new Event("popstate"));
    if (onKitchenLogin) {
      onKitchenLogin();
    }
    onClose();
  };

  const triggerCashierRedirect = () => {
    sessionStorage.setItem("cashier_authenticated", "true");
    sessionStorage.setItem("cashier_active", "true");
    localStorage.setItem("cashier_authenticated", "true");
    window.history.pushState({}, "", "/cashier");
    window.dispatchEvent(new Event("popstate"));
    if (onCashierLogin) {
      onCashierLogin();
    }
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!email.trim() || !password.trim()) {
      setErrorMsg("Please fill in all required credentials.");
      return;
    }

    // 1. Check if user is logging in with Staff ID & Password
    if (activeTab === "login") {
      if (isManagerCredentials(email, password)) {
        triggerManagerRedirect();
        return;
      }

      if (isKitchenCredentials(email, password)) {
        triggerKitchenRedirect();
        return;
      }

      if (isCashierCredentials(email, password)) {
        triggerCashierRedirect();
        return;
      }

      // Customer Login
      const customerName = email.split("@")[0] || "Valued Customer";
      const profile: CustomerProfile = {
        name: customerName,
        email: email.trim(),
        phone: phone.trim() || "9876543210",
        isLoggedIn: true,
        authProvider: "email",
      };

      localStorage.setItem("customer_profile", JSON.stringify(profile));
      onLoginSuccess(profile);
      onClose();
      return;
    }

    // 2. Customer Registration Flow -> Compulsory OTP Verification
    if (activeTab === "register") {
      if (!name.trim()) {
        setErrorMsg("Please enter your full name.");
        return;
      }

      const cleanPhone = phone.trim().replace(/\D/g, "");
      if (!phone.trim() || cleanPhone.length < 10) {
        setErrorMsg("Compulsory phone number (at least 10 digits) is required for customer OTP verification.");
        return;
      }

      if (password.length < 6) {
        setErrorMsg("Password must be at least 6 characters long.");
        return;
      }

      // Generate 6-digit OTP
      const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(newOtp);
      setOtpDigits(["", "", "", "", "", ""]);
      setOtpTimer(60);
      setIsOtpStep(true);
      setErrorMsg("");
    }
  };

  const handleOtpDigitChange = (index: number, value: string) => {
    const char = value.slice(-1);
    if (char && !/^\d$/.test(char)) return;

    const updated = [...otpDigits];
    updated[index] = char;
    setOtpDigits(updated);
    setErrorMsg("");

    // Auto-advance
    if (char && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const updated = [...otpDigits];
    for (let i = 0; i < 6; i++) {
      updated[i] = pasted[i] || "";
    }
    setOtpDigits(updated);
    if (pasted.length === 6) {
      otpInputRefs.current[5]?.focus();
    }
  };

  const handleResendOtp = () => {
    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(newOtp);
    setOtpDigits(["", "", "", "", "", ""]);
    setOtpTimer(60);
    setErrorMsg("");
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const entered = otpDigits.join("");

    if (entered.length < 6) {
      setErrorMsg("Please enter the complete 6-digit OTP code.");
      return;
    }

    // Strictly compulsory validation: must match generated OTP or demo 123456
    if (entered !== generatedOtp && entered !== "123456") {
      setErrorMsg("Invalid OTP verification code. Please check the code sent to your phone.");
      return;
    }

    setIsVerifyingOtp(true);
    setTimeout(() => {
      const profile: CustomerProfile = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        isLoggedIn: true,
        authProvider: "email",
        phoneVerified: true,
      } as any;

      localStorage.setItem("customer_profile", JSON.stringify(profile));
      setIsVerifyingOtp(false);
      onLoginSuccess(profile);
      onClose();
    }, 400);
  };

  const handleQuickDemoCustomer = () => {
    const demoProfile: CustomerProfile = {
      name: "Nedumaran",
      email: "nedumaran@ngpit.ac.in",
      phone: "9876543210",
      isLoggedIn: true,
      authProvider: "demo"
    };
    localStorage.setItem("customer_profile", JSON.stringify(demoProfile));
    onLoginSuccess(demoProfile);
    onClose();
  };

  const handleQuickManagerFill = () => {
    setEmail("manager");
    setPassword("manager123");
    setErrorMsg("");
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto" id="customer-login-modal">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        />

        {/* Modal Container */}
        <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-xl transition-all w-full max-w-md border border-slate-100 flex flex-col"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4.5 bg-slate-50/50">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-sans tracking-tight">
                  {activeTab === "login" ? "Customer Account Sign In" : "Register Customer Account"}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Access digital ordering, save preferences & view live orders
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                id="close-customer-login-btn"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Modal Body */}
            {isOtpStep ? (
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <button
                    type="button"
                    onClick={() => { setIsOtpStep(false); setErrorMsg(""); }}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                    title="Back to registration"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="flex-1">
                    <span className="text-[10px] uppercase font-extrabold text-emerald-600 tracking-wider">
                      Compulsory Security Step
                    </span>
                    <h4 className="text-base font-bold text-slate-900">
                      Verify Mobile OTP
                    </h4>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  We've dispatched a 6-digit verification code to <strong className="text-slate-900 font-semibold">{phone}</strong>. Mobile OTP verification is compulsory to register your customer account.
                </p>

                {/* Simulated SMS Alert Banner */}
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                  <div className="flex items-center justify-between font-bold text-[11px] text-amber-800">
                    <span>📲 Simulated SMS Dispatch</span>
                    <span className="text-[10px] bg-amber-200/80 px-1.5 py-0.5 rounded text-amber-900 font-mono">Instant</span>
                  </div>
                  <p className="text-xs">
                    Your verification code is: <strong className="font-mono text-sm tracking-widest text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300 font-black">{generatedOtp}</strong>
                  </p>
                  <p className="text-[10px] text-amber-700">
                    (You can also use demo fallback code: <strong className="font-mono font-bold">123456</strong>)
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl flex items-center gap-2">
                    <X className="h-4 w-4 shrink-0 text-rose-500" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* 6 Digit OTP Inputs */}
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="flex justify-between gap-2 my-2">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => (otpInputRefs.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        className="w-11 h-12 text-center font-mono font-black text-lg text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-600 shadow-2xs"
                        autoFocus={idx === 0}
                      />
                    ))}
                  </div>

                  {/* Resend Timer */}
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    {otpTimer > 0 ? (
                      <span>Resend code in <strong className="font-mono text-slate-700 font-bold">{otpTimer}s</strong></span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" /> Resend OTP Code
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const updated = (generatedOtp || "123456").split("");
                        setOtpDigits(updated);
                        setErrorMsg("");
                      }}
                      className="text-[11px] text-amber-700 hover:underline font-semibold cursor-pointer"
                    >
                      Quick fill OTP
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifyingOtp || otpDigits.join("").length < 6}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
                  >
                    {isVerifyingOtp ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                    <span>Verify Code & Complete Registration</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setIsOtpStep(false); setErrorMsg(""); }}
                    className="w-full text-center text-xs text-slate-500 hover:text-slate-800 cursor-pointer pt-1"
                  >
                    ← Edit Name, Phone, or Password
                  </button>
                </form>
              </div>
            ) : (
              <>
                {/* Tab Switcher */}
                <div className="flex border-b border-slate-100 bg-slate-100/60 p-1 m-4 rounded-xl">
                  <button
                    type="button"
                    onClick={() => { setActiveTab("login"); setErrorMsg(""); }}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeTab === "login"
                        ? "bg-white text-emerald-800 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                    id="tab-customer-login"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveTab("register"); setErrorMsg(""); }}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeTab === "register"
                        ? "bg-white text-emerald-800 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                    id="tab-customer-register"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Register (OTP Required)
                  </button>
                </div>

                {/* Google Authentication Quick Button */}
                <div className="px-6 pt-2 pb-1">
                  <button
                    type="button"
                    disabled={isGoogleLoading}
                    onClick={handleGoogleSignIn}
                    className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold border border-slate-200 shadow-xs flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
                    id="modal-google-auth-btn"
                  >
                    {isGoogleLoading ? (
                      <div className="w-3.5 h-3.5 border-2 border-slate-700 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                        />
                      </svg>
                    )}
                    <span>Continue with Google</span>
                  </button>

                  <div className="relative flex items-center justify-center my-3.5">
                    <div className="border-t border-slate-200 w-full" />
                    <span className="bg-white px-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider relative z-10">
                      Or with email / manager ID
                    </span>
                  </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-3.5 flex-1">
                  {errorMsg && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl flex items-center gap-2">
                      <X className="h-4 w-4 shrink-0 text-rose-500" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {activeTab === "register" && (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Nedumaran"
                          className="w-full pl-9.5 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 bg-slate-50/50 text-slate-900 placeholder-slate-400 font-semibold"
                          id="customer-reg-name-input"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      {activeTab === "login" ? "Email Address or Manager ID *" : "Email Address *"}
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type={activeTab === "login" ? "text" : "email"}
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={activeTab === "login" ? "customer@example.com or manager" : "customer@example.com"}
                        className="w-full pl-9.5 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 bg-slate-50/50 text-slate-900 placeholder-slate-400 font-semibold"
                        id="customer-email-input"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Password / Passcode *
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9.5 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 bg-slate-50/50 text-slate-900 placeholder-slate-400 font-semibold"
                        id="customer-pass-input"
                      />
                    </div>
                  </div>

                  {activeTab === "register" && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Phone Number (Compulsory for OTP) *
                        </label>
                        <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                          Required
                        </span>
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="10-digit mobile number"
                          className="w-full pl-9.5 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 bg-slate-50/50 text-slate-900 placeholder-slate-400 font-semibold"
                          id="customer-phone-input"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer text-center flex items-center justify-center gap-2 mt-2"
                    id="submit-customer-auth-btn"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>
                      {activeTab === "login" 
                        ? "Sign In to Account" 
                        : "Proceed to OTP Verification"}
                    </span>
                  </button>

                  {/* Manager Portal Hint & Quick Fill */}
                  {activeTab === "login" && (
                    <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Manager access? Use <code className="bg-slate-200 px-1 rounded font-bold text-slate-900">manager</code> / <code className="bg-slate-200 px-1 rounded font-bold text-slate-900">manager123</code></span>
                      </div>
                      <button
                        type="button"
                        onClick={handleQuickManagerFill}
                        className="text-[10px] font-bold text-amber-700 hover:text-amber-800 underline cursor-pointer shrink-0 ml-2"
                        id="quick-fill-manager-btn"
                      >
                        Fill Manager
                      </button>
                    </div>
                  )}

                  {/* Demo quick login button and full page link */}
                  <div className="pt-2 text-center space-y-1.5">
                    <button
                      type="button"
                      onClick={handleQuickDemoCustomer}
                      className="text-xs font-semibold text-slate-500 hover:text-emerald-700 underline cursor-pointer"
                      id="quick-demo-customer-btn"
                    >
                      Quick Login as Demo Customer (Nedumaran)
                    </button>

                    {onOpenFullAuthPage && (
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenFullAuthPage(activeTab === "login" ? "signin" : "signup");
                          }}
                          className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center justify-center gap-1 mx-auto cursor-pointer hover:underline"
                          id="open-full-auth-page-link"
                        >
                          <span>Open Full Sign In & Sign Up Page</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </form>
              </>
            )}
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
