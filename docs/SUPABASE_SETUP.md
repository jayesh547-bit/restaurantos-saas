# RestaurantOS — Supabase Production Backend Setup Guide

RestaurantOS runs in **Local Demo Mode** out of the box when no Supabase credentials exist, and automatically upgrades to **Live PostgreSQL + Supabase Auth + Storage + Realtime** as soon as `.env.local` is configured.

---

## 1. Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` in the project root:

```bash
cp .env.example .env.local
```

Populate only the public client credentials (never put `service_role` keys or database passwords in frontend `.env*` files):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

You can find both values in **Supabase Dashboard → Project Settings → API**.

---

## 2. Database Schema, RLS, Storage & Seed Migrations

Execute the SQL files in exact order inside **Supabase Dashboard → SQL Editor** (or via `supabase db push` if using the Supabase CLI):

1. [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql)
   - Creates enums and all 13 multi-tenant tables (`restaurants`, `profiles`, `restaurant_members`, `categories`, `menu_items`, `restaurant_tables`, `customers`, `orders`, `order_items`, `payments`, `staff`, `notifications`, `inventory`).
   - Adds foreign keys, numeric monetary constraints, hot-path `restaurant_id` indexes, `updated_at` triggers, `on_auth_user_created` profile creation trigger, and atomic `onboard_new_restaurant` RPC.
2. [`supabase/migrations/0002_rls_and_security.sql`](../supabase/migrations/0002_rls_and_security.sql)
   - Enables Row Level Security on all 13 tables with tenant isolation via `is_restaurant_member(restaurant_id)` and `has_restaurant_role(restaurant_id, roles)`.
   - Exposes `place_customer_order` (server-verified pricing & totals) and `get_public_order_tracking` (token-scoped order lookup preventing anonymous PII leaks).
   - Registers `orders`, `order_items`, `notifications`, and `restaurant_tables` in the `supabase_realtime` publication.
3. [`supabase/migrations/0003_storage_buckets.sql`](../supabase/migrations/0003_storage_buckets.sql)
   - Provisions `restaurant-logos`, `menu-images`, and `restaurant-media` storage buckets with public asset read and tenant-scoped `owner`/`admin` write/delete policies enforcing `<restaurant_id>/filename` paths.
4. [`supabase/seed.sql`](../supabase/seed.sql) *(Optional starter storefront)*
   - Seeds the default `aura-dining` storefront (`AURA Dining & Lounge`), categories, sample menu items, tables, and starter inventory records.

---

## 3. Supabase Authentication Settings

1. In **Authentication → URL Configuration**:
   - Set **Site URL** to your frontend origin (e.g. `http://localhost:3001` for local dev).
   - Add Redirect URLs:
     - `http://localhost:3001/reset-password`
     - `http://localhost:3001/dashboard`
2. If you want new venue registrations (`/register`) to immediately create the restaurant & redirect to `/dashboard` without waiting for email verification during local testing, disable **Confirm email** under **Authentication → Providers → Email** (for production, keep email confirmation enabled — RestaurantOS displays a clear verification notice when a confirmation email is required).

---

## 4. Multi-Tenant Role Matrix

| Role (`user_role`) | Access Scope |
|---|---|
| `owner` | Full restaurant management, billing/payments analytics, staff & member roles, settings, logos, menu CRUD, KDS, orders |
| `admin` | Operational management across orders, menu, customers, staff, inventory, media uploads, and KDS |
| `kitchen_staff` | Kitchen Display System (`/kitchen`, `/dashboard/kitchen`), viewing active tenant orders & inventory stock, advancing prep workflow |
| `waiter` | Viewing tenant orders & menu, updating table seating statuses, customer lookup |
| `customer` | Public storefront ordering (`/order/:slug`), viewing own orders & token-secured order tracking (`/track/:orderId`) |

---

## 5. Verifying Live Integration After Configuration

Once `.env.local` is populated and migrations are applied:
1. Restart Vite (`npm run dev`). Settings → **Supabase Backend** will show **Connected (Live PostgreSQL Backend)**.
2. Visit `/register` to register a new venue & owner; confirm `restaurants` and `restaurant_members` rows are created in Supabase.
3. Open a second user / browser session for another restaurant slug and confirm orders/menu items remain isolated between tenants.
4. Place an order on `/order/<your-slug>` and verify it appears live on `/kitchen` via **Supabase Realtime** without page reload.
