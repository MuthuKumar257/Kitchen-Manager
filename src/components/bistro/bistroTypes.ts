import { CustomerProfile } from "../CustomerLoginModal";
import { PlacedOrder } from "../EditOrderModal";

export type BistroView = "home" | "menu" | "detail" | "cart" | "tracking" | "offers" | "orders" | "profile";

export interface BistroDish {
  id: string;
  name: string;
  price: number;
  description: string;
  category: "Starters" | "Main Course" | "Biriyani" | "Pizza" | "Desserts" | "Beverages";
  imageUrl: string;
  rating: number;
  reviewCount: number;
  isVeg: boolean;
  tag?: "Bestseller" | "Chef Special" | "Popular" | "Veg Choice" | "New";
  calories?: number;
  prepTime?: string;
  stockQuantity?: number;
  spiceLevels?: ("Mild" | "Medium" | "Spicy")[];
}

export interface BistroCartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  spiceLevel?: "Mild" | "Medium" | "Spicy";
  imageUrl?: string;
  isVeg?: boolean;
}

export interface ActiveCustomerOrder {
  orderId: string;
  status: "Placed" | "Confirmed" | "Preparing" | "Ready for Pickup" | "Out for Delivery" | "Completed";
  estimatedMinutes: number;
  items: { name: string; qty: number; price: number }[];
  total: number;
  deliveryType: "takeaway" | "delivery" | "dine_in";
  pickupTime?: string;
  tableNo?: string;
  address?: string;
  takeawayNotes?: string;
  placedAt: string;
}
