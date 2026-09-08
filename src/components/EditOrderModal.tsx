import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, ChefHat, BellRing, CheckCircle2, Clock, Edit3, Trash2, Plus, 
  Minus, Save, Printer, User, Phone, Utensils, ShoppingBag, Receipt, Sparkles, AlertCircle
} from "lucide-react";
import { OrderDetails } from "./OrderDetailsModal";
import { PlacedOrder, OrderStatus } from "../types";

export type { PlacedOrder, OrderStatus };

interface EditOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: PlacedOrder | null;
  onSaveOrder: (updatedOrder: PlacedOrder) => void;
  onGenerateBill?: (order: PlacedOrder) => void;
  isKitchenView?: boolean;
}

const STATUS_STEPS: { status: OrderStatus; label: string; icon: any; colorClass: string; bgClass: string; borderClass: string }[] = [
  {
    status: "Being Prepared",
    label: "Being Prepared",
    icon: Clock,
    colorClass: "text-amber-700",
    bgClass: "bg-amber-100",
    borderClass: "border-amber-300"
  },
  {
    status: "Prepared",
    label: "Prepared",
    icon: ChefHat,
    colorClass: "text-blue-700",
    bgClass: "bg-blue-100",
    borderClass: "border-blue-300"
  },
  {
    status: "Order Ready",
    label: "Order Ready",
    icon: BellRing,
    colorClass: "text-purple-700",
    bgClass: "bg-purple-100",
    borderClass: "border-purple-300"
  },
  {
    status: "Delivered",
    label: "Delivered",
    icon: CheckCircle2,
    colorClass: "text-emerald-700",
    bgClass: "bg-emerald-100",
    borderClass: "border-emerald-300"
  }
];

export default function EditOrderModal({
  isOpen,
  onClose,
  order,
  onSaveOrder,
  onGenerateBill,
  isKitchenView = false
}: EditOrderModalProps) {
  const [status, setStatus] = useState<OrderStatus>(order?.status || "Being Prepared");
  const [items, setItems] = useState<{ name: string; qty: number; price: number }[]>(order?.items || []);
  const [tableNumber, setTableNumber] = useState(order?.details?.tableNumber || "");
  const [customerName, setCustomerName] = useState(order?.details?.customerName || "");
  const [contactNumber, setContactNumber] = useState(order?.details?.contactNumber || "");
  const [pickupTime, setPickupTime] = useState(order?.details?.pickupTime || "As soon as possible");
  const [specialNotes, setSpecialNotes] = useState(order?.specialNotes || "");
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemQty, setNewItemQty] = useState(1);
  const [isAddingItem, setIsAddingItem] = useState(false);

  useEffect(() => {
    if (order) {
      setStatus(order.status || "Being Prepared");
      setItems(order.items || []);
      setTableNumber(order.details?.tableNumber || "");
      setCustomerName(order.details?.customerName || "");
      setContactNumber(order.details?.contactNumber || "");
      setPickupTime(order.details?.pickupTime || "As soon as possible");
      setSpecialNotes(order.specialNotes || "");
    }
  }, [order]);

  if (!isOpen || !order) return null;

  const calculateTotal = (itemList: { name: string; qty: number; price: number }[]) => {
    return itemList.reduce((acc, it) => acc + it.price * it.qty, 0);
  };

  const handleQtyChange = (index: number, delta: number) => {
    const updated = [...items];
    const newQty = updated[index].qty + delta;
    if (newQty <= 0) {
      updated.splice(index, 1);
    } else {
      updated[index].qty = newQty;
    }
    setItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    const updated = items.filter((_, i) => i !== index);
    setItems(updated);
  };

  const handleAddNewItem = () => {
    if (!newItemName.trim() || !newItemPrice) return;
    const priceNum = parseFloat(newItemPrice);
    if (isNaN(priceNum) || priceNum <= 0) return;

    setItems([...items, { name: newItemName.trim(), qty: newItemQty, price: priceNum }]);
    setNewItemName("");
    setNewItemPrice("");
    setNewItemQty(1);
    setIsAddingItem(false);
  };

  const handleSave = () => {
    const newTotal = calculateTotal(items);
    const updatedOrder: PlacedOrder = {
      ...order,
      status: isKitchenView ? status : order.status,
      items,
      total: newTotal,
      specialNotes: specialNotes.trim(),
      details: {
        ...order.details,
        tableNumber: tableNumber.trim(),
        customerName: customerName.trim(),
        contactNumber: contactNumber.trim(),
        pickupTime: pickupTime
      }
    };
    onSaveOrder(updatedOrder);
    onClose();
  };

  const grandTotal = calculateTotal(items);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto" id="edit-order-modal">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
        />

        <div className="flex min-h-full items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full flex flex-col max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    Order Details & Status
                    <span className="font-mono text-xs px-2 py-0.5 bg-slate-200 text-slate-800 rounded-md">
                      #{order.id}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Placed at {order.timestamp} • {order.serviceType === "dine-in" ? `Table #${tableNumber || "N/A"}` : "Takeaway"}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 transition-colors"
                id="close-edit-order-modal-btn"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1">

              {/* Status Progression Bar */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    Kitchen Preparation Status
                  </label>
                  {!isKitchenView && (
                    <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                      Managed by Kitchen Staff
                    </span>
                  )}
                </div>

                {isKitchenView ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {STATUS_STEPS.map((step) => {
                      const IconComp = step.icon;
                      const isSelected = status === step.status;
                      return (
                        <button
                          key={step.status}
                          type="button"
                          onClick={() => setStatus(step.status)}
                          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                            isSelected
                              ? `${step.bgClass} ${step.borderClass} ${step.colorClass} ring-2 ring-current font-extrabold shadow-xs`
                              : "bg-slate-50/60 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                          id={`status-step-btn-${step.status.replace(/\s+/g, '-').toLowerCase()}`}
                        >
                          <IconComp className="h-4 w-4" />
                          <span className="text-[11px] font-bold tracking-tight">{step.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {(() => {
                        const currentStep = STATUS_STEPS.find(s => s.status === order.status) || STATUS_STEPS[0];
                        const IconComp = currentStep.icon;
                        return (
                          <>
                            <div className={`p-2 rounded-xl ${currentStep.bgClass} ${currentStep.colorClass} border ${currentStep.borderClass}`}>
                              <IconComp className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                Current Status: <span className={currentStep.colorClass}>{currentStep.label}</span>
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {order.status === "Being Prepared" && "Chefs are actively preparing your dishes in the kitchen."}
                                {order.status === "Prepared" && "Dishes have been cooked and are currently being plated."}
                                {order.status === "Order Ready" && "Your order is hot and ready for table serving or pickup."}
                                {order.status === "Delivered" && "Order has been served and bill settled."}
                              </p>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* Order Info & Customer Details Fields */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                      Customer Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Customer name"
                        className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={contactNumber}
                        onChange={(e) => setContactNumber(e.target.value)}
                        placeholder="Contact number"
                        className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                      />
                    </div>
                  </div>

                  {order.serviceType === "dine-in" ? (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Table Number (Dropdown)
                      </label>
                      <div className="relative">
                        <Utensils className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                        <select
                          value={tableNumber}
                          onChange={(e) => setTableNumber(e.target.value)}
                          className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 appearance-none cursor-pointer"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((t) => (
                            <option key={t} value={t.toString()}>
                              Table #{t}
                            </option>
                          ))}
                          {tableNumber && !Array.from({ length: 20 }, (_, i) => (i + 1).toString()).includes(tableNumber) && (
                            <option value={tableNumber}>Table #{tableNumber} (Custom)</option>
                          )}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Pickup Schedule
                      </label>
                      <div className="relative">
                        <ShoppingBag className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={pickupTime}
                          onChange={(e) => setPickupTime(e.target.value)}
                          placeholder="Pickup time"
                          className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                      Payment Mode
                    </label>
                    <div className="py-1.5 px-3 bg-white border border-slate-200 rounded-lg text-xs font-bold text-emerald-800">
                      {order.paymentMethod === "scanner" || order.serviceType === "take-away"
                        ? "UPI QR Scanner (Online)"
                        : "Pay at Counter"}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    Special Kitchen Notes
                  </label>
                  <input
                    type="text"
                    value={specialNotes}
                    onChange={(e) => setSpecialNotes(e.target.value)}
                    placeholder="e.g., Less spicy, extra sauce, allergic to peanuts"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                  />
                </div>
              </div>

              {/* Itemized Order Items Editor */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Order Items & Quantity
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddingItem(!isAddingItem)}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                {/* Add Item Row */}
                {isAddingItem && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl mb-3 space-y-2">
                    <p className="text-[11px] font-bold text-emerald-900">Add Extra Item to Order</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Item name"
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        className="px-2.5 py-1 bg-white border border-emerald-300 rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Price (₹)"
                        value={newItemPrice}
                        onChange={(e) => setNewItemPrice(e.target.value)}
                        className="px-2.5 py-1 bg-white border border-emerald-300 rounded-lg text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          value={newItemQty}
                          onChange={(e) => setNewItemQty(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-16 px-2 py-1 bg-white border border-emerald-300 rounded-lg text-xs text-center font-bold"
                        />
                        <button
                          type="button"
                          onClick={handleAddNewItem}
                          className="px-3 py-1 bg-emerald-700 text-white font-bold rounded-lg text-xs hover:bg-emerald-800 cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Items List */}
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No items in order.</p>
                  ) : (
                    items.map((item, idx) => (
                      <div key={idx} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50/50">
                        <div className="flex-1">
                          <p className="font-bold text-slate-800">{item.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono">₹{item.price.toFixed(2)} each</p>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5 border border-slate-200 bg-slate-50 rounded-lg p-0.5">
                            <button
                              type="button"
                              onClick={() => handleQtyChange(idx, -1)}
                              className="p-1 hover:bg-white rounded text-slate-600 cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-5 text-center font-bold font-mono text-slate-800">{item.qty}</span>
                            <button
                              type="button"
                              onClick={() => handleQtyChange(idx, 1)}
                              className="p-1 hover:bg-white rounded text-slate-600 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="font-mono font-bold text-slate-900 w-16 text-right">
                            ₹{(item.price * item.qty).toFixed(2)}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Total Calculation Display */}
              <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Updated Total Amount</p>
                  <p className="text-xs text-emerald-400 font-bold">Includes GST Taxes</p>
                </div>
                <span className="text-xl font-extrabold font-mono text-emerald-400">
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 shrink-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
              {onGenerateBill && (
                <button
                  type="button"
                  onClick={() => {
                    handleSave();
                    onGenerateBill({
                      ...order,
                      status,
                      items,
                      total: grandTotal
                    });
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  id="edit-order-generate-bill-btn"
                >
                  <Printer className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Generate Final Bill</span>
                </button>
              )}

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  id="save-edited-order-btn"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Order & Status</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
