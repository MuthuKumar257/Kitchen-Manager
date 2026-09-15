import { CustomerProfile } from "../CustomerLoginModal";
import { User, Mail, Phone, MapPin, LogOut, LogIn, CheckCircle, Plus, Trash2, Edit3, Building, Home, Briefcase } from "lucide-react";
import { signInWithGoogle, logOutCustomer } from "../../lib/authService";
import { useState, useEffect, FormEvent } from "react";

interface ProfileViewProps {
  customerProfile: CustomerProfile | null;
  onProfileUpdated: (profile: CustomerProfile | null) => void;
  onOpenAuthPage: (mode: "signin" | "signup") => void;
  onShowToast: (msg: string, type?: "success" | "error") => void;
}

export default function ProfileView({
  customerProfile,
  onProfileUpdated,
  onOpenAuthPage,
  onShowToast,
}: ProfileViewProps) {
  const [savedAddress, setSavedAddress] = useState<string>(() => {
    return localStorage.getItem("customer_saved_address") || "";
  });
  const [addressLabel, setAddressLabel] = useState<string>(() => {
    return localStorage.getItem("customer_address_label") || "Home";
  });

  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  // Address form fields
  const [formFlatNo, setFormFlatNo] = useState("");
  const [formStreet, setFormStreet] = useState("");
  const [formCity, setFormCity] = useState("");
  const [formPincode, setFormPincode] = useState("");
  const [formLabel, setFormLabel] = useState("Home");

  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Sync state if localStorage changes
  useEffect(() => {
    const existing = localStorage.getItem("customer_saved_address");
    if (existing) {
      setSavedAddress(existing);
    }
  }, []);

  // Fallback demo profile if not logged in
  const profile: CustomerProfile = customerProfile || {
    name: "Aarav Rastogi",
    email: "aarav.rastogi@example.com",
    phone: "+91 98765 43210",
    authProvider: "email",
    isLoggedIn: false,
  };

  const isActuallyLoggedIn = !!customerProfile;

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      const p = await signInWithGoogle();
      onProfileUpdated(p);
      onShowToast(`Welcome, ${p.name}! Signed in with Google.`, "success");
    } catch (err: any) {
      onShowToast(err?.message || "Google sign in failed", "error");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleLogout = async () => {
    await logOutCustomer();
    onProfileUpdated(null);
    onShowToast("Logged out of customer profile.");
  };

  const handleStartAddAddress = () => {
    setFormFlatNo("");
    setFormStreet("");
    setFormCity("");
    setFormPincode("");
    setFormLabel("Home");
    setIsAddingAddress(true);
    setIsEditingAddress(false);
  };

  const handleStartEditAddress = () => {
    setFormFlatNo(savedAddress);
    setFormStreet("");
    setFormCity("");
    setFormPincode("");
    setFormLabel(addressLabel || "Home");
    setIsEditingAddress(true);
    setIsAddingAddress(false);
  };

  const handleSaveAddress = (e: FormEvent) => {
    e.preventDefault();
    let fullAddr = "";
    if (isEditingAddress) {
      fullAddr = formFlatNo.trim();
    } else {
      const parts = [formFlatNo.trim(), formStreet.trim(), formCity.trim(), formPincode.trim()].filter(Boolean);
      fullAddr = parts.join(", ");
    }

    if (!fullAddr) {
      onShowToast("Please enter a valid address.", "error");
      return;
    }

    localStorage.setItem("customer_saved_address", fullAddr);
    localStorage.setItem("customer_address_label", formLabel);
    setSavedAddress(fullAddr);
    setAddressLabel(formLabel);
    setIsAddingAddress(false);
    setIsEditingAddress(false);
    onShowToast("Delivery address saved successfully!", "success");
  };

  const handleDeleteAddress = () => {
    localStorage.removeItem("customer_saved_address");
    localStorage.removeItem("customer_address_label");
    setSavedAddress("");
    setIsEditingAddress(false);
    setIsAddingAddress(false);
    onShowToast("Saved address removed.", "success");
  };

  return (
    <div className="flex flex-col w-full max-w-4xl mx-auto px-4 sm:px-6 my-6 pb-20" id="view-profile">
      <div className="mb-6">
        <span className="text-[#a83223] text-xs font-bold uppercase tracking-wider">
          Account Settings
        </span>
        <h1 className="font-headline text-3xl sm:text-4xl font-extrabold text-[#1a1c1a]">
          Customer Profile
        </h1>
      </div>

      <div className="bg-[#f4f3f1] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#efeeeb] flex flex-col gap-6">
        {/* Profile Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border-b border-[#e9e8e5] pb-6">
          <div className="flex items-center gap-4 sm:gap-6">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-[#a83223] object-cover shadow-sm"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#a83223] text-white flex items-center justify-center font-headline text-xl sm:text-2xl font-bold shadow-sm">
                <span>{profile.name.slice(0, 2).toUpperCase()}</span>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#1a1c1a]">
                  {profile.name}
                </h2>
                {profile.authProvider === "google" && (
                  <span className="inline-flex items-center gap-1 text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded-full font-bold text-slate-700 shadow-2xs" title="Verified with Google">
                    <svg className="w-3 h-3" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
                      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                    </svg>
                    <span>Google Verified</span>
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-[#58413d]">
                {profile.email} • {profile.phone || "+91 98765 43210"}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {isActuallyLoggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2 rounded-full border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                id="profile-logout-btn"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isGoogleLoading}
                  onClick={handleGoogleSignIn}
                  className="px-4 py-2 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
                  id="profile-google-login-btn"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                  </svg>
                  <span>Google Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuthPage("signin")}
                  className="px-4 py-2 rounded-full bg-[#a83223] hover:bg-[#c94a38] text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In / Sign Up</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Saved Addresses Section */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-headline font-bold text-base text-[#1a1c1a]">
              Saved Addresses
            </h3>
            {savedAddress && !isEditingAddress && !isAddingAddress && (
              <button
                type="button"
                onClick={handleStartEditAddress}
                className="text-xs text-[#a83223] hover:text-[#c94a38] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Address</span>
              </button>
            )}
          </div>

          {/* If address is already saved */}
          {savedAddress && !isEditingAddress && !isAddingAddress && (
            <div className="p-4 sm:p-5 bg-white rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-[#e3e2e0] shadow-xs">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-[#fde8e5] text-[#a83223] mt-0.5 shrink-0">
                  {addressLabel === "Work" ? (
                    <Briefcase className="w-4 h-4" />
                  ) : (
                    <Home className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-headline font-bold text-sm text-[#1a1c1a]">
                      {addressLabel} Address
                    </h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Default Delivery
                    </span>
                  </div>
                  <p className="text-xs text-[#58413d] mt-1 leading-relaxed max-w-xl">
                    {savedAddress}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={handleStartEditAddress}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAddress}
                  className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                  title="Delete Address"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          )}

          {/* If editing existing saved address */}
          {isEditingAddress && (
            <form onSubmit={handleSaveAddress} className="p-5 bg-white rounded-2xl border border-[#e3e2e0] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-headline font-bold text-sm text-[#1a1c1a] flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-[#a83223]" />
                  <span>Edit Delivery Address</span>
                </h4>
                <div className="flex items-center gap-2">
                  {["Home", "Work", "Other"].map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setFormLabel(label)}
                      className={`text-xs px-2.5 py-1 rounded-full font-bold transition-all cursor-pointer ${
                        formLabel === label
                          ? "bg-[#a83223] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#58413d] uppercase mb-1">
                  Full Address
                </label>
                <textarea
                  rows={3}
                  required
                  value={formFlatNo}
                  onChange={(e) => setFormFlatNo(e.target.value)}
                  placeholder="e.g. Flat 402, Riviera Apartments, Connaught Place, New Delhi - 110001"
                  className="w-full p-3 bg-[#faf9f6] rounded-xl text-xs text-[#1a1c1a] border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingAddress(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#a83223] hover:bg-[#c94a38] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* If adding new address */}
          {isAddingAddress && (
            <form onSubmit={handleSaveAddress} className="p-5 bg-white rounded-2xl border border-[#e3e2e0] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-headline font-bold text-sm text-[#1a1c1a] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#a83223]" />
                  <span>Add New Delivery Address</span>
                </h4>
                <div className="flex items-center gap-2">
                  {["Home", "Work", "Other"].map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setFormLabel(label)}
                      className={`text-xs px-2.5 py-1 rounded-full font-bold transition-all cursor-pointer ${
                        formLabel === label
                          ? "bg-[#a83223] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-[#58413d] uppercase mb-1">
                    Flat / House No. / Building *
                  </label>
                  <input
                    type="text"
                    required
                    value={formFlatNo}
                    onChange={(e) => setFormFlatNo(e.target.value)}
                    placeholder="e.g. Flat 402, Block B"
                    className="w-full p-2.5 bg-[#faf9f6] rounded-xl text-xs text-[#1a1c1a] border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#58413d] uppercase mb-1">
                    Street / Area / Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={formStreet}
                    onChange={(e) => setFormStreet(e.target.value)}
                    placeholder="e.g. Near Metro Station, Connaught Place"
                    className="w-full p-2.5 bg-[#faf9f6] rounded-xl text-xs text-[#1a1c1a] border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#58413d] uppercase mb-1">
                    City / Town *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="e.g. New Delhi"
                    className="w-full p-2.5 bg-[#faf9f6] rounded-xl text-xs text-[#1a1c1a] border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#58413d] uppercase mb-1">
                    Pincode / Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formPincode}
                    onChange={(e) => setFormPincode(e.target.value)}
                    placeholder="e.g. 110001"
                    className="w-full p-2.5 bg-[#faf9f6] rounded-xl text-xs text-[#1a1c1a] border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#a83223]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingAddress(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#a83223] hover:bg-[#c94a38] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  Save Delivery Address
                </button>
              </div>
            </form>
          )}

          {/* Empty State: If no address is saved and not adding */}
          {!savedAddress && !isAddingAddress && (
            <div className="p-6 bg-white rounded-2xl border border-dashed border-slate-300 flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#fde8e5] text-[#a83223] flex items-center justify-center">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-headline font-bold text-sm text-[#1a1c1a]">
                  No Saved Address Found
                </h4>
                <p className="text-xs text-[#58413d] mt-1 max-w-sm leading-relaxed">
                  Add a saved primary address to keep your customer account profile complete.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartAddAddress}
                className="mt-2 px-5 py-2.5 rounded-full bg-[#a83223] hover:bg-[#c94a38] text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                id="profile-add-address-btn"
              >
                <Plus className="w-4 h-4" />
                <span>Add Delivery Address</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
