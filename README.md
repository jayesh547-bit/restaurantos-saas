# AURA Dining — AI Restaurant Automation & Management SaaS

> A complete, production-grade, multi-interface restaurant automation and management SaaS platform featuring an **Admin Management Dashboard**, **Customer Food Ordering Mobile Experience**, **Kitchen Display System (KDS)**, and **Multi-Screen Reactive Synchronizer**.

---

## 🌟 Architecture & Key Interfaces

### 1. Restaurant Owner / Admin Dashboard
- **Overview**: Real-time Gross Revenue, Order Volume, Live Active Orders, Registered Patrons, Average Order Value (AOV), Hourly Sales Velocity Area Chart, and Category Revenue Share Donut Chart.
- **Orders Management**: Full lifecycle order management (Pending → Accepted → In Kitchen → Ready → Completed). Search, filters, kitchen station dispatch, and printable guest bill modal.
- **Menu Catalog**: CRUD dish manager with category sorting, food cost / margin tracking, stock units, and live 86-availability toggles.
- **Smart Tables & QR Codes**: Floorplan map across Dining Room zones (Main Dining, Window Bay, Terrace, Private Lounge). Generates scannable QR standees for every table.
- **Customer CRM**: Patron spending tiers (VIP, Gold, Silver), lifetime orders, culinary preferences, and past dining tickets.
- **Payments & Refunds**: Settled payment audit log (Cash, UPI, Demo Cards), fee calculation, and transaction refund workflow.
- **Sales Analytics**: Deep performance analytics with daily/weekly target vs actual comparison and daypart turnover velocity.
- **Staff Roster**: Department assignments (Kitchen, Operations, Service, Beverage), shift schedules, and duty toggles.
- **AI Automation Radar**: Predictive weekend revenue surge detection, low-stock ingredient depletion warnings, and 1-click PO generation.
- **Reports & Google Sheets**: Audit-ready CSV export and Google Sheets API integration status layer.
- **Social Media Hub**: Instagram promo campaign manager, attributed table reservation tracking, and engagement metrics.
- **Store Settings**: Tax rates, dine-in service charge, opening hours, kitchen audio chimes, and Supabase PostgreSQL credentials.

### 2. Customer Mobile Food Ordering App
- **Branded Dining Experience**: Clean, mobile-first interface optimized for smartphone diners and table QR scans.
- **Table Detection**: Automatically detects table number from QR code (e.g. `/#table-03`).
- **Menu Discovery**: Filter by Artisan Starters, Wood-fired Pizzas, Gourmet Mains, Brioche Burgers, Handcrafted Pastas, Patisserie Desserts, and Craft Beverages.
- **Customization Modal**: Spice level selection, calorie indicators, allergen tags, and special culinary requests.
- **Slide-Over Cart**: Line items, quantity increments, promo code vouchers (e.g. `AURA10`), and tax/fee calculations.
- **Interactive Checkout**: Choice of Dine-In vs Takeaway, customer contact details, and choice of Instant UPI QR simulation, Demo Card, or Cash at Counter.
- **Live 5-Stage Order Progress Tracker**: Real-time progress bar from Sent → Accepted → In Kitchen (with ticking countdown) → Plated & Ready → Served.

### 3. Kitchen Display System (KDS)
- **High-Contrast Chef Interface**: Built for kitchen line tablets and wall displays with dark slate theme and high-visibility status color bands.
- **Live Prep Timers**: Real-time elapsed minute timers ticking every order ticket.
- **Interactive Checklists**: Chefs can tap to check off individual dishes as they finish cooking.
- **Audio Chime System**: Synthesized zero-dependency Web Audio API kitchen bells that chime on new incoming tickets and order completion.
- **Status Advancement**: One-click ticket transitions: `Accept Ticket` → `Start Cooking (Fire!)` → `Mark Ready` → `Hand to Server`.

### 4. Split Multi-View Simulator
- Demonstrates **simultaneous real-time cross-interface synchronization** on a single desktop screen!
- Left Pane: Customer Mobile Phone Interface
- Center Pane: Kitchen Display System (KDS)
- Right Pane: Restaurant Admin Live Orders & Overview

### 5. AI Culinary Copilot Console
- Accessible at any time via the top navigation bar.
- Manager chat assistant that reasons on live restaurant state:
  - *"What is our revenue and AOV today?"*
  - *"Which ingredients are low in stock?"*
  - *"Write an Instagram campaign for our Wagyu & Truffle items"*
  - *"How is table occupancy and kitchen prep time?"*

---

## 🎨 Design System
- **Palette**: Clean White & Light Lavender (`#FAF8FE`, `#ECE5F9`) paired with Deep Burgundy Wine (`#720F2A`, `#5A0D23`) and Vivid Magenta (`#DB2777`).
- **Typography**: Plus Jakarta Sans.
- **Animations**: Framer Motion smooth layout transitions and GSAP easing.
- **Charts**: Recharts responsive area, bar, and donut charts.

---

## 🚀 Running the Project

```bash
# 1. Install dependencies
npm install

# 2. Run local development server
npm run dev

# 3. Build optimized production bundle
npm run build

# 4. Run automated E2E test suite
node scripts/verify-e2e.js
```

---

## 🗄️ Database & Supabase Backend Deployment
Complete multi-tenant PostgreSQL schema, Row Level Security (RLS), Realtime, and Storage bucket migrations live in `supabase/`:
- `supabase/migrations/0001_initial_schema.sql` — All 13 tenant-isolated tables (`profiles`, `restaurants`, `restaurant_members`, `categories`, `menu_items`, `restaurant_tables`, `customers`, `orders`, `order_items`, `payments`, `staff`, `notifications`, `inventory`), numeric monetary constraints, indexes, triggers, and atomic onboarding RPC.
- `supabase/migrations/0002_rls_and_security.sql` — Strict `restaurant_id` RLS policies, server-verified `place_customer_order` / `get_public_order_tracking` RPCs, and Realtime publication setup.
- `supabase/migrations/0003_storage_buckets.sql` — `restaurant-logos`, `menu-images`, and `restaurant-media` buckets scoped by `<restaurant_id>/` prefix.
- `supabase/seed.sql` — Starter storefront (`aura-dining`), categories, menu items, tables, and inventory seed.

Copy `.env.example` to `.env.local` and configure your public Supabase keys (never add `service_role` secrets to frontend files):
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```
Full setup instructions are documented in [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).
Without credentials, RestaurantOS runs in **Local Reactive Demo Mode** with cross-window `BroadcastChannel` sync.
