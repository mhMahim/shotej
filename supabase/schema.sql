-- =============================================================================
-- Shotej (সতেজ) — Fresh Vegetable Delivery Web Application (Bangladesh)
-- Complete PostgreSQL Schema, Triggers, RPCs, Storage Bucket, RLS & Seed Data
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- 1. TABLES
-- =============================================================================

-- User Profiles (auto-created via trigger on auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  address TEXT,
  delivery_area TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Vegetable Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  icon_name TEXT NOT NULL DEFAULT 'Sprout',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fresh Vegetable Products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  unit_label TEXT NOT NULL,
  weight_tolerance TEXT,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  discount_price NUMERIC(10, 2) CHECK (discount_price IS NULL OR discount_price >= 0),
  stock_quantity NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_fresh_today BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sequence for human-readable order numbers (VEG-1001, VEG-1002, ...)
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 1001 INCREMENT BY 1;

-- Cash-on-Delivery Orders (guest + authenticated)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE DEFAULT ('VEG-' || nextval('public.order_number_seq')::TEXT),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL CHECK (customer_phone ~ '^01[3-9][0-9]{8}$'),
  delivery_address TEXT NOT NULL,
  delivery_area TEXT NOT NULL,
  delivery_slot TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cod' CHECK (payment_method = 'cod'),
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  delivery_fee NUMERIC(10, 2) NOT NULL CHECK (delivery_fee >= 0),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'packing', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Order Line Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  unit_label TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0)
);

-- Indexes for fast filtering & lookups
CREATE INDEX IF NOT EXISTS idx_categories_sort_active ON public.categories (sort_order, is_active);
CREATE INDEX IF NOT EXISTS idx_products_category_active ON public.products (category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_products_name ON public.products (name);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders (order_number);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);

-- =============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- =============================================================================

-- Non-recursive admin check helper for RLS policies
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Auto-create profile row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, delivery_area, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'phone', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'delivery_area', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Prevent authenticated non-admins from self-escalating their profile role
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators can modify user roles';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_profile_role_protection ON public.profiles;
CREATE TRIGGER enforce_profile_role_protection
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_self_escalation();

-- Automatically decrement product stock when an order moves to confirmed
-- (or directly into packing/out_for_delivery/delivered from pending),
-- and restore stock if a confirmed order is later cancelled.
CREATE OR REPLACE FUNCTION public.handle_order_stock_on_status_change()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('confirmed', 'packing', 'out_for_delivery', 'delivered')
     AND NOT OLD.stock_deducted THEN
    UPDATE public.products AS p
    SET stock_quantity = GREATEST(0, p.stock_quantity - oi.quantity)
    FROM public.order_items AS oi
    WHERE oi.order_id = NEW.id
      AND oi.product_id = p.id;

    NEW.stock_deducted := TRUE;
  ELSIF NEW.status = 'cancelled' AND OLD.stock_deducted THEN
    UPDATE public.products AS p
    SET stock_quantity = p.stock_quantity + oi.quantity
    FROM public.order_items AS oi
    WHERE oi.order_id = NEW.id
      AND oi.product_id = p.id;

    NEW.stock_deducted := FALSE;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_order_status_stock_sync ON public.orders;
CREATE TRIGGER on_order_status_stock_sync
  BEFORE UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_order_stock_on_status_change();

-- =============================================================================
-- 3. SECURE RPCs FOR GUEST + LOGGED-IN COD CHECKOUT & ORDER TRACKING
-- =============================================================================

-- Server-validated atomic COD checkout (works for both guests and signed-in customers)
CREATE OR REPLACE FUNCTION public.place_cod_order(
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_delivery_address TEXT,
  p_delivery_area TEXT,
  p_delivery_slot TEXT,
  p_notes TEXT DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::JSONB
)
RETURNS JSONB
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item JSONB;
  v_product RECORD;
  v_qty NUMERIC(10, 2);
  v_unit_price NUMERIC(10, 2);
  v_line_total NUMERIC(10, 2);
  v_subtotal NUMERIC(10, 2) := 0;
  v_delivery_fee NUMERIC(10, 2) := 40;
  v_total_amount NUMERIC(10, 2) := 0;
  v_order_id UUID;
  v_order_number TEXT;
  v_created_at TIMESTAMPTZ;
  v_clean_phone TEXT;
BEGIN
  v_clean_phone := regexp_replace(trim(COALESCE(p_customer_phone, '')), '[\s\-]', '', 'g');

  IF length(trim(COALESCE(p_customer_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Please enter your full name.';
  END IF;

  IF v_clean_phone !~ '^01[3-9][0-9]{8}$' THEN
    RAISE EXCEPTION 'Please enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).';
  END IF;

  IF length(trim(COALESCE(p_delivery_address, ''))) < 5 THEN
    RAISE EXCEPTION 'Please enter a complete delivery address.';
  END IF;

  IF length(trim(COALESCE(p_delivery_area, ''))) = 0 THEN
    RAISE EXCEPTION 'Please select a delivery area in Dhaka.';
  END IF;

  IF length(trim(COALESCE(p_delivery_slot, ''))) = 0 THEN
    RAISE EXCEPTION 'Please select a preferred delivery slot.';
  END IF;

  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your shopping bag is empty.';
  END IF;

  -- First pass: validate products, stock, and compute authentic subtotal from DB prices
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item ->> 'quantity')::NUMERIC(10, 2), 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity specified.';
    END IF;

    SELECT id, name, unit_label, price, discount_price, stock_quantity, is_active
    INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::UUID;

    IF NOT FOUND OR NOT v_product.is_active THEN
      RAISE EXCEPTION 'One or more selected vegetables are no longer available.';
    END IF;

    IF v_product.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Only % left in stock for %.', v_product.stock_quantity, v_product.name;
    END IF;

    v_unit_price := COALESCE(v_product.discount_price, v_product.price);
    v_subtotal := v_subtotal + ROUND(v_unit_price * v_qty, 2);
  END LOOP;

  -- Free delivery at ৳500+, otherwise ৳40
  IF v_subtotal >= 500 THEN
    v_delivery_fee := 0;
  ELSE
    v_delivery_fee := 40;
  END IF;

  v_total_amount := v_subtotal + v_delivery_fee;

  INSERT INTO public.orders (
    user_id,
    customer_name,
    customer_phone,
    delivery_address,
    delivery_area,
    delivery_slot,
    payment_method,
    subtotal,
    delivery_fee,
    total_amount,
    status,
    notes
  )
  VALUES (
    auth.uid(),
    trim(p_customer_name),
    v_clean_phone,
    trim(p_delivery_address),
    trim(p_delivery_area),
    trim(p_delivery_slot),
    'cod',
    v_subtotal,
    v_delivery_fee,
    v_total_amount,
    'pending',
    NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id, order_number, created_at
  INTO v_order_id, v_order_number, v_created_at;

  -- Second pass: insert order line items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item ->> 'quantity')::NUMERIC(10, 2);

    SELECT id, name, unit_label, price, discount_price
    INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::UUID;

    v_unit_price := COALESCE(v_product.discount_price, v_product.price);
    v_line_total := ROUND(v_unit_price * v_qty, 2);

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      unit_label,
      quantity,
      unit_price,
      total_price
    )
    VALUES (
      v_order_id,
      v_product.id,
      v_product.name,
      v_product.unit_label,
      v_qty,
      v_unit_price,
      v_line_total
    );
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'delivery_fee', v_delivery_fee,
    'total_amount', v_total_amount,
    'status', 'pending',
    'payment_method', 'cod',
    'created_at', v_created_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.place_cod_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;

-- Public-safe order tracking by matching BOTH order_number and customer_phone
CREATE OR REPLACE FUNCTION public.track_cod_order(
  p_order_number TEXT,
  p_customer_phone TEXT
)
RETURNS JSONB
LANGUAGE PLPGSQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_items JSONB;
  v_clean_order TEXT;
  v_clean_phone TEXT;
BEGIN
  v_clean_order := upper(trim(COALESCE(p_order_number, '')));
  v_clean_phone := regexp_replace(trim(COALESCE(p_customer_phone, '')), '[\s\-]', '', 'g');

  SELECT
    id,
    order_number,
    customer_name,
    customer_phone,
    delivery_address,
    delivery_area,
    delivery_slot,
    payment_method,
    subtotal,
    delivery_fee,
    total_amount,
    status,
    notes,
    created_at
  INTO v_order
  FROM public.orders
  WHERE upper(order_number) = v_clean_order
    AND customer_phone = v_clean_phone
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', oi.id,
        'product_id', oi.product_id,
        'product_name', oi.product_name,
        'unit_label', oi.unit_label,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price,
        'total_price', oi.total_price
      )
      ORDER BY oi.product_name
    ),
    '[]'::JSONB
  )
  INTO v_items
  FROM public.order_items AS oi
  WHERE oi.order_id = v_order.id;

  RETURN jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'customer_name', v_order.customer_name,
    'customer_phone', v_order.customer_phone,
    'delivery_address', v_order.delivery_address,
    'delivery_area', v_order.delivery_area,
    'delivery_slot', v_order.delivery_slot,
    'payment_method', v_order.payment_method,
    'subtotal', v_order.subtotal,
    'delivery_fee', v_order.delivery_fee,
    'total_amount', v_order.total_amount,
    'status', v_order.status,
    'notes', v_order.notes,
    'created_at', v_order.created_at,
    'order_items', v_items
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_cod_order(TEXT, TEXT) TO anon, authenticated;

-- =============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- PROFILES
DROP POLICY IF EXISTS "Users can view own profile or admin all" ON public.profiles;
CREATE POLICY "Users can view own profile or admin all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile or admin all" ON public.profiles;
CREATE POLICY "Users can update own profile or admin all"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- CATEGORIES
DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories"
  ON public.categories FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert categories" ON public.categories;
CREATE POLICY "Admins can insert categories"
  ON public.categories FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;
CREATE POLICY "Admins can update categories"
  ON public.categories FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;
CREATE POLICY "Admins can delete categories"
  ON public.categories FOR DELETE
  USING (public.is_admin());

-- PRODUCTS
DROP POLICY IF EXISTS "Public read active products" ON public.products;
CREATE POLICY "Public read active products"
  ON public.products FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products"
  ON public.products FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products"
  ON public.products FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products"
  ON public.products FOR DELETE
  USING (public.is_admin());

-- ORDERS
DROP POLICY IF EXISTS "Users can view own orders and admins all" ON public.orders;
CREATE POLICY "Users can view own orders and admins all"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Anyone can insert COD orders" ON public.orders;
CREATE POLICY "Anyone can insert COD orders"
  ON public.orders FOR INSERT
  WITH CHECK (
    payment_method = 'cod'
    AND (user_id IS NULL OR user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders"
  ON public.orders FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete orders" ON public.orders;
CREATE POLICY "Admins can delete orders"
  ON public.orders FOR DELETE
  USING (public.is_admin());

-- ORDER ITEMS
DROP POLICY IF EXISTS "Users can view own order items and admins all" ON public.order_items;
CREATE POLICY "Users can view own order items and admins all"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Anyone can insert order items" ON public.order_items;
CREATE POLICY "Anyone can insert order items"
  ON public.order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (o.user_id IS NULL OR o.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Admins can update order items" ON public.order_items;
CREATE POLICY "Admins can update order items"
  ON public.order_items FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete order items" ON public.order_items;
CREATE POLICY "Admins can delete order items"
  ON public.order_items FOR DELETE
  USING (public.is_admin());

-- Explicit table, sequence, and function privileges for Supabase Data API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;

GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;

GRANT SELECT, INSERT ON public.orders TO anon, authenticated;
GRANT UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;

GRANT SELECT, INSERT ON public.order_items TO anon, authenticated;
GRANT UPDATE, DELETE ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;

GRANT USAGE, SELECT ON SEQUENCE public.order_number_seq TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- =============================================================================
-- 5. SUPABASE STORAGE BUCKET (`product-images`)
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
CREATE POLICY "Admins can upload product images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
CREATE POLICY "Admins can update product images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;
CREATE POLICY "Admins can delete product images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'product-images' AND public.is_admin());

-- =============================================================================
-- 6. SEED DATA: 5 BANGLADESHI VEGETABLE CATEGORIES & 20 FRESH VEGETABLES
-- =============================================================================

INSERT INTO public.categories (name, slug, icon_name, sort_order, is_active)
VALUES
  ('Daily Essentials (Alu, Peyaj, Ada)', 'daily-essentials', 'Flame', 1, TRUE),
  ('Leafy Greens (Shak)', 'leafy-greens', 'Leaf', 2, TRUE),
  ('Seasonal Vegetables', 'seasonal-vegetables', 'Sprout', 3, TRUE),
  ('Gourds & Pumpkins', 'gourds-pumpkins', 'Apple', 4, TRUE),
  ('Salad & Herbs', 'salad-herbs', 'Salad', 5, TRUE)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  icon_name = EXCLUDED.icon_name,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

WITH cat AS (
  SELECT id, slug FROM public.categories
)
INSERT INTO public.products (
  category_id,
  name,
  slug,
  description,
  unit_label,
  weight_tolerance,
  price,
  discount_price,
  stock_quantity,
  is_fresh_today,
  image_url,
  is_active
)
VALUES
  -- 1. Daily Essentials (5 items)
  (
    (SELECT id FROM cat WHERE slug = 'daily-essentials'),
    'Deshi Peyaj (Local Onion)',
    'deshi-peyaj',
    'Crisp, aromatic Pabna & Faridpur deshi red onions, sorted and sun-cured for everyday Bangladeshi cooking.',
    '1 kg',
    '± 30 gm',
    95.00,
    85.00,
    65,
    TRUE,
    '/images/vegetables/deshi-peyaj.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'daily-essentials'),
    'Lal Alu (Red Potato)',
    'lal-alu',
    'Farm-fresh Bogura lal alu with thin red skin and creamy texture, ideal for bharta, curry, and fries.',
    '1 kg',
    '± 40 gm',
    62.00,
    55.00,
    90,
    TRUE,
    '/images/vegetables/lal-alu.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'daily-essentials'),
    'Deshi Ada (Local Ginger)',
    'deshi-ada',
    'Fragrant young ginger roots washed clean of soil, packed with sharp aroma for tea, fish, and meat dishes.',
    '250 gm',
    '± 15 gm',
    70.00,
    NULL,
    42,
    TRUE,
    '/images/vegetables/deshi-ada.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'daily-essentials'),
    'Deshi Roshun (Local Garlic)',
    'deshi-roshun',
    'Tightly packed small-clove deshi roshun bulbs with strong natural flavor and long shelf life.',
    '250 gm',
    '± 15 gm',
    68.00,
    60.00,
    38,
    TRUE,
    '/images/vegetables/deshi-roshun.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'daily-essentials'),
    'Kacha Morich (Green Chilli)',
    'kacha-morich',
    'Hand-picked spicy green chillies harvested at dawn for crisp snap and vibrant heat.',
    '250 gm',
    '± 10 gm',
    55.00,
    NULL,
    54,
    TRUE,
    '/images/vegetables/kacha-morich.svg',
    TRUE
  ),

  -- 2. Leafy Greens (Shak) (4 items)
  (
    (SELECT id FROM cat WHERE slug = 'leafy-greens'),
    'Lal Shak (Red Amaranth)',
    'lal-shak',
    'Tender ruby-red amaranth greens with soft stems, trimmed and rinsed from morning Savar farms.',
    '1 bundle',
    '± 30 gm',
    25.00,
    20.00,
    48,
    TRUE,
    '/images/vegetables/lal-shak.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'leafy-greens'),
    'Palong Shak (Spinach)',
    'palong-shak',
    'Lush dark-green palong leaves rich in iron, harvested fresh before sunrise.',
    '1 bundle',
    '± 30 gm',
    30.00,
    NULL,
    34,
    TRUE,
    '/images/vegetables/palong-shak.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'leafy-greens'),
    'Kolmi Shak (Water Spinach)',
    'kolmi-shak',
    'Crunchy hollow-stemmed kolmi greens, great for quick garlic stir-fry.',
    '1 bundle',
    '± 25 gm',
    22.00,
    NULL,
    40,
    TRUE,
    '/images/vegetables/kolmi-shak.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'leafy-greens'),
    'Pui Shak (Malabar Spinach)',
    'pui-shak',
    'Thick, juicy pui leaves and tender green vines perfect for chingri or dal.',
    '1 bundle',
    '± 40 gm',
    35.00,
    30.00,
    8,
    TRUE,
    '/images/vegetables/pui-shak.svg',
    TRUE
  ),

  -- 3. Seasonal Vegetables (5 items)
  (
    (SELECT id FROM cat WHERE slug = 'seasonal-vegetables'),
    'Red Tomato',
    'red-tomato',
    'Vine-ripened juicy red tomatoes, firm enough for slicing and rich for curries.',
    '500 gm',
    '± 25 gm',
    50.00,
    42.00,
    60,
    TRUE,
    '/images/vegetables/red-tomato.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seasonal-vegetables'),
    'Lomba Begun (Long Eggplant)',
    'lomba-begun',
    'Glossy purple long eggplants with tender flesh and minimal seeds, ideal for begun bhaja and bharta.',
    '500 gm',
    '± 25 gm',
    48.00,
    NULL,
    36,
    TRUE,
    '/images/vegetables/lomba-begun.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seasonal-vegetables'),
    'Deshi Potol (Pointed Gourd)',
    'deshi-potol',
    'Young striped green potol picked early for delicate sweetness in dolma or bhaji.',
    '500 gm',
    '± 20 gm',
    45.00,
    40.00,
    29,
    TRUE,
    '/images/vegetables/deshi-potol.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seasonal-vegetables'),
    'Dherosh (Okra / Lady Finger)',
    'dherosh',
    'Crisp, tender-tipped green okra pods tested for softness without woody fibers.',
    '500 gm',
    '± 20 gm',
    44.00,
    NULL,
    7,
    TRUE,
    '/images/vegetables/dherosh.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'seasonal-vegetables'),
    'Fulkopi (Cauliflower)',
    'fulkopi',
    'Snow-white compact cauliflower curd wrapped in fresh outer leaves.',
    '1 pc',
    '± 80 gm',
    55.00,
    48.00,
    0,
    FALSE,
    '/images/vegetables/fulkopi.svg',
    TRUE
  ),

  -- 4. Gourds & Pumpkins (3 items)
  (
    (SELECT id FROM cat WHERE slug = 'gourds-pumpkins'),
    'Lau (Bottle Gourd)',
    'lau',
    'Tender pale-green bottle gourd harvested young, ideal for lau chingri or comforting soup.',
    '1 pc',
    '± 100 gm',
    65.00,
    58.00,
    22,
    TRUE,
    '/images/vegetables/lau.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'gourds-pumpkins'),
    'Misti Kumra (Sweet Pumpkin)',
    'misti-kumra',
    'Deep orange sweet pumpkin wedge cut fresh every morning, naturally sweet and velvety.',
    '1 kg',
    '± 50 gm',
    50.00,
    NULL,
    31,
    TRUE,
    '/images/vegetables/misti-kumra.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'gourds-pumpkins'),
    'Korola (Bitter Gourd)',
    'korola',
    'Fresh ridged green bitter gourds rich in antioxidants, great for crispy korola bhaji.',
    '500 gm',
    '± 20 gm',
    52.00,
    46.00,
    6,
    TRUE,
    '/images/vegetables/korola.svg',
    TRUE
  ),

  -- 5. Salad & Herbs (3 items)
  (
    (SELECT id FROM cat WHERE slug = 'salad-herbs'),
    'Deshi Shosha (Cucumber)',
    'deshi-shosha',
    'Cool, crunchy deshi cucumbers with mild skin and refreshing crunch for salads and raita.',
    '500 gm',
    '± 25 gm',
    42.00,
    36.00,
    45,
    TRUE,
    '/images/vegetables/deshi-shosha.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'salad-herbs'),
    'Deshi Gajor (Red Carrot)',
    'deshi-gajor',
    'Sweet, bright orange-red carrots freshly washed and trimmed for salads, stir-fry, and halwa.',
    '500 gm',
    '± 25 gm',
    58.00,
    NULL,
    27,
    TRUE,
    '/images/vegetables/deshi-gajor.svg',
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'salad-herbs'),
    'Dhone Pata (Fresh Coriander)',
    'dhone-pata',
    'Aromatic root-on fresh coriander bunches for garnish, bhorta, and chutney.',
    '100 gm',
    '± 10 gm',
    20.00,
    NULL,
    50,
    TRUE,
    '/images/vegetables/dhone-pata.svg',
    TRUE
  )
ON CONFLICT (slug) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  unit_label = EXCLUDED.unit_label,
  weight_tolerance = EXCLUDED.weight_tolerance,
  price = EXCLUDED.price,
  discount_price = EXCLUDED.discount_price,
  stock_quantity = EXCLUDED.stock_quantity,
  is_fresh_today = EXCLUDED.is_fresh_today,
  image_url = EXCLUDED.image_url,
  is_active = EXCLUDED.is_active;
