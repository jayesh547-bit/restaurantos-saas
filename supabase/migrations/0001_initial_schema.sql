-- =====================================================================
-- Migration 0001: Multi-Tenant RestaurantOS Core PostgreSQL Schema
-- Tables: restaurants, profiles, restaurant_members, categories,
--         menu_items, restaurant_tables, customers, orders,
--         order_items, payments, staff, notifications, inventory
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ENUMS
DO $$ BEGIN CREATE TYPE user_role AS ENUM ('owner', 'admin', 'kitchen_staff', 'waiter', 'customer'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway', 'delivery'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE order_status AS ENUM ('pending', 'accepted', 'preparing', 'ready', 'completed', 'cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE order_priority AS ENUM ('normal', 'rush', 'vip'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE payment_method AS ENUM ('cash', 'upi', 'card', 'online'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'refunded', 'failed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE table_status AS ENUM ('available', 'occupied', 'reserved'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE dietary_type AS ENUM ('veg', 'non_veg', 'vegan', 'egg'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 2. RESTAURANTS (Multi-Tenant Root)
CREATE TABLE IF NOT EXISTS public.restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  tagline VARCHAR(255) DEFAULT 'Modern Gastronomy & Culinary Experience',
  description TEXT DEFAULT '',
  cuisine VARCHAR(160) DEFAULT 'Modern Gastronomy',
  logo_url TEXT,
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  currency_symbol VARCHAR(5) NOT NULL DEFAULT '$',
  tax_percentage NUMERIC(5,2) NOT NULL DEFAULT 5.00 CHECK (tax_percentage >= 0),
  service_charge_percentage NUMERIC(5,2) NOT NULL DEFAULT 5.00 CHECK (service_charge_percentage >= 0),
  enable_audio_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  auto_accept_orders BOOLEAN NOT NULL DEFAULT FALSE,
  opening_hours JSONB NOT NULL DEFAULT '[{"day":"Mon – Thu","hours":"11:30 AM – 10:30 PM"},{"day":"Fri – Sun","hours":"11:00 AM – 11:45 PM"}]'::jsonb,
  today_hours VARCHAR(100) DEFAULT '11:00 AM – 11:30 PM',
  address TEXT DEFAULT '',
  phone VARCHAR(50) DEFAULT '',
  email VARCHAR(255) DEFAULT '',
  wifi_name VARCHAR(100) DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PROFILES (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  default_restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE SET NULL,
  full_name VARCHAR(255) NOT NULL DEFAULT 'Restaurant User',
  email VARCHAR(255),
  role user_role NOT NULL DEFAULT 'customer',
  phone VARCHAR(50),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. RESTAURANT MEMBERS (Multi-Tenant Role-Based Access Control)
CREATE TABLE IF NOT EXISTS public.restaurant_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'kitchen_staff',
  permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, user_id)
);

-- 5. MENU CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  slug VARCHAR(100) NOT NULL,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(100) NOT NULL DEFAULT 'Utensils',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, slug)
);

-- 6. MENU ITEMS
CREATE TABLE IF NOT EXISTS public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  category_slug VARCHAR(100) NOT NULL DEFAULT 'starters',
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  cost_price NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (cost_price >= 0),
  image_url TEXT,
  dietary dietary_type NOT NULL DEFAULT 'veg',
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.00 CHECK (rating >= 0 AND rating <= 5),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  units_sold INTEGER NOT NULL DEFAULT 0 CHECK (units_sold >= 0),
  preparation_time_minutes INTEGER NOT NULL DEFAULT 15 CHECK (preparation_time_minutes > 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  calories INTEGER CHECK (calories IS NULL OR calories >= 0),
  allergens TEXT[] NOT NULL DEFAULT '{}',
  stock_remaining INTEGER NOT NULL DEFAULT 50 CHECK (stock_remaining >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. RESTAURANT TABLES & QR TOKENS
CREATE TABLE IF NOT EXISTS public.restaurant_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_number VARCHAR(20) NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4 CHECK (capacity > 0),
  zone VARCHAR(100) NOT NULL DEFAULT 'Main Dining',
  status table_status NOT NULL DEFAULT 'available',
  current_order_id UUID,
  qr_code_token VARCHAR(255) UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(12), 'hex'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, table_number)
);

-- 8. CUSTOMERS (Tenant CRM)
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(255) DEFAULT '',
  tier VARCHAR(50) NOT NULL DEFAULT 'Regular',
  total_orders INTEGER NOT NULL DEFAULT 0 CHECK (total_orders >= 0),
  total_spend NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (total_spend >= 0),
  last_order_code VARCHAR(50),
  last_order_at TIMESTAMPTZ,
  last_order_amount NUMERIC(10,2) DEFAULT 0.00 CHECK (last_order_amount >= 0),
  dietary_preference VARCHAR(255) DEFAULT 'Standard',
  favorite_dish VARCHAR(255) DEFAULT 'Chef Selection',
  status VARCHAR(50) NOT NULL DEFAULT 'active',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, phone)
);

-- 9. ORDERS
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(50) UNIQUE NOT NULL,
  tracking_token UUID NOT NULL DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(50) NOT NULL,
  customer_email VARCHAR(255) DEFAULT '',
  type order_type NOT NULL DEFAULT 'dine_in',
  table_id UUID REFERENCES public.restaurant_tables(id) ON DELETE SET NULL,
  table_number VARCHAR(20),
  pickup_instructions TEXT DEFAULT '',
  order_status order_status NOT NULL DEFAULT 'pending',
  priority order_priority NOT NULL DEFAULT 'normal',
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (subtotal >= 0),
  tax NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (tax >= 0),
  service_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (service_fee >= 0),
  discount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (discount >= 0),
  promo_code VARCHAR(50) DEFAULT '',
  total NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (total >= 0),
  payment_method payment_method NOT NULL DEFAULT 'cash',
  payment_status payment_status NOT NULL DEFAULT 'pending',
  estimated_prep_minutes INTEGER NOT NULL DEFAULT 15 CHECK (estimated_prep_minutes > 0),
  kitchen_notes TEXT DEFAULT '',
  rejection_reason TEXT,
  timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
  accepted_at TIMESTAMPTZ,
  preparing_started_at TIMESTAMPTZ,
  ready_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add FK from restaurant_tables.current_order_id -> orders.id safely
DO $$ BEGIN
  ALTER TABLE public.restaurant_tables
    ADD CONSTRAINT fk_tables_current_order
    FOREIGN KEY (current_order_id) REFERENCES public.orders(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 10. ORDER ITEMS
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items(id) ON DELETE SET NULL,
  item_name VARCHAR(255) NOT NULL,
  item_price NUMERIC(10,2) NOT NULL CHECK (item_price >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  special_instructions TEXT DEFAULT '',
  addons JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_prepared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. PAYMENTS
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_code VARCHAR(50) UNIQUE NOT NULL,
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  customer_name VARCHAR(255) NOT NULL,
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  method VARCHAR(100) NOT NULL,
  channel VARCHAR(100) NOT NULL,
  status payment_status NOT NULL DEFAULT 'paid',
  fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (fee >= 0),
  refund_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. STAFF ROSTER
CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(100) NOT NULL,
  system_role user_role NOT NULL DEFAULT 'kitchen_staff',
  category VARCHAR(100) NOT NULL DEFAULT 'Service',
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) DEFAULT '',
  shift VARCHAR(100) DEFAULT 'Morning Shift',
  status VARCHAR(50) NOT NULL DEFAULT 'On Duty',
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.90 CHECK (rating >= 0 AND rating <= 5),
  orders_prepared INTEGER NOT NULL DEFAULT 0 CHECK (orders_prepared >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. INVENTORY
CREATE TABLE IF NOT EXISTS public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items(id) ON DELETE SET NULL,
  sku VARCHAR(80) NOT NULL,
  ingredient_name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Produce',
  unit VARCHAR(40) NOT NULL DEFAULT 'units',
  current_stock NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (current_stock >= 0),
  min_threshold NUMERIC(10,2) NOT NULL DEFAULT 5.00 CHECK (min_threshold >= 0),
  unit_cost NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (unit_cost >= 0),
  supplier_name VARCHAR(255) DEFAULT '',
  last_restocked_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, sku)
);

-- INDEXES (Tenant Isolation & Hot Query Paths)
CREATE INDEX IF NOT EXISTS idx_restaurants_slug ON public.restaurants(slug);
CREATE INDEX IF NOT EXISTS idx_members_user ON public.restaurant_members(user_id);
CREATE INDEX IF NOT EXISTS idx_members_restaurant ON public.restaurant_members(restaurant_id, role);
CREATE INDEX IF NOT EXISTS idx_categories_restaurant ON public.categories(restaurant_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON public.menu_items(restaurant_id, category_id, is_available);
CREATE INDEX IF NOT EXISTS idx_tables_restaurant ON public.restaurant_tables(restaurant_id, status);
CREATE INDEX IF NOT EXISTS idx_customers_restaurant ON public.customers(restaurant_id, total_spend DESC);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_status ON public.orders(restaurant_id, order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_customer_user ON public.orders(customer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_tracking_token ON public.orders(order_code, tracking_token);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_restaurant ON public.payments(restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_restaurant ON public.staff(restaurant_id, system_role);
CREATE INDEX IF NOT EXISTS idx_notifications_restaurant ON public.notifications(restaurant_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_restaurant ON public.inventory(restaurant_id, current_stock);

-- UPDATED_AT TRIGGERS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'restaurants', 'profiles', 'restaurant_members', 'categories', 'menu_items',
    'restaurant_tables', 'customers', 'orders', 'order_items', 'payments',
    'staff', 'notifications', 'inventory'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%s;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%s FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', tbl, tbl);
  END LOOP;
END $$;

-- AUTH SIGNUP PROFILE TRIGGER
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(COALESCE(NEW.email, 'User'), '@', 1)),
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role, 'customer')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ATOMIC MULTI-TENANT RESTAURANT ONBOARDING RPC
CREATE OR REPLACE FUNCTION public.onboard_new_restaurant(
  p_restaurant_name TEXT,
  p_slug TEXT,
  p_owner_name TEXT DEFAULT NULL,
  p_cuisine TEXT DEFAULT 'Modern Gastronomy'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_clean_slug TEXT;
  v_restaurant_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a restaurant';
  END IF;

  v_clean_slug := lower(regexp_replace(trim(p_slug), '[^a-zA-Z0-9-]+', '-', 'g'));
  IF EXISTS (SELECT 1 FROM public.restaurants WHERE slug = v_clean_slug) THEN
    v_clean_slug := v_clean_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4);
  END IF;

  INSERT INTO public.restaurants (owner_id, name, slug, cuisine, email)
  VALUES (
    v_user_id,
    trim(p_restaurant_name),
    v_clean_slug,
    COALESCE(NULLIF(trim(p_cuisine), ''), 'Modern Gastronomy'),
    (SELECT email FROM auth.users WHERE id = v_user_id)
  )
  RETURNING id INTO v_restaurant_id;

  UPDATE public.profiles
  SET
    default_restaurant_id = v_restaurant_id,
    full_name = COALESCE(NULLIF(trim(p_owner_name), ''), full_name),
    role = 'owner'
  WHERE id = v_user_id;

  INSERT INTO public.restaurant_members (restaurant_id, user_id, role, invited_by)
  VALUES (v_restaurant_id, v_user_id, 'owner', v_user_id)
  ON CONFLICT (restaurant_id, user_id) DO UPDATE SET role = 'owner', is_active = TRUE;

  -- Starter categories & tables for the new tenant
  INSERT INTO public.categories (restaurant_id, slug, name, sort_order) VALUES
    (v_restaurant_id, 'starters', 'Artisan Starters', 1),
    (v_restaurant_id, 'mains', 'Signature Mains', 2),
    (v_restaurant_id, 'pizzas', 'Wood-Fired Pizzas', 3),
    (v_restaurant_id, 'desserts', 'Patisserie & Desserts', 4),
    (v_restaurant_id, 'beverages', 'Zero-Proof & Bar', 5);

  INSERT INTO public.restaurant_tables (restaurant_id, table_number, capacity, zone) VALUES
    (v_restaurant_id, '01', 2, 'Main Dining'),
    (v_restaurant_id, '02', 4, 'Main Dining'),
    (v_restaurant_id, '03', 4, 'Window Bay'),
    (v_restaurant_id, '04', 6, 'Terrace Garden');

  RETURN jsonb_build_object(
    'restaurant_id', v_restaurant_id,
    'slug', v_clean_slug,
    'name', trim(p_restaurant_name),
    'role', 'owner'
  );
END;
$$;
