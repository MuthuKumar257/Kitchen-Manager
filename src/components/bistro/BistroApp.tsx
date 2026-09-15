import { useState, useMemo, useEffect } from "react";
import BistroHeader from "./BistroHeader";
import HomeView from "./HomeView";
import MenuView from "./MenuView";
import FoodDetailView from "./FoodDetailView";
import CartCheckoutView, { PlaceOrderDetails } from "./CartCheckoutView";
import OrderTrackingView from "./OrderTrackingView";
import OffersView from "./OffersView";
import OrdersHistoryView from "./OrdersHistoryView";
import ProfileView from "./ProfileView";
import FloatingCartBtn from "./FloatingCartBtn";
import BistroFooter from "./BistroFooter";
import { BistroView, BistroDish, BistroCartItem, ActiveCustomerOrder } from "./bistroTypes";
import { DEFAULT_BISTRO_DISHES } from "./bistroData";
import { CustomerProfile } from "../CustomerLoginModal";
import { MenuItem } from "../../types";
import { PlacedOrder } from "../EditOrderModal";

interface BistroAppProps {
  isPrepaidOnly?: boolean;
  customerProfile: CustomerProfile | null;
  onProfileUpdated: (profile: CustomerProfile | null) => void;
  onOpenAuthPage: (mode: "signin" | "signup") => void;
  onOpenAuthModal: () => void;
  onOpenKitchen: () => void;
  onOpenCashier: () => void;
  onOpenManager: () => void;
  myCustomerOrders: PlacedOrder[];
  onPlaceRealOrder: (orderPayload: any) => Promise<any>;
  onShowToast: (msg: string, type?: "success" | "error") => void;
  backendMenuItems?: MenuItem[];
  onViewInvoice?: (order: PlacedOrder) => void;
}

export default function BistroApp({
  isPrepaidOnly = false,
  customerProfile,
  onProfileUpdated,
  onOpenAuthPage,
  onOpenAuthModal,
  onOpenKitchen,
  onOpenCashier,
  onOpenManager,
  myCustomerOrders,
  onPlaceRealOrder,
  onShowToast,
  backendMenuItems = [],
  onViewInvoice,
}: BistroAppProps) {
  const [currentView, setCurrentView] = useState<BistroView>("home");
  const [viewportSize, setViewportSize] = useState<"100%" | "768px" | "390px">("100%");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedDetailDish, setSelectedDetailDish] = useState<BistroDish | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);

  // Cart state persisted locally
  const [cart, setCart] = useState<BistroCartItem[]>(() => {
    try {
      const saved = localStorage.getItem("bistro_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("bistro_cart", JSON.stringify(cart));
    } catch (e) {
      console.warn("Failed to persist cart:", e);
    }
  }, [cart]);

  // Active Live Order for tracker
  const [activeCustomerOrder, setActiveCustomerOrder] = useState<ActiveCustomerOrder | null>(() => {
    try {
      const saved = localStorage.getItem("bistro_active_order");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (activeCustomerOrder) {
      try {
        localStorage.setItem("bistro_active_order", JSON.stringify(activeCustomerOrder));
      } catch (e) {
        console.warn("Failed to persist active order:", e);
      }
    }
  }, [activeCustomerOrder]);

  // Merge default dishes with backend menu items if available
  const dishes: BistroDish[] = useMemo(() => {
    if (!backendMenuItems || backendMenuItems.length === 0) {
      return DEFAULT_BISTRO_DISHES;
    }

    const merged = [...DEFAULT_BISTRO_DISHES];
    backendMenuItems.forEach((item) => {
      const exists = merged.find((d) => d.name.toLowerCase() === item.name.toLowerCase());
      if (!exists) {
        let cat: BistroDish["category"] = "Main Course";
        if (item.category === "Starters" || item.category === "Desserts" || item.category === "Beverages" || item.category === "Biriyani" || item.category === "Pizza") {
          cat = item.category as any;
        }

        merged.push({
          id: item.id || `dish-${Math.random()}`,
          name: item.name,
          price: item.price,
          description: item.description || "Freshly cooked specialty dish with chef-selected ingredients.",
          category: cat,
          imageUrl: item.imageUrl || "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
          rating: 4.8,
          reviewCount: 120,
          isVeg: (item as any).isVeg ?? true,
          tag: "Popular",
          calories: 450,
          prepTime: "20 mins",
          spiceLevels: ["Mild", "Medium", "Spicy"],
        });
      }
    });
    return merged;
  }, [backendMenuItems]);

  // Add dish to cart
  const handleAddToCart = (dish: BistroDish, spiceLevel?: "Mild" | "Medium" | "Spicy") => {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.name === dish.name && i.spiceLevel === (spiceLevel || "Medium")
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].qty += 1;
        return updated;
      } else {
        return [
          ...prev,
          {
            id: dish.id,
            name: dish.name,
            price: dish.price,
            qty: 1,
            spiceLevel: spiceLevel || "Medium",
            imageUrl: dish.imageUrl,
            isVeg: dish.isVeg,
          },
        ];
      }
    });

    onShowToast(`Added "${dish.name}" to cart!`, "success");
  };

  // Update item quantity
  const handleUpdateQty = (index: number, delta: number) => {
    setCart((prev) => {
      const updated = [...prev];
      if (!updated[index]) return prev;
      updated[index].qty += delta;
      if (updated[index].qty <= 0) {
        return updated.filter((_, i) => i !== index);
      }
      return updated;
    });
  };

  // Remove item
  const handleRemoveItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
    onShowToast("Item removed from cart.", "success");
  };

  // Apply coupon
  const handleApplyCoupon = (code: string) => {
    if (code.toUpperCase() === "FESTIVE10") {
      setAppliedCoupon("FESTIVE10");
      onShowToast("Coupon FESTIVE10 applied! 10% discount added.", "success");
      return true;
    }
    return false;
  };

  // Open detail
  const handleOpenDetail = (dish: BistroDish) => {
    setSelectedDetailDish(dish);
    setCurrentView("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Reorder from history
  const handleReorder = (order: PlacedOrder) => {
    const newItems: BistroCartItem[] = [];
    order.items.forEach((it) => {
      const matched = dishes.find((d) => d.name.toLowerCase() === it.name.toLowerCase());
      newItems.push({
        id: matched?.id || `reord-${Math.random()}`,
        name: it.name,
        price: it.price,
        qty: it.qty || 1,
        spiceLevel: "Medium",
        imageUrl: matched?.imageUrl,
        isVeg: matched?.isVeg ?? true,
      });
    });
    setCart(newItems);
    setCurrentView("cart");
    onShowToast("Previous order items reloaded into cart!", "success");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Track order
  const handleTrackOrder = (order: PlacedOrder) => {
    const s = String(order.status).toLowerCase();
    const isDineIn = order.deliveryType === "dine_in" || order.serviceType === "dine-in" || !!order.tableId;
    setActiveCustomerOrder({
      orderId: order.orderNo || order.order_number || order.id?.slice(0, 8) || "POS-8842",
      status:
        s === "ready" || s === "order ready"
          ? isDineIn ? "Served at Table" : "Ready for Pickup"
          : s === "delivered" || s === "settled" || s === "paid" || s === "completed"
          ? "Completed"
          : "Preparing",
      estimatedMinutes: 15,
      items: order.items,
      total: order.total,
      deliveryType: isDineIn ? "dine_in" : "takeaway",
      tableNo: order.tableId || "Table #4",
      pickupTime: (order as any).pickupTime || "Ready in 15–20 mins (Earliest)",
      placedAt: order.timestamp || "Recently",
    });
    setCurrentView("tracking");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Place order
  const handlePlaceOrder = async (details: PlaceOrderDetails) => {
    if (cart.length === 0) {
      onShowToast("Your cart is empty!", "error");
      return;
    }

    if (!customerProfile) {
      onOpenAuthPage("signin");
      return;
    }

    const cleanPhone = (details.customerPhone || "").replace(/\D/g, "");
    if (!details.customerPhone || cleanPhone.length < 10) {
      onShowToast("Mobile number is required for order identification.", "error");
      return;
    }

    setIsSubmittingOrder(true);
    try {
      const generatedOrderNo = `POS-${Math.floor(1000 + Math.random() * 9000)}`;
      const isDineIn = details.fulfillmentType === "dine_in";

      const orderPayload = {
        orderNo: generatedOrderNo,
        customerName: details.customerName || customerProfile?.name || "TableOs Guest",
        customerContact: details.customerPhone,
        customerEmail: details.customerEmail || customerProfile?.email || "guest@tableos.com",
        customerAddress: isDineIn ? `Dine In (${details.tableNo || "Table #4"})` : "Take Away Counter Pickup (TableOs)",
        deliveryType: isDineIn ? "dine_in" : "takeaway",
        serviceType: isDineIn ? "dine-in" : "take-away",
        tableId: isDineIn ? (details.tableNo || "Table 4") : undefined,
        pickupTime: isDineIn ? undefined : details.pickupTime,
        specialNotes: details.specialNotes,
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          qty: item.qty,
          spiceLevel: item.spiceLevel,
        })),
        subtotal: details.subtotal,
        gst: details.gst,
        deliveryFee: details.deliveryFee,
        discount: details.discount,
        total: details.grandTotal,
        paymentMethod: details.paymentMethod,
        status: "preparing",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      await onPlaceRealOrder(orderPayload);

      // Set active order in tracking view
      setActiveCustomerOrder({
        orderId: generatedOrderNo,
        status: "Preparing",
        estimatedMinutes: 15,
        items: cart.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
        total: details.grandTotal,
        deliveryType: isDineIn ? "dine_in" : "takeaway",
        tableNo: details.tableNo,
        pickupTime: details.pickupTime,
        takeawayNotes: details.specialNotes,
        placedAt: "Just now",
      });

      // Clear cart
      setCart([]);
      setAppliedCoupon(null);
      if (isDineIn) {
        onShowToast(`Dine In Order #${generatedOrderNo} placed for ${details.tableNo || "Table #4"}!`, "success");
      } else {
        onShowToast(`Take Away Order #${generatedOrderNo} placed successfully!`, "success");
      }
      setCurrentView("tracking");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      onShowToast(err?.message || "Failed to place order. Please retry.", "error");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const handleSelectView = (v: BistroView) => {
    if (v === "profile" && !customerProfile) {
      onOpenAuthPage("signup");
      return;
    }
    setCurrentView(v);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div
      className="w-full mx-auto transition-all duration-300 min-h-screen flex flex-col justify-between bg-[#faf9f6]"
      style={{ maxWidth: viewportSize }}
      id="viewport-container"
    >
      <div>
        {/* Sticky Header with Viewport Switcher */}
        <BistroHeader
          currentView={currentView}
          onSelectView={handleSelectView}
          viewportSize={viewportSize}
          onChangeViewport={setViewportSize}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          customerProfile={customerProfile}
          activeOrderCount={activeCustomerOrder ? 1 : 0}
          onOpenKitchen={onOpenKitchen}
          onOpenCashier={onOpenCashier}
          onOpenManager={onOpenManager}
          onOpenAuthModal={onOpenAuthModal}
          onOpenAuthPage={onOpenAuthPage}
        />

        {/* Main Content Sections */}
        <main className="w-full pt-2 min-h-[75vh]">
          {currentView === "home" && (
            <HomeView
              dishes={dishes}
              onOpenDetail={handleOpenDetail}
              onAddToCart={(d) => handleAddToCart(d)}
              onSwitchView={handleSelectView}
              onApplyCoupon={handleApplyCoupon}
              searchQuery={searchQuery}
            />
          )}

          {currentView === "menu" && (
            <MenuView
              dishes={dishes}
              onOpenDetail={handleOpenDetail}
              onAddToCart={(d) => handleAddToCart(d)}
              searchQuery={searchQuery}
            />
          )}

          {currentView === "detail" && (
            <FoodDetailView
              dish={selectedDetailDish || dishes[0]}
              onBack={() => {
                setCurrentView("menu");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onAddToCart={(d, spice) => {
                handleAddToCart(d, spice);
                setCurrentView("cart");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {currentView === "cart" && (
            <CartCheckoutView
              isPrepaidOnly={isPrepaidOnly}
              cart={cart}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              appliedCoupon={appliedCoupon}
              onApplyCoupon={handleApplyCoupon}
              customerProfile={customerProfile}
              onOpenAuthPage={onOpenAuthPage}
              onPlaceOrder={handlePlaceOrder}
              isSubmitting={isSubmittingOrder}
            />
          )}

          {currentView === "tracking" && (
            <OrderTrackingView
              order={activeCustomerOrder}
              onSwitchView={handleSelectView}
            />
          )}

          {currentView === "offers" && (
            <OffersView
              onApplyCoupon={handleApplyCoupon}
              onSwitchView={handleSelectView}
            />
          )}

          {currentView === "orders" && (
            <OrdersHistoryView
              orders={myCustomerOrders}
              onReorder={handleReorder}
              onSwitchView={handleSelectView}
              onTrackOrder={handleTrackOrder}
              onViewInvoice={onViewInvoice}
            />
          )}

          {currentView === "profile" && (
            customerProfile ? (
              <ProfileView
                customerProfile={customerProfile}
                onProfileUpdated={onProfileUpdated}
                onOpenAuthPage={onOpenAuthPage}
                onShowToast={onShowToast}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 px-4 text-center max-w-md mx-auto">
                <div className="w-16 h-16 rounded-full bg-[#fde8e5] text-[#a83223] flex items-center justify-center mb-4">
                  <span className="font-headline font-bold text-2xl">?</span>
                </div>
                <h2 className="font-headline text-2xl font-bold text-[#1a1c1a] mb-2">Create an Account</h2>
                <p className="text-xs text-[#58413d] mb-6">
                  Please sign up or log in to view your profile details, reward points, and order records.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAuthPage("signup")}
                  className="px-6 py-3 rounded-full bg-[#a83223] hover:bg-[#c94a38] text-white text-sm font-bold shadow-md transition-all cursor-pointer"
                >
                  Sign Up for TableOs
                </button>
              </div>
            )
          )}
        </main>
      </div>

      {/* Floating Cart Button (Visible when not on Cart View and Cart has items) */}
      {currentView !== "cart" && totalCartCount > 0 && (
        <FloatingCartBtn
          itemCount={totalCartCount}
          onClick={() => {
            setCurrentView("cart");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}

      {/* Bistro Footer */}
      <BistroFooter
        onOpenKitchen={onOpenKitchen}
        onOpenCashier={onOpenCashier}
        onOpenManager={onOpenManager}
      />
    </div>
  );
}
