interface BistroFooterProps {
  onOpenKitchen: () => void;
  onOpenCashier: () => void;
  onOpenManager: () => void;
}

export default function BistroFooter({
  onOpenKitchen,
  onOpenCashier,
  onOpenManager,
}: BistroFooterProps) {
  return (
    <footer className="w-full bg-[#f4f3f1] py-8 sm:py-12 mt-12 border-t border-[#efeeeb]">
      <div className="w-full px-4 sm:px-6 max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center text-xs text-[#58413d] gap-4">
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
          <p>© 2026 TableOs. All rights reserved.</p>
          
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs">
          <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-[#1a1c1a] transition-colors">
            Privacy Policy
          </a>
          <a href="#terms" onClick={(e) => e.preventDefault()} className="hover:text-[#1a1c1a] transition-colors">
            Terms of Service
          </a>
          <a href="#contact" onClick={(e) => e.preventDefault()} className="hover:text-[#1a1c1a] transition-colors">
            Contact Us
          </a>
          <span className="text-slate-300">|</span>
          <button
            onClick={onOpenKitchen}
            className="hover:text-[#a83223] font-semibold transition-colors cursor-pointer"
          >
            Kitchen KOT
          </button>
          <button
            onClick={onOpenCashier}
            className="hover:text-[#a83223] font-semibold transition-colors cursor-pointer"
          >
            Cashier POS
          </button>
          <button
            onClick={onOpenManager}
            className="hover:text-[#a83223] font-semibold transition-colors cursor-pointer"
          >
            Manager Desk
          </button>
        </div>
      </div>
    </footer>
  );
}
