import { useState, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, User, Mail, Lock, Phone, CheckCircle, LogIn, UserPlus } from "lucide-react";

export interface CustomerProfile {
  name: string;
  email: string;
  phone: string;
  isLoggedIn: boolean;
}

interface CustomerLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (profile: CustomerProfile) => void;
}

export default function CustomerLoginModal({
  isOpen,
  onClose,
  onLoginSuccess,
}: CustomerLoginModalProps) {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!email.trim() || !password.trim()) {
      setErrorMsg("Please fill in all required credentials.");
      return;
    }

    if (activeTab === "register" && !name.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    const customerName = activeTab === "register" ? name.trim() : (email.split("@")[0] || "Valued Customer");
    const profile: CustomerProfile = {
      name: customerName,
      email: email.trim(),
      phone: phone.trim() || "9876543210",
      isLoggedIn: true,
    };

    localStorage.setItem("customer_profile", JSON.stringify(profile));
    onLoginSuccess(profile);
    onClose();
  };

  const handleQuickDemoCustomer = () => {
    const demoProfile: CustomerProfile = {
      name: "Nedumaran",
      email: "nedumaran@ngpit.ac.in",
      phone: "9876543210",
      isLoggedIn: true,
    };
    localStorage.setItem("customer_profile", JSON.stringify(demoProfile));
    onLoginSuccess(demoProfile);
    onClose();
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
                Register
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-4 flex-1">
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
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="w-full pl-9.5 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 bg-slate-50/50 text-slate-900 placeholder-slate-400 font-semibold"
                    id="customer-email-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Password *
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
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit phone number"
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
                <span>{activeTab === "login" ? "Sign In to Account" : "Create Account & Continue"}</span>
              </button>

              {/* Demo quick login button */}
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={handleQuickDemoCustomer}
                  className="text-xs font-semibold text-slate-500 hover:text-emerald-700 underline cursor-pointer"
                  id="quick-demo-customer-btn"
                >
                  Quick Login as Demo Customer (Nedumaran)
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
