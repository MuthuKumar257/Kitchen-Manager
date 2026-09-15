import { Search, Bell, LogIn } from "lucide-react";
import { BistroView } from "./bistroTypes";
import { CustomerProfile } from "../CustomerLoginModal";

interface BistroHeaderProps {
  currentView: BistroView;
  onSelectView: (view: BistroView) => void;
  viewportSize?: "100%" | "768px" | "390px";
  onChangeViewport?: (size: "100%" | "768px" | "390px") => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  customerProfile: CustomerProfile | null;
  activeOrderCount: number;
  onOpenKitchen: () => void;
  onOpenCashier: () => void;
  onOpenManager: () => void;
  onOpenAuthModal: () => void;
  onOpenAuthPage?: (mode: "signin" | "signup") => void;
}

export default function BistroHeader({
  currentView,
  onSelectView,
  searchQuery,
  onSearchChange,
  customerProfile,
  activeOrderCount,
  onOpenAuthModal,
  onOpenAuthPage,
}: BistroHeaderProps) {
  const navItems: { id: BistroView; label: string }[] = [
    { id: "home", label: "Home" },
    { id: "menu", label: "Menu" },
    { id: "offers", label: "Offers" },
    { id: "orders", label: "Orders" },
    { id: "profile", label: "Profile" },
  ];

  const handleNavClick = (viewId: BistroView) => {
    if (viewId === "profile" && !customerProfile) {
      if (onOpenAuthPage) {
        onOpenAuthPage("signup");
      } else {
        onOpenAuthModal();
      }
      return;
    }
    onSelectView(viewId);
  };

  return (
    <div className="w-full sticky top-0 z-50">
      {/* Main BISTRO Header */}
      <header className="w-full bg-[#faf9f6]/95 backdrop-blur-xl border-b border-[#efeeeb] shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 sm:h-20 w-full px-4 sm:px-6 flex items-center justify-between max-w-7xl mx-auto">
          {/* Brand Logo & Navigation */}
          <div className="flex items-center gap-4 lg:gap-8">
            <button
              onClick={() => onSelectView("home")}
              className="font-headline text-xl sm:text-2xl text-[#a83223] font-black tracking-tight cursor-pointer hover:opacity-90 flex items-center gap-2"
              id="bistro-brand-logo"
            >
              <span>TableOs</span>
            </button>

            <nav className="hidden md:flex items-center gap-2" id="bistro-nav-bar">
              {navItems.map((item) => {
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`nav-link text-sm transition-all px-4 py-2 rounded-full cursor-pointer ${
                      isActive
                        ? "bg-[#c94a38] text-white font-bold shadow-xs"
                        : "text-[#58413d] hover:text-[#1a1c1a] hover:bg-[#efeeeb]/70 font-medium"
                    }`}
                    id={`nav-${item.id}`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Search, Notifications & Profile */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Search Input */}
            <div className="relative hidden sm:flex items-center">
              <Search className="absolute left-3 text-[#8c716c] w-4 h-4" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search dishes..."
                className="bg-[#e9e8e5] rounded-full pl-9 pr-4 py-1.5 text-xs sm:text-sm text-[#1a1c1a] focus:outline-none focus:ring-2 focus:ring-[#a83223] w-44 sm:w-60 transition-all placeholder:text-[#8c716c]"
                id="search-input"
              />
            </div>

            {/* Notification / Live Tracker Icon */}
            <button
              onClick={() => onSelectView("tracking")}
              className="relative p-2 text-[#58413d] hover:text-[#1a1c1a] rounded-full hover:bg-[#efeeeb] transition-colors cursor-pointer"
              title="View Live Order Tracker"
              id="bistro-header-tracker-btn"
            >
              <Bell className="w-5 h-5" />
              {activeOrderCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#a83223] animate-pulse ring-2 ring-[#faf9f6]"></span>
              )}
            </button>

            {/* Profile Avatar / Quick Sign In Button */}
            {customerProfile ? (
              <button
                onClick={() => onSelectView("profile")}
                className="flex items-center gap-2 cursor-pointer p-1 rounded-full hover:ring-2 hover:ring-[#a83223]/20 transition-all"
                title={`Profile: ${customerProfile.name}`}
                id="bistro-header-profile-btn"
              >
                {customerProfile.photoURL ? (
                  <img
                    src={customerProfile.photoURL}
                    alt={customerProfile.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full border border-[#c94a38]/40 object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#a83223] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    {customerProfile.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden lg:inline text-xs font-bold text-slate-800">
                  {customerProfile.name.split(" ")[0]}
                </span>
              </button>
            ) : (
              <button
                onClick={() => onOpenAuthPage ? onOpenAuthPage("signup") : onOpenAuthModal()}
                className="w-8 h-8 sm:w-auto sm:px-3.5 sm:py-1.5 rounded-full bg-[#a83223] text-white flex items-center justify-center gap-1.5 text-xs font-bold shadow-xs hover:bg-[#c94a38] transition-all cursor-pointer"
                title="Customer Sign Up / Sign In"
                id="bistro-header-login-btn"
              >
                <LogIn className="w-4 h-4 text-white" />
                <span className="hidden sm:inline">Sign Up / In</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="flex md:hidden items-center justify-around border-t border-[#efeeeb] px-2 py-1.5 bg-[#faf9f6]">
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`text-xs px-2.5 py-1 rounded-full font-medium transition-all ${
                  isActive
                    ? "bg-[#c94a38] text-white font-bold"
                    : "text-[#58413d]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>
    </div>
  );
}
