import { useState, FormEvent } from "react";
import { ShieldCheck, Lock, X, KeyRound, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ManagerAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ManagerAuthModal({
  isOpen,
  onClose,
  onSuccess
}: ManagerAuthModalProps) {
  const [managerId, setManagerId] = useState("");
  const [managerPasscode, setManagerPasscode] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const id = managerId.trim().toLowerCase();
    const pass = managerPasscode.trim();

    if (
      (id === "manager" || id === "admin" || id === "1234") &&
      (pass === "manager123" || pass === "admin123" || pass === "1234")
    ) {
      sessionStorage.setItem("manager_authenticated", "true");
      setErrorMsg(null);
      setManagerId("");
      setManagerPasscode("");
      onSuccess();
    } else {
      setErrorMsg("Invalid Manager Credentials. Please check your ID and Passcode.");
    }
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
        id="manager-auth-modal-backdrop"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          id="manager-auth-modal-dialog"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-emerald-950 p-6 text-white relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-white">Manager & Executive Sign In</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Restricted to Restaurant General Managers and Executive Staff
                </p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="p-6 space-y-4">
            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3.5 text-xs text-emerald-900">
              <p className="font-bold flex items-center gap-1.5 text-emerald-950 mb-1">
                <Lock className="h-3.5 w-3.5 text-emerald-700" />
                Confidential Financial Access
              </p>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                The Manager Cash Flow & Analytics module contains proprietary sales metrics, gross profit margins, inventory valuations, and shift drawer audit logs. Customers, kitchen staff, and cashiers are not authorized to view this data.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Manager ID / Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={managerId}
                    onChange={(e) => setManagerId(e.target.value)}
                    placeholder="e.g. manager"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900 placeholder-slate-400 font-medium"
                    autoFocus
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <KeyRound className="h-4 w-4" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Manager Passcode / PIN
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={managerPasscode}
                    onChange={(e) => setManagerPasscode(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900 placeholder-slate-400 font-medium"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <Lock className="h-4 w-4" />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer text-center block mt-2"
                id="submit-manager-login-btn"
              >
                Authorize & Open Manager Analytics
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 flex flex-col gap-3">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Demo Manager Credentials
                </p>
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-600">
                  <span>ID: <strong className="text-slate-900 font-bold">manager</strong></span>
                  <span>Passcode: <strong className="text-slate-900 font-bold">manager123</strong></span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="text-center text-xs font-bold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
