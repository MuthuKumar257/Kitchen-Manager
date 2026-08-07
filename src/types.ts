export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stockQuantity: number;
  isAvailable: boolean;
  imageUrl?: string;
}

export interface ApiLog {
  id: string;
  timestamp: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  url: string;
  payload?: any;
  status: number;
  response: any;
  durationMs: number;
}
