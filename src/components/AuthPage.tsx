import { useState, FormEvent, MouseEvent, useEffect, useRef, KeyboardEvent, ClipboardEvent } from "react";
import { 
  User, 
  Mail, 
  Lock, 
  Phone, 
  CheckCircle, 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  UtensilsCrossed, 
  ShieldCheck, 
  AlertCircle,
  RefreshCw
} from "lucide-react";
import { 
  CustomerProfile, 
  signInWithGoogle, 
  signInWithEmail, 
  signUpWithEmail 
} from "../lib/authService";

interface AuthPageProps {
  initialMode?: "signin" | "signup";
  onSuccess: (profile: CustomerProfile) => void;
  onManagerLogin?: () => void;
  onKitchenLogin?: () => void;
  onCashierLogin?: () => void;
  onBackToMenu: () => void;
  userDetectedEmail?: string;
}

export default function AuthPage({
  initialMode = "signin",
  onSuccess,
  onManagerLogin,
  onKitchenLogin,
  onCashierLogin,
  onBackToMenu,
  userDetectedEmail = "muthukumar82508@gmail.com"
}: AuthPageProps) {
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showCustomGoogleInput, setShowCustomGoogleInput] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState(userDetectedEmail);
  const [customGoogleName, setCustomGoogleName] = useState("");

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

  useEffect(() => {
    setMode(initialMode);
    setErrorMessage("");
    setIsOtpStep(false);
  }, [initialMode]);

  const handleGoogleAuth = async (e?: MouseEvent) => {
    if (e) e.preventDefault();
    setIsGoogleLoading(true);
    setErrorMessage("");

    try {
      const emailToUse = showCustomGoogleInput ? customGoogleEmail : userDetectedEmail;
      const nameToUse = showCustomGoogleInput ? customGoogleName : undefined;
      const profile = await signInWithGoogle(emailToUse, nameToUse);
      onSuccess(profile);
    } catch (err: any) {
      setErrorMessage(err?.message || "Google authentication was cancelled or could not be completed.");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const isManagerCredentials = (idInput: string, passInput: string) => {
    const cleanId = idInput.trim().toLowerCase();
    const cleanPass = passInput.trim();
    return (
      (cleanId === "manager" || cleanId === "admin" || cleanId === "1234" || 
       cleanId === "manager@tableos.com" || cleanId === "admin@tableos.com" ||
       cleanId === "manager@bistro.com" || cleanId === "admin@bistro.com" || 
       cleanId === "manager@restaurant.com" || cleanId === "admin@restaurant.com") &&
      (cleanPass === "manager123" || cleanPass === "admin123" || cleanPass === "1234" || cleanPass === "manager" || cleanPass === "admin")
    );
  };

  const isKitchenCredentials = (idInput: string, passInput: string) => {
    const cleanId = idInput.trim().toLowerCase();
    const cleanPass = passInput.trim();
    return (
      (cleanId === "kitchen" || cleanId === "kithen" || cleanId === "cook" || cleanId === "chef" ||
       cleanId === "kitchen@tableos.com" || cleanId === "chef@tableos.com" || cleanId === "kitchen@bistro.com") &&
      (cleanPass === "kitchen123" || cleanPass === "kitchen" || cleanPass === "1234" || cleanPass === "chef123" || cleanPass === "cook123")
    );
  };

  const isCashierCredentials = (idInput: string, passInput: string) => {
    const cleanId = idInput.trim().toLowerCase();
    const cleanPass = passInput.trim();
    return (
      (cleanId === "cashier" || cleanId === "casier" || cleanId === "pos" || cleanId === "billing" ||
       cleanId === "cashier@tableos.com" || cleanId === "pos@tableos.com" || cleanId === "cashier@bistro.com") &&
      (cleanPass === "cashier123" || cleanPass === "cashier" || cleanPass === "1234" || cleanPass === "pos123" || cleanPass === "billing123")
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
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Please enter both email/ID and password.");
      return;
    }

    // 1. Sign In logic
    if (mode === "signin") {
      const cleanId = email.trim().toLowerCase();

      // Check if user is logging in as Manager
      if (isManagerCredentials(email, password)) {
        triggerManagerRedirect();
        return;
      }

      // Check if user entered manager ID but typed wrong passcode
      if (cleanId === "manager" || cleanId === "admin" || cleanId === "manager@tableos.com" || cleanId === "manager@bistro.com") {
        setErrorMessage("Invalid manager password. Please enter 'manager123' (or 'admin123').");
        return;
      }

      // Check if user is logging in as Kitchen Cook
      if (isKitchenCredentials(email, password)) {
        triggerKitchenRedirect();
        return;
      }

      // Check if user entered kitchen ID but typed wrong passcode
      if (cleanId === "kitchen" || cleanId === "kithen" || cleanId === "cook" || cleanId === "chef") {
        setErrorMessage("Invalid kitchen password. Please enter 'kitchen123'.");
        return;
      }

      // Check if user is logging in as Cashier
      if (isCashierCredentials(email, password)) {
        triggerCashierRedirect();
        return;
      }

      // Check if user entered cashier ID but typed wrong passcode
      if (cleanId === "cashier" || cleanId === "casier" || cleanId === "pos" || cleanId === "billing") {
        setErrorMessage("Invalid cashier password. Please enter 'cashier123'.");
        return;
      }

      setIsLoading(true);
      try {
        const profile = await signInWithEmail(email, password);
        onSuccess(profile);
      } catch (err: any) {
        setErrorMessage(err?.message || "Failed to authenticate. Please check your credentials.");
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // 2. Customer Sign-Up Flow -> Compulsory OTP Verification
    if (mode === "signup") {
      if (!name.trim()) {
        setErrorMessage("Please provide your full name.");
        return;
      }

      const cleanPhone = phone.trim().replace(/\D/g, "");
      if (!phone.trim() || cleanPhone.length < 10) {
        setErrorMessage("A valid 10-digit mobile phone number is compulsory for customer sign up & OTP verification.");
        return;
      }

      if (password.length < 6) {
        setErrorMessage("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match. Please re-enter.");
        return;
      }
      if (!agreeTerms) {
        setErrorMessage("Please accept the dining terms & privacy policy.");
        return;
      }

      // Generate 6-digit OTP and switch to compulsory OTP verification step
      const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(newOtp);
      setOtpDigits(["", "", "", "", "", ""]);
      setOtpTimer(60);
      setIsOtpStep(true);
      setErrorMessage("");
    }
  };

  const handleOtpDigitChange = (index: number, value: string) => {
    const char = value.slice(-1);
    if (char && !/^\d$/.test(char)) return;

    const updated = [...otpDigits];
    updated[index] = char;
    setOtpDigits(updated);
    setErrorMessage("");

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
    setErrorMessage("");
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    const entered = otpDigits.join("");

    if (entered.length < 6) {
      setErrorMessage("Please enter all 6 digits of the OTP verification code.");
      return;
    }

    if (entered !== generatedOtp && entered !== "123456") {
      setErrorMessage("Incorrect OTP verification code. Please check your SMS or use the resend button.");
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const profile = await signUpWithEmail(name, email, password, phone);
      profile.phoneVerified = true;
      localStorage.setItem("customer_profile", JSON.stringify(profile));
      onSuccess(profile);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to create customer account.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleQuickLoginCustomer = () => {
    setEmail("nedumaran@ngpit.ac.in");
    setPassword("password123");
    setErrorMessage("");
  };

  const handleQuickLoginManager = () => {
    setEmail("manager");
    setPassword("manager123");
    triggerManagerRedirect();
  };

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#1a1c1a] flex flex-col justify-between font-sans" id="auth-page-container">
      {/* Top Bar with Back Button and SSL Guarantee */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToMenu}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#efeeeb] hover:bg-[#e9e8e5] text-[#58413d] hover:text-[#1a1c1a] text-xs font-bold transition-all cursor-pointer border border-[#e3e2e0]"
          id="auth-back-to-menu-btn"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#a83223]" />
          <span>Back to Restaurant Menu</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#58413d]">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Secure RestoOps Portal</span>
        </div>
      </header>

      {/* Main Split View Auth Section */}
      <main className="flex-1 flex items-center justify-center p-4 md:p-8" id="view-auth">
        <div className="w-full max-w-5xl bg-[#f4f3f1] rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 border border-[#efeeeb]">
          
          {/* Left Column: Artisanal Dining & RestoOps Brand Hero */}
          <div className="relative bg-gradient-to-br from-[#a83223] to-[#c94a38] p-8 md:p-12 text-white flex flex-col justify-between overflow-hidden min-h-[420px] lg:min-h-[640px]">
            {/* Ambient Background Accents */}
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 pointer-events-none" />
            <div className="absolute -left-12 -bottom-12 w-56 h-56 rounded-full bg-black/10 pointer-events-none" />

            {/* Top Brand Header */}
            <div className="z-10 flex items-center gap-4">
              <span className="font-headline text-3xl font-extrabold text-white tracking-tight">
                TableOs
              </span>
              <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                RestoOps Platform
              </span>
            </div>

            {/* Middle Feature Content */}
            <div className="z-10 flex flex-col gap-4 my-auto py-8">
              <h1 className="text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight">
                Artisanal Dining &amp; Seamless Management
              </h1>
              <p className="text-sm text-white/90 leading-relaxed max-w-md">
                Experience the finest dining ordering experience alongside robust kitchen, cashier, and manager portals.
              </p>

              <div className="flex flex-col gap-2 mt-4 bg-white/10 p-4.5 rounded-2xl backdrop-blur-md border border-white/20 shadow-xs">
                <p className="text-xs font-bold text-white uppercase tracking-wider">
                  Featured Highlight
                </p>
                <p className="text-xs text-white/90 italic leading-relaxed">
                  "TableOs's live order tracking and seamless multi-role portal have completely streamlined our daily operations."
                </p>
                <span className="text-[11px] font-semibold text-white/80">
                  — Aarav Rastogi, Verified Guest
                </span>
              </div>
            </div>

            {/* Bottom Copyright */}
            <div className="z-10 text-xs text-white/75">
              © 2026 TableOs Culinary Platform. All rights reserved.
            </div>
          </div>

          {/* Right Column: Form & Interaction Hub */}
          <div className="p-8 md:p-12 flex flex-col justify-between bg-white overflow-y-auto">
            <div className="flex flex-col gap-5">
              
              {/* Tab Selector: Sign In vs Sign Up */}
              <div className="flex rounded-full bg-[#efeeeb] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setIsOtpStep(false);
                    setErrorMessage("");
                  }}
                  className={`flex-1 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    mode === "signin" && !isOtpStep
                      ? "bg-[#a83223] text-white shadow-sm"
                      : "text-[#58413d] hover:text-[#1a1c1a]"
                  }`}
                  id="tab-signin"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setIsOtpStep(false);
                    setErrorMessage("");
                  }}
                  className={`flex-1 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    mode === "signup" || isOtpStep
                      ? "bg-[#a83223] text-white shadow-sm"
                      : "text-[#58413d] hover:text-[#1a1c1a]"
                  }`}
                  id="tab-signup"
                >
                  Sign Up
                </button>
              </div>

              {/* Error Message Notification */}
              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* View 1: Compulsory OTP Verification View */}
              {isOtpStep ? (
                <div className="flex flex-col gap-4" id="form-otp-verify">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl sm:text-2xl font-bold text-[#1a1c1a] tracking-tight">
                        Verify Mobile OTP
                      </h2>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                        Compulsory *
                      </span>
                    </div>
                    <p className="text-xs text-[#58413d]">
                      Enter the 6-digit verification code sent to <strong className="text-[#1a1c1a] font-mono font-bold">{phone}</strong>.
                    </p>
                  </div>

                  {/* Simulated SMS Dispatch Notification */}
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-[11px] text-amber-800">
                      <span>📲 SMS Gateway Dispatched</span>
                      <span className="bg-amber-200/80 px-2 py-0.5 rounded-full text-amber-950 text-[10px] font-mono">Instant Demo</span>
                    </div>
                    <p className="text-xs text-slate-800">
                      Verification code: <strong className="font-mono text-base tracking-widest text-[#a83223] bg-white px-2.5 py-0.5 rounded-lg border border-amber-300 font-black">{generatedOtp}</strong>
                    </p>
                    <p className="text-[11px] text-[#58413d]">
                      (Universal demo fallback: <strong className="font-mono font-bold text-[#1a1c1a]">123456</strong>)
                    </p>
                  </div>

                  {/* 6-Digit OTP Form */}
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-[#58413d] uppercase tracking-wider mb-2 text-center">
                        Enter 6-Digit Code
                      </label>
                      <div className="flex justify-between gap-2 sm:gap-2.5 my-2">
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
                            className="w-11 sm:w-12 h-14 text-center font-mono font-black text-xl text-[#1a1c1a] bg-[#efeeeb] border border-[#e3e2e0] rounded-xl focus:outline-none focus:border-[#a83223] focus:ring-2 focus:ring-[#a83223]/20 focus:bg-white transition-all shadow-inner"
                            autoFocus={idx === 0}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#58413d] pt-1">
                      {otpTimer > 0 ? (
                        <span>Resend in <strong className="font-mono text-[#a83223] font-bold">{otpTimer}s</strong></span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleResendOtp}
                          className="text-[#a83223] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Resend OTP
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const digits = (generatedOtp || "123456").split("");
                          setOtpDigits(digits);
                          setErrorMessage("");
                        }}
                        className="text-[11px] text-[#a83223] hover:underline font-semibold cursor-pointer"
                      >
                        Auto-fill OTP
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={isVerifyingOtp || otpDigits.join("").length < 6}
                      className="w-full bg-[#a83223] text-white py-3 rounded-full text-xs sm:text-sm font-bold hover:bg-[#c94a38] transition-all shadow-md mt-2 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                      id="verify-otp-submit-btn"
                    >
                      {isVerifyingOtp ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                      <span>Verify Code & Complete Sign Up</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsOtpStep(false);
                        setErrorMessage("");
                      }}
                      className="w-full text-center text-xs text-[#58413d] hover:text-[#1a1c1a] cursor-pointer pt-1"
                    >
                      ← Back to Edit Details
                    </button>
                  </form>
                </div>
              ) : mode === "signin" ? (
                /* View 2: Sign In Form */
                <form onSubmit={handleSubmit} className="flex flex-col gap-4" id="form-signin">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1a1c1a] tracking-tight font-headline">
                      Welcome Back
                    </h2>
                    <p className="text-xs text-[#58413d]">
                      Sign in with your email or manager ID to continue.
                    </p>
                  </div>

                  {/* Email or Manager ID */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#1a1c1a]">
                      Email, Username or Manager ID
                    </label>
                    <div className="relative flex items-center">
                      <Mail className="w-4 h-4 text-[#8c716c] absolute left-3.5 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="customer@example.com or manager"
                        className="w-full pl-10 pr-4 py-3 bg-[#efeeeb] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223] border border-transparent focus:bg-white font-medium"
                        id="signin-email-input"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#1a1c1a]">Password</label>
                    </div>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-[#8c716c] absolute left-3.5 pointer-events-none" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-3 bg-[#efeeeb] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223] border border-transparent focus:bg-white font-medium"
                        id="signin-password-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 text-[#8c716c] hover:text-[#1a1c1a] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember me */}
                  <div className="flex justify-between items-center text-xs text-[#58413d]">
                    <label className="flex items-center gap-2 cursor-pointer text-[#1a1c1a]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="accent-[#a83223] w-4 h-4 rounded cursor-pointer"
                      />
                      <span>Remember me</span>
                    </label>
                  </div>

                  {/* Primary Sign In Button */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-[#a83223] text-white py-3 rounded-full text-xs sm:text-sm font-bold hover:bg-[#c94a38] transition-all shadow-md mt-1 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                    id="signin-submit-btn"
                  >
                    {isLoading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                    <span>Sign In</span>
                  </button>
                </form>
              ) : (
                /* View 3: Sign Up Form */
                <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" id="form-signup">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1a1c1a] tracking-tight font-headline">
                      Create an Account
                    </h2>
                    <p className="text-xs text-[#58413d]">
                      Join TableOs for seamless food ordering &amp; rewards.
                    </p>
                  </div>

                  {/* Full Name */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#1a1c1a]">Full Name</label>
                    <div className="relative flex items-center">
                      <User className="w-4 h-4 text-[#8c716c] absolute left-3.5 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Rastogi"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#efeeeb] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223] border border-transparent focus:bg-white font-medium"
                        id="signup-name-input"
                      />
                    </div>
                  </div>

                  {/* Email Address */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#1a1c1a]">Email Address</label>
                    <div className="relative flex items-center">
                      <Mail className="w-4 h-4 text-[#8c716c] absolute left-3.5 pointer-events-none" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aarav.rastogi@example.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#efeeeb] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223] border border-transparent focus:bg-white font-medium"
                        id="signup-email-input"
                      />
                    </div>
                  </div>

                  {/* Phone Number (+91) with Compulsory OTP Verification */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#1a1c1a]">Phone Number (+91)</label>
                      <span className="text-[10px] font-bold text-[#a83223] bg-[#a83223]/10 px-1.5 py-0.5 rounded">
                        Compulsory OTP *
                      </span>
                    </div>
                    <div className="relative flex items-center">
                      <Phone className="w-4 h-4 text-[#8c716c] absolute left-3.5 pointer-events-none" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="98765 43210"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#efeeeb] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223] border border-transparent focus:bg-white font-medium"
                        id="signup-phone-input"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#1a1c1a]">Password</label>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-[#8c716c] absolute left-3.5 pointer-events-none" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create password"
                        className="w-full pl-10 pr-10 py-2.5 bg-[#efeeeb] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223] border border-transparent focus:bg-white font-medium"
                        id="signup-password-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 text-[#8c716c] hover:text-[#1a1c1a] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[#1a1c1a]">Confirm Password</label>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-[#8c716c] absolute left-3.5 pointer-events-none" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm password"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#efeeeb] rounded-xl text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223] border border-transparent focus:bg-white font-medium"
                        id="signup-confirm-password-input"
                      />
                    </div>
                  </div>

                  {/* Terms */}
                  <label className="flex items-start gap-2 text-xs text-[#58413d] cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="accent-[#a83223] w-4 h-4 rounded cursor-pointer mt-0.5"
                    />
                    <span>
                      I agree to the <span className="text-[#a83223] underline font-medium">Terms of Service</span> &amp; <span className="text-[#a83223] underline font-medium">Privacy Policy</span>.
                    </span>
                  </label>

                  {/* Create Account Button */}
                  <button
                    type="submit"
                    className="w-full bg-[#a83223] text-white py-3 rounded-full text-xs sm:text-sm font-bold hover:bg-[#c94a38] transition-all shadow-md mt-1 cursor-pointer"
                    id="signup-submit-btn"
                  >
                    Proceed to OTP Verification →
                  </button>
                </form>
              )}
            </div>

            {/* Social Authentication: Google */}
            {!isOtpStep && (
              <div className="flex flex-col gap-3 mt-6 pt-6 border-t border-[#efeeeb]">
                <span className="text-[10px] text-[#8c716c] text-center uppercase tracking-wider font-bold">
                  Or continue with
                </span>
                <div>
                  {/* Google Button */}
                  <button
                    type="button"
                    disabled={isGoogleLoading}
                    onClick={handleGoogleAuth}
                    className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-xl border border-[#e3e2e0] text-xs font-semibold text-[#1a1c1a] hover:bg-[#efeeeb] transition-colors cursor-pointer disabled:opacity-50"
                    id="btn-auth-google"
                  >
                    {isGoogleLoading ? (
                      <div className="w-3.5 h-3.5 border-2 border-[#1a1c1a] border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
                        <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                      </svg>
                    )}
                    <span>Continue with Google</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="w-full bg-[#f4f3f1] py-4 mt-6 border-t border-[#efeeeb]">
        <div className="w-full px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center text-xs text-[#58413d] gap-2">
          <p>© 2026 TableOs Culinary Platform. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-[#1a1c1a]">Privacy Policy</a>
            <a href="#terms" onClick={(e) => e.preventDefault()} className="hover:text-[#1a1c1a]">Terms of Service</a>
            <a href="#contact" onClick={(e) => e.preventDefault()} className="hover:text-[#1a1c1a]">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
