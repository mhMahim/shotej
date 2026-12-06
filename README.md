# Shotej (সতেজ) — Fresh Vegetable Delivery Web App (Bangladesh)

A fast, mobile-first online fresh vegetable delivery storefront, guest/authenticated **Cash on Delivery (COD)** checkout, live order tracker, and protected Admin Panel built for Bangladesh with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Lucide Icons**, and **Supabase**.

---

## Features

- **Customer Storefront (`/`)**
  - Sticky header with debounced English & Banglish search (e.g., `Alu`, `Potato`, `Peyaj`, `Shak`, `Lau`, `Morich`), Dhaka area selector, Track Order link, Login/Account link, and live Shopping Bag button.
  - Collapsible left category sidebar (drawer on mobile) with soft-mint (`#DCFCE7`) active highlights and item counts.
  - Freshness hero banner highlighting morning-harvested vegetables, 1–2 hr Dhaka delivery, and 100% Cash on Delivery.
  - Responsive 2-to-5 column vegetable product cards with `"Fresh Today"` badge, pack weight + `±` tolerance, regular vs. discounted `৳` prices, `"Out of Stock"` state, quick-view modal, and morphing `"Add to Bag"` → **`- 1 +`** quantity stepper.
  - Slide-out Shopping Bag drawer (`localStorage` persisted) with a dynamic free-delivery progress bar (`৳500+` free, otherwise `৳40` Dhaka delivery fee).
- **COD-Only Checkout (`/checkout`) & Live Order Tracker (`/track-order`)**
  - Fast single-page COD checkout requiring only Full Name, BD Mobile Number (`01XXXXXXXXX`), Dhaka Delivery Area, House/Road Address, Delivery Slot, and optional notes. Works for both guests and signed-in users.
  - Server-validated PostgreSQL `place_cod_order` RPC computes authentic totals from live product prices/stock and issues a readable `VEG-1001` order code.
  - `/track-order` displays live 5-step delivery progress using `order_number` + `customer_phone`.
- **Protected Admin Panel (`/admin`)**
  - Guarded by Next.js `src/proxy.ts` and server-side `profiles.role === 'admin'` verification.
  - **Dashboard (`/admin`):** Total Revenue (`৳`), Today's Orders, Pending COD Orders, Low-Stock Vegetables (`< 10`), and 1-click order status updates.
  - **Vegetable Inventory (`/admin/products`):** Search/filter, quick inline price (`৳`), discount, stock, and `"Fresh Today"` updates, full Create/Edit/Delete modal, and direct image uploads to the `product-images` Supabase Storage bucket.
  - **Categories (`/admin/categories`):** Add, edit, reorder (`sort_order`), and toggle category visibility.
  - **COD Orders (`/admin/orders`):** Filter by order status, open itemized packing lists (showing exact weights like `2x 500 gm Red Tomato`), update delivery status, and automatically decrement `stock_quantity` when an order transitions to `confirmed`.

---

## Setup Guide

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase project credentials from **Supabase Dashboard → Project Settings → API**:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Note:** If `.env.local` is not configured yet, the storefront renders a read-only preview using the local Bangladeshi vegetable seed catalog so you can inspect the UI right away. Live checkout, tracking, auth, and `/admin` require a connected Supabase project.

### 3. Run Database Schema, RLS, Triggers & Seed Data

Open **Supabase Dashboard → SQL Editor**, paste the full contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. This creates:

- Tables: `profiles`, `categories`, `products`, `orders`, `order_items`
- Auto-profile creation trigger on `auth.users` signup + role self-escalation protection
- Automatic `stock_quantity` decrement trigger when an order transitions to `confirmed` (and stock restoration if later cancelled)
- Atomic COD checkout (`place_cod_order`) and public-safe tracker (`track_cod_order`) RPCs
- Row-Level Security (RLS) policies for public catalog, customer own profiles/orders, guest/customer COD order creation, and admin full CRUD
- `product-images` public Supabase Storage bucket + admin upload policies
- Seed data: 5 vegetable categories and 20 everyday Bangladeshi vegetables

### 4. Promote Your First User to Admin

1. Start the app (`npm run dev`), visit `/login`, and create your account (confirm your email if email confirmation is enabled in your Supabase Auth settings).
2. Run this SQL snippet in **Supabase Dashboard → SQL Editor** (replace the email with yours):

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE id = (
  SELECT id
  FROM auth.users
  WHERE email = 'your-admin-email@example.com'
);
```

3. Sign out and sign back in (or refresh), then navigate to `/admin`.

---

## Development & Build Verification

```bash
npm run lint
npx tsc --noEmit
npm run build
```
