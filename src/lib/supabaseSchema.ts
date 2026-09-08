/**
 * Supabase SQL Schema setup script for Kitchen & Restaurant Management System.
 * Users can copy this script into their Supabase SQL Editor (supabase.com/dashboard/project/.../sql).
 */
export const SUPABASE_SQL_SCHEMA = `-- ============================================================================
-- KITCHEN MANAGER & RESTAURANT DATABASE SCHEMA (SUPABASE POSTGRESQL)
-- ============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Menu Items Table
CREATE TABLE IF NOT EXISTS public.menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cost_price NUMERIC(10, 2) DEFAULT 0,
    category TEXT NOT NULL DEFAULT 'Main Course',
    stock_quantity INTEGER NOT NULL DEFAULT 30,
    is_available BOOLEAN NOT NULL DEFAULT true,
    image_url TEXT,
    preparation_time INTEGER NOT NULL DEFAULT 15,
    veg_or_nonveg TEXT NOT NULL DEFAULT 'veg',
    is_featured BOOLEAN NOT NULL DEFAULT false,
    display_order INTEGER DEFAULT 1,
    reorder_threshold INTEGER DEFAULT 5,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Restaurant Tables Table
CREATE TABLE IF NOT EXISTS public.restaurant_tables (
    id TEXT PRIMARY KEY,
    table_number TEXT NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 4,
    area TEXT NOT NULL DEFAULT 'Main Hall',
    section TEXT DEFAULT 'Main Hall',
    name TEXT,
    status TEXT NOT NULL DEFAULT 'AVAILABLE',
    current_order_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Orders Table
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL,
    customer_id TEXT DEFAULT 'guest',
    customer_name TEXT DEFAULT 'Guest',
    contact_number TEXT,
    table_id TEXT,
    table_number TEXT,
    order_type TEXT NOT NULL DEFAULT 'DINE_IN',
    service_type TEXT NOT NULL DEFAULT 'dine-in',
    status TEXT NOT NULL DEFAULT 'Being Prepared',
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
    tax NUMERIC(10, 2) NOT NULL DEFAULT 0,
    discount NUMERIC(10, 2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total NUMERIC(10, 2) NOT NULL DEFAULT 0,
    payment_status TEXT NOT NULL DEFAULT 'PENDING',
    payment_method TEXT DEFAULT 'counter',
    special_notes TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_gst_enabled BOOLEAN NOT NULL DEFAULT true,
    gst_rate_percent NUMERIC(5, 2) DEFAULT 5,
    cgst NUMERIC(10, 2) DEFAULT 0,
    sgst NUMERIC(10, 2) DEFAULT 0,
    service_charge NUMERIC(10, 2) DEFAULT 0,
    packaging_charge NUMERIC(10, 2) DEFAULT 0,
    delivery_charge NUMERIC(10, 2) DEFAULT 0,
    timestamp TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 5. Table Bookings Table
CREATE TABLE IF NOT EXISTS public.table_bookings (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    guests INTEGER NOT NULL DEFAULT 2,
    date TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    seating_area TEXT NOT NULL DEFAULT 'Main Hall',
    special_notes TEXT,
    status TEXT NOT NULL DEFAULT 'Confirmed',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Settlements & Cashier Bills Table
CREATE TABLE IF NOT EXISTS public.settlements (
    order_id TEXT PRIMARY KEY,
    customer_name TEXT,
    table_number TEXT,
    service_type TEXT DEFAULT 'dine-in',
    subtotal NUMERIC(10, 2) DEFAULT 0,
    discount_type TEXT DEFAULT 'none',
    discount_value NUMERIC(10, 2) DEFAULT 0,
    discount_amount NUMERIC(10, 2) DEFAULT 0,
    taxable_amount NUMERIC(10, 2) DEFAULT 0,
    is_gst_enabled BOOLEAN DEFAULT true,
    gst_rate_percent NUMERIC(5, 2) DEFAULT 5,
    cgst NUMERIC(10, 2) DEFAULT 0,
    sgst NUMERIC(10, 2) DEFAULT 0,
    service_charge NUMERIC(10, 2) DEFAULT 0,
    packaging_charge NUMERIC(10, 2) DEFAULT 0,
    delivery_charge NUMERIC(10, 2) DEFAULT 0,
    net_payable NUMERIC(10, 2) DEFAULT 0,
    payment_method TEXT DEFAULT 'cash',
    cash_tendered NUMERIC(10, 2) DEFAULT 0,
    change_returned NUMERIC(10, 2) DEFAULT 0,
    card_ref_number TEXT,
    upi_txn_id TEXT,
    settled_at TIMESTAMPTZ DEFAULT NOW(),
    raw_data JSONB DEFAULT '{}'::jsonb
);

-- 7. Shift Cash Drawers Table
CREATE TABLE IF NOT EXISTS public.shift_drawers (
    id TEXT PRIMARY KEY,
    shift_date TEXT NOT NULL,
    cashier_name TEXT NOT NULL DEFAULT 'Head Cashier',
    opened_at TIMESTAMPTZ DEFAULT NOW(),
    closed_at TIMESTAMPTZ,
    opening_float NUMERIC(10, 2) DEFAULT 0,
    cash_sales NUMERIC(10, 2) DEFAULT 0,
    upi_sales NUMERIC(10, 2) DEFAULT 0,
    card_sales NUMERIC(10, 2) DEFAULT 0,
    cash_drops NUMERIC(10, 2) DEFAULT 0,
    expected_cash_in_drawer NUMERIC(10, 2) DEFAULT 0,
    actual_counted_cash NUMERIC(10, 2),
    cash_discrepancy NUMERIC(10, 2),
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Enable Row Level Security (RLS) & Public Policies for App Access
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_drawers ENABLE ROW LEVEL SECURITY;

-- Grant permissions to public/anon/authenticated roles
GRANT ALL ON SCHEMA public TO anon, authenticated, postgres, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, postgres, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, postgres, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, postgres, service_role;

-- Drop existing policies if they already exist
DROP POLICY IF EXISTS "Allow public read-write for menu_items" ON public.menu_items;
DROP POLICY IF EXISTS "Allow public read-write for restaurant_tables" ON public.restaurant_tables;
DROP POLICY IF EXISTS "Allow public read-write for orders" ON public.orders;
DROP POLICY IF EXISTS "Allow public read-write for table_bookings" ON public.table_bookings;
DROP POLICY IF EXISTS "Allow public read-write for settlements" ON public.settlements;
DROP POLICY IF EXISTS "Allow public read-write for shift_drawers" ON public.shift_drawers;

-- Create permissive policies for anon and authenticated users
CREATE POLICY "Allow public read-write for menu_items" ON public.menu_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for restaurant_tables" ON public.restaurant_tables FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for orders" ON public.orders FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for table_bookings" ON public.table_bookings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for settlements" ON public.settlements FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for shift_drawers" ON public.shift_drawers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 9. Enable Realtime Publications for instant live updates across devices
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END $$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.menu_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.restaurant_tables;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.table_bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.settlements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.shift_drawers;
`;
