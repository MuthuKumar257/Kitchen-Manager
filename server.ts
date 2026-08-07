import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import crypto from "crypto";

// Initialize express app
const app = express();
const PORT = 3000;

// Middleware for parsing JSON requests
app.use(express.json());

// Interface for MenuItem
interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stockQuantity: number;
  isAvailable: boolean;
  imageUrl?: string;
}

// Initial realistic starter menu items
let menuItems: MenuItem[] = [
  {
    id: "1",
    name: "Classic Wagyu Burger",
    description: "Premium wagyu beef patty, sharp cheddar, heirloom tomato, secret sauce on a toasted brioche bun.",
    price: 18.50,
    category: "Mains",
    stockQuantity: 15,
    isAvailable: true,
    imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
  },
  {
    id: "2",
    name: "Truffle Parmesan Fries",
    description: "Hand-cut Idaho potatoes tossed in white truffle oil, grated reggiano, and fresh parsley.",
    price: 9.00,
    category: "Sides",
    stockQuantity: 40,
    isAvailable: true,
    imageUrl: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
  },
  {
    id: "3",
    name: "Spiced Roasted Cauliflower",
    description: "Whole roasted cauliflower head drizzled with tahini, pomegranate seeds, and toasted pine nuts.",
    price: 14.00,
    category: "Mains",
    stockQuantity: 8,
    isAvailable: true,
    imageUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
  },
  {
    id: "4",
    name: "Signature Lava Cake",
    description: "Decadent dark chocolate cake with a warm, molten core. Served with house-made vanilla bean gelato.",
    price: 11.50,
    category: "Desserts",
    stockQuantity: 12,
    isAvailable: true,
    imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
  },
  {
    id: "5",
    name: "Artisanal Citrus Matcha",
    description: "Organic stone-ground ceremonial green tea layered with fresh squeezed lime juice and local honey.",
    price: 6.50,
    category: "Drinks",
    stockQuantity: 25,
    isAvailable: true,
    imageUrl: "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
  }
];

// --- API ROUTES ---

// 1. READ: Get menu items (with smart filtering by category)
app.get("/api/menu", (req, res) => {
  const { category } = req.query;
  
  if (category) {
    const filtered = menuItems.filter(
      item => item.category.toLowerCase() === (category as string).toLowerCase()
    );
    res.json(filtered);
  } else {
    res.json(menuItems);
  }
});

// 2. CREATE: Add a new dish
app.post("/api/menu", (req, res) => {
  const { name, price, category, description, stockQuantity, imageUrl } = req.body;

  // Validation: Check for critical fields
  if (!name || price === undefined || !category) {
    return res.status(400).json({ error: "Name, price, and category are required fields." });
  }

  // Parse types properly (Data cleaning)
  const parsedPrice = parseFloat(price);
  const parsedStock = stockQuantity !== undefined ? parseInt(stockQuantity, 10) : 0;

  if (isNaN(parsedPrice) || parsedPrice < 0) {
    return res.status(400).json({ error: "Price must be a valid non-negative number." });
  }

  if (isNaN(parsedStock) || parsedStock < 0) {
    return res.status(400).json({ error: "Stock quantity must be a valid non-negative integer." });
  }

  // Create new item with a unique UUID
  const newItem: MenuItem = {
    id: crypto.randomUUID(),
    name: name.trim(),
    description: (description || "").trim(),
    price: parsedPrice,
    category: category.trim(),
    stockQuantity: parsedStock,
    isAvailable: true, // Default to available on creation
    imageUrl: (imageUrl || "").trim() || "https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3"
  };

  menuItems.push(newItem);
  res.status(201).json({
    message: `"${newItem.name}" successfully added to the menu!`,
    item: newItem
  });
});

// 3. UPDATE: Edit a dish (Modifying details or quick toggling isAvailable)
app.put("/api/menu/:id", (req, res) => {
  const { id } = req.params;
  const itemIndex = menuItems.findIndex(item => item.id === id);

  if (itemIndex === -1) {
    return res.status(404).json({ error: "Dish not found." });
  }

  // Capture current state of field types if updated
  const updates = { ...req.body };
  
  if (updates.price !== undefined) {
    updates.price = parseFloat(updates.price);
    if (isNaN(updates.price) || updates.price < 0) {
      return res.status(400).json({ error: "Price must be a valid non-negative number." });
    }
  }

  if (updates.stockQuantity !== undefined) {
    updates.stockQuantity = parseInt(updates.stockQuantity, 10);
    if (isNaN(updates.stockQuantity) || updates.stockQuantity < 0) {
      return res.status(400).json({ error: "Stock quantity must be a valid non-negative integer." });
    }
  }

  // Shorthand spread operator overlay
  menuItems[itemIndex] = {
    ...menuItems[itemIndex],
    ...updates
  };

  res.json({
    message: `"${menuItems[itemIndex].name}" was successfully updated!`,
    item: menuItems[itemIndex]
  });
});

// 4. DELETE: Remove a dish with safety verification
app.delete("/api/menu/:id", (req, res) => {
  const { id } = req.params;
  
  const originalLength = menuItems.length;
  const itemToDelete = menuItems.find(item => item.id === id);
  
  // Create filtered array without the item matching id
  menuItems = menuItems.filter(item => item.id !== id);

  // Safety length verification
  if (menuItems.length === originalLength) {
    return res.status(404).json({ error: "Dish not found. No items were deleted." });
  }

  res.json({
    message: `"${itemToDelete?.name}" was successfully removed from the menu!`,
    id: id
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
