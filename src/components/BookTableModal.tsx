import { useState, FormEvent, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Calendar, Clock, Users, Sparkles, CheckCircle2, UtensilsCrossed, Phone, User } from "lucide-react";

export interface TableBooking {
  id: string;
  customerName: string;
  contactNumber: string;
  guests: number;
  date: string;
  timeSlot: string;
  seatingArea: string;
  specialNotes?: string;
  status: "Confirmed" | "Completed" | "Cancelled";
  createdAt: string;
}

interface BookTableModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookingConfirmed: (booking: TableBooking) => void;
  defaultCustomerName?: string;
  defaultContactNumber?: string;
}

export default function BookTableModal({
  isOpen,
  onClose,
  onBookingConfirmed,
  defaultCustomerName = "",
  defaultContactNumber = "",
}: BookTableModalProps) {
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [contactNumber, setContactNumber] = useState(defaultContactNumber);
  const [guests, setGuests] = useState(2);
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [timeSlot, setTimeSlot] = useState("19:30");
  const [seatingArea, setSeatingArea] = useState("Main Dining Hall");
  const [specialNotes, setSpecialNotes] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (defaultCustomerName) setCustomerName(defaultCustomerName);
      if (defaultContactNumber) setContactNumber(defaultContactNumber);
    }
  }, [isOpen, defaultCustomerName, defaultContactNumber]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !contactNumber.trim()) {
      alert("Please provide your name and contact number.");
      return;
    }

    const booking: TableBooking = {
      id: `TB-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: customerName.trim(),
      contactNumber: contactNumber.trim(),
      guests,
      date,
      timeSlot,
      seatingArea,
      specialNotes: specialNotes.trim(),
      status: "Confirmed",
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onBookingConfirmed(booking);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto" id="book-table-modal">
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
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4.5 bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                  <UtensilsCrossed className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-sans tracking-tight">
                    Book a Table for Later
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Reserve table seating in advance for hassle-free dining
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                id="close-book-table-modal-btn"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Guest Count */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Number of Guests
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 4, 6, 8, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setGuests(num)}
                      className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${
                        guests === num
                          ? "border-amber-600 bg-amber-50 text-amber-900 ring-1 ring-amber-600"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {num} {num === 1 ? "Guest" : "Guests"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date & Time Slot */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Reservation Date *
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full pl-9 pr-2.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50/50 focus:ring-2 focus:ring-amber-500/25"
                      id="table-booking-date-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Time Slot *
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <select
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="w-full pl-9 pr-2.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50/50 focus:ring-2 focus:ring-amber-500/25 appearance-none cursor-pointer"
                      id="table-booking-time-select"
                    >
                      <option value="12:00">12:00 PM (Lunch)</option>
                      <option value="13:00">01:00 PM (Lunch)</option>
                      <option value="14:00">02:00 PM (Lunch)</option>
                      <option value="18:30">06:30 PM (Dinner)</option>
                      <option value="19:30">07:30 PM (Dinner)</option>
                      <option value="20:30">08:30 PM (Dinner)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Seating Preference */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Seating Area Preference
                </label>
                <select
                  value={seatingArea}
                  onChange={(e) => setSeatingArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50/50 focus:ring-2 focus:ring-amber-500/25 cursor-pointer"
                  id="table-seating-area-select"
                >
                  <option value="Main Dining Hall">Main Dining Hall (Standard)</option>
                  <option value="Air Conditioned Section">Air Conditioned (AC) Section</option>
                  <option value="Window View Corner">Window View Corner</option>
                  <option value="Patio Outdoor Garden">Patio / Outdoor Garden</option>
                  <option value="Private Family Lounge">Private Family Lounge</option>
                </select>
              </div>

              {/* Customer Contact Autofilled */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Your Name *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Customer name"
                      className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50/50"
                      id="booking-name-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Contact Phone *
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="Mobile number"
                      className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50/50"
                      id="booking-phone-input"
                    />
                  </div>
                </div>
              </div>

              {/* Special Occasion Notes */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Special Notes / Occasion (Optional)
                </label>
                <input
                  type="text"
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder="e.g. Birthday celebration, High chair needed"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-slate-50/50"
                  id="booking-notes-input"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-xl transition-all cursor-pointer text-center"
                  id="cancel-table-booking-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer text-center flex items-center justify-center gap-1.5"
                  id="confirm-table-booking-btn"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Reserve Table Now
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
