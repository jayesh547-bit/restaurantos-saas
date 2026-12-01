-- =====================================================================
-- Migration 0002: Strict Multi-Tenant RLS, Security RPCs & Realtime
-- Prevents cross-restaurant access & anonymous customer PII leakage.
-- =====================================================================

-- Helper: verify user is an active member of a specific restaurant tenant
CREATE OR REPLACE FUNCTION public.is_restaurant_member(p_restaurant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_members rm
    WHERE rm.restaurant_id = p_restaurant_id
      AND rm.user_id = auth.uid()
      AND rm.is_active = TRUE
  );
$$;

-- Helper: verify user holds one of the specified roles in a restaurant tenant
CREATE OR REPLACE FUNCTION public.has_restaurant_role(p_restaurant_id UUID, p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_members rm
    WHERE rm.restaurant_id = p_restaurant_id
      AND rm.user_id = auth.uid()
      AND rm.is_active = TRUE
      AND rm.role::text = ANY(p_roles)
  );
$$;

-- Enable RLS across ALL 13 tables
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;

-- 1. RESTAURANTS
CREATE POLICY "Public can view active restaurant storefronts"
  ON public.restaurants FOR SELECT
  USING (is_active = TRUE OR public.is_restaurant_member(id));

CREATE POLICY "Authenticated users can insert owned restaurant"
  ON public.restaurants FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners and admins can update their restaurant"
  ON public.restaurants FOR UPDATE TO authenticated
  USING (public.has_restaurant_role(id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_restaurant_role(id, ARRAY['owner', 'admin']));

-- 2. PROFILES
CREATE POLICY "Users can view own profile or fellow team profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.restaurant_members rm_self
      JOIN public.restaurant_members rm_other ON rm_self.restaurant_id = rm_other.restaurant_id
      WHERE rm_self.user_id = auth.uid()
        AND rm_other.user_id = profiles.id
        AND rm_self.is_active = TRUE
    )
  );

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 3. RESTAURANT MEMBERS
CREATE POLICY "Members can view restaurant team roster"
  ON public.restaurant_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_restaurant_member(restaurant_id));

CREATE POLICY "Owners and admins can manage restaurant members"
  ON public.restaurant_members FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']));

-- 4. CATEGORIES & MENU ITEMS (Public read for active stores; write for owner/admin)
CREATE POLICY "Public can read active categories"
  ON public.categories FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND (r.is_active = TRUE OR public.is_restaurant_member(r.id)))
  );

CREATE POLICY "Owners and admins can manage categories"
  ON public.categories FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']));

CREATE POLICY "Public can read storefront menu items"
  ON public.menu_items FOR SELECT
  USING (
    public.is_restaurant_member(restaurant_id)
    OR (
      is_available = TRUE
      AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.is_active = TRUE)
    )
  );

CREATE POLICY "Owners and admins can manage menu items"
  ON public.menu_items FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']));

-- 5. RESTAURANT TABLES
CREATE POLICY "Public can read table availability for active restaurants"
  ON public.restaurant_tables FOR SELECT
  USING (
    public.is_restaurant_member(restaurant_id)
    OR EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.is_active = TRUE)
  );

CREATE POLICY "Staff can update table status and owners/admins manage tables"
  ON public.restaurant_tables FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'waiter']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'waiter']));

-- 6. CUSTOMERS (Strictly Tenant-Scoped to Owner/Admin/Waiter)
CREATE POLICY "Authorized staff can view and manage restaurant customers"
  ON public.customers FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'waiter']) OR profile_id = auth.uid())
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'waiter']));

-- 7. ORDERS & ORDER ITEMS
-- Never expose orders globally to anonymous SELECT! Guests use RPC with tracking_token.
CREATE POLICY "Authorized staff can view tenant orders"
  ON public.orders FOR SELECT TO authenticated
  USING (
    public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff', 'waiter'])
    OR customer_user_id = auth.uid()
  );

CREATE POLICY "Authorized staff can update tenant order status"
  ON public.orders FOR UPDATE TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff', 'waiter']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff', 'waiter']));

CREATE POLICY "Owners and admins can delete orders"
  ON public.orders FOR DELETE TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']));

CREATE POLICY "Authorized staff and owning customers can read order items"
  ON public.order_items FOR SELECT TO authenticated
  USING (
    public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff', 'waiter'])
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.customer_user_id = auth.uid()
    )
  );

CREATE POLICY "Kitchen and admins can update order item prep state"
  ON public.order_items FOR UPDATE TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff']));

-- 8. PAYMENTS (Financial Isolation: Owners & Admins only)
CREATE POLICY "Owners and admins can manage payments"
  ON public.payments FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']));

-- 9. STAFF
CREATE POLICY "Team can read staff roster; owners and admins manage staff"
  ON public.staff FOR SELECT TO authenticated
  USING (public.is_restaurant_member(restaurant_id));

CREATE POLICY "Owners and admins manage staff roster"
  ON public.staff FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']));

-- 10. NOTIFICATIONS
CREATE POLICY "Restaurant members can view and mark notifications read"
  ON public.notifications FOR SELECT TO authenticated
  USING (public.is_restaurant_member(restaurant_id));

CREATE POLICY "Restaurant members can manage notifications"
  ON public.notifications FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff', 'waiter']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff', 'waiter']));

-- 11. INVENTORY
CREATE POLICY "Kitchen and management can view inventory"
  ON public.inventory FOR SELECT TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin', 'kitchen_staff']));

CREATE POLICY "Owners and admins can manage inventory"
  ON public.inventory FOR ALL TO authenticated
  USING (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_restaurant_role(restaurant_id, ARRAY['owner', 'admin']));

-- 12. SECURE CUSTOMER ORDER CREATION RPC (Server-Verified Prices & Totals)
CREATE OR REPLACE FUNCTION public.place_customer_order(
  p_restaurant_id UUID,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT DEFAULT '',
  p_type public.order_type DEFAULT 'dine_in',
  p_table_number TEXT DEFAULT NULL,
  p_pickup_instructions TEXT DEFAULT '',
  p_payment_method public.payment_method DEFAULT 'upi',
  p_kitchen_notes TEXT DEFAULT '',
  p_promo_code TEXT DEFAULT '',
  p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rest public.restaurants%ROWTYPE;
  v_order_id UUID;
  v_order_code TEXT;
  v_tracking_token UUID;
  v_customer_id UUID;
  v_table_id UUID;
  v_subtotal NUMERIC(10,2) := 0.00;
  v_tax NUMERIC(10,2) := 0.00;
  v_service_fee NUMERIC(10,2) := 0.00;
  v_discount NUMERIC(10,2) := 0.00;
  v_total NUMERIC(10,2) := 0.00;
  v_item JSONB;
  v_menu public.menu_items%ROWTYPE;
  v_addon JSONB;
  v_addons_price NUMERIC(10,2);
  v_unit_price NUMERIC(10,2);
  v_qty INTEGER;
  v_initial_status public.order_status;
  v_pay_status public.payment_status;
  v_timeline JSONB;
BEGIN
  SELECT * INTO v_rest FROM public.restaurants WHERE id = p_restaurant_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant storefront not found or inactive';
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  -- Compute server-verified subtotal from menu_items catalog
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_menu
    FROM public.menu_items
    WHERE id = (v_item->>'menu_item_id')::UUID
      AND restaurant_id = p_restaurant_id
      AND is_available = TRUE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'One or more ordered items are unavailable for this restaurant';
    END IF;

    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::INTEGER, 1));
    v_addons_price := 0.00;
    IF jsonb_typeof(v_item->'addons') = 'array' THEN
      FOR v_addon IN SELECT * FROM jsonb_array_elements(v_item->'addons')
      LOOP
        v_addons_price := v_addons_price + GREATEST(0, COALESCE((v_addon->>'price')::NUMERIC, 0));
      END LOOP;
    END IF;

    v_unit_price := v_menu.price + v_addons_price;
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  END LOOP;

  v_tax := ROUND((v_subtotal * v_rest.tax_percentage) / 100.0, 2);
  IF p_type = 'dine_in' THEN
    v_service_fee := ROUND((v_subtotal * v_rest.service_charge_percentage) / 100.0, 2);
  END IF;

  IF upper(trim(COALESCE(p_promo_code, ''))) = 'AURA10' THEN
    v_discount := ROUND(v_subtotal * 0.10, 2);
  ELSIF upper(trim(COALESCE(p_promo_code, ''))) = 'VIP5' THEN
    v_discount := LEAST(v_subtotal, 5.00);
  END IF;

  v_total := GREATEST(0.00, v_subtotal + v_tax + v_service_fee - v_discount);
  v_order_code := 'ORD-' || floor(1000 + random() * 9000)::INT::TEXT;
  v_initial_status := CASE WHEN v_rest.auto_accept_orders THEN 'accepted' ELSE 'pending' END;
  v_pay_status := CASE WHEN p_payment_method = 'cash' THEN 'pending' ELSE 'paid' END;

  v_timeline := jsonb_build_array(
    jsonb_build_object(
      'status', 'pending',
      'label', CASE WHEN p_type = 'dine_in' THEN 'Order Placed via Table #' || COALESCE(p_table_number, '03') ELSE 'Takeaway Order Placed' END,
      'timestamp', NOW(),
      'actor', 'Customer Ordering App'
    )
  );

  IF v_initial_status = 'accepted' THEN
    v_timeline := v_timeline || jsonb_build_array(
      jsonb_build_object('status', 'accepted', 'label', 'Auto-Accepted & Ticketed to Kitchen', 'timestamp', NOW(), 'actor', 'RestaurantOS')
    );
  END IF;

  IF p_type = 'dine_in' AND p_table_number IS NOT NULL THEN
    SELECT id INTO v_table_id FROM public.restaurant_tables WHERE restaurant_id = p_restaurant_id AND table_number = p_table_number LIMIT 1;
  END IF;

  INSERT INTO public.customers (restaurant_id, profile_id, name, phone, email, total_orders, total_spend, last_order_code, last_order_at, last_order_amount)
  VALUES (p_restaurant_id, auth.uid(), p_customer_name, p_customer_phone, COALESCE(p_customer_email, ''), 1, v_total, v_order_code, NOW(), v_total)
  ON CONFLICT (restaurant_id, phone) DO UPDATE SET
    total_orders = public.customers.total_orders + 1,
    total_spend = public.customers.total_spend + v_total,
    last_order_code = v_order_code,
    last_order_at = NOW(),
    last_order_amount = v_total
  RETURNING id INTO v_customer_id;

  INSERT INTO public.orders (
    order_code, restaurant_id, customer_id, customer_user_id, customer_name, customer_phone, customer_email,
    type, table_id, table_number, pickup_instructions, order_status, subtotal, tax, service_fee, discount, promo_code, total,
    payment_method, payment_status, estimated_prep_minutes, kitchen_notes, timeline,
    accepted_at
  )
  VALUES (
    v_order_code, p_restaurant_id, v_customer_id, auth.uid(), p_customer_name, p_customer_phone, COALESCE(p_customer_email, ''),
    p_type, v_table_id, CASE WHEN p_type = 'dine_in' THEN p_table_number ELSE NULL END, COALESCE(p_pickup_instructions, ''),
    v_initial_status, v_subtotal, v_tax, v_service_fee, v_discount, upper(trim(COALESCE(p_promo_code, ''))), v_total,
    p_payment_method, v_pay_status, GREATEST(12, LEAST(28, 10 + jsonb_array_length(p_items) * 3)),
    COALESCE(p_kitchen_notes, ''), v_timeline,
    CASE WHEN v_initial_status = 'accepted' THEN NOW() ELSE NULL END
  )
  RETURNING id, tracking_token INTO v_order_id, v_tracking_token;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_menu FROM public.menu_items WHERE id = (v_item->>'menu_item_id')::UUID;
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::INTEGER, 1));
    v_addons_price := 0.00;
    IF jsonb_typeof(v_item->'addons') = 'array' THEN
      FOR v_addon IN SELECT * FROM jsonb_array_elements(v_item->'addons')
      LOOP
        v_addons_price := v_addons_price + GREATEST(0, COALESCE((v_addon->>'price')::NUMERIC, 0));
      END LOOP;
    END IF;

    INSERT INTO public.order_items (restaurant_id, order_id, menu_item_id, item_name, item_price, quantity, special_instructions, addons)
    VALUES (
      p_restaurant_id, v_order_id, v_menu.id, v_menu.name, v_menu.price + v_addons_price, v_qty,
      COALESCE(v_item->>'special_instructions', ''), COALESCE(v_item->'addons', '[]'::jsonb)
    );
  END LOOP;

  IF v_table_id IS NOT NULL THEN
    UPDATE public.restaurant_tables SET status = 'occupied', current_order_id = v_order_id WHERE id = v_table_id;
  END IF;

  INSERT INTO public.payments (payment_code, restaurant_id, order_id, customer_name, amount, method, channel, status, fee)
  VALUES (
    'TXN-' || floor(1000 + random() * 9000)::INT::TEXT,
    p_restaurant_id, v_order_id, p_customer_name, v_total,
    p_payment_method::text,
    CASE WHEN p_type = 'dine_in' THEN 'Table QR Order' ELSE 'Takeaway Web Order' END,
    v_pay_status,
    CASE WHEN p_payment_method = 'card' THEN ROUND(v_total * 0.029, 2) ELSE 0.00 END
  );

  INSERT INTO public.notifications (restaurant_id, type, title, message)
  VALUES (
    p_restaurant_id,
    'order_placed',
    'New Order Received',
    'Order #' || v_order_code || ' from ' || p_customer_name || ' ($' || v_total::text || ')'
  );

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_code', v_order_code,
    'tracking_token', v_tracking_token,
    'order_status', v_initial_status,
    'payment_status', v_pay_status,
    'subtotal', v_subtotal,
    'tax', v_tax,
    'service_fee', v_service_fee,
    'discount', v_discount,
    'total', v_total,
    'created_at', NOW()
  );
END;
$$;

-- 13. SECURE GUEST ORDER TRACKING LOOKUP RPC (Requires Order Code + Tracking Token)
CREATE OR REPLACE FUNCTION public.get_public_order_tracking(
  p_order_code TEXT,
  p_tracking_token UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_items JSONB;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE order_code = p_order_code
    AND tracking_token = p_tracking_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', oi.menu_item_id,
        'name', oi.item_name,
        'price', oi.item_price,
        'quantity', oi.quantity,
        'specialInstructions', oi.special_instructions,
        'addons', oi.addons
      )
    ),
    '[]'::jsonb
  ) INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  RETURN jsonb_build_object(
    'id', v_order.order_code,
    'dbId', v_order.id,
    'restaurantId', v_order.restaurant_id,
    'customerName', v_order.customer_name,
    'type', replace(v_order.type::text, '_', '-'),
    'tableNumber', v_order.table_number,
    'orderStatus', v_order.order_status,
    'paymentMethod', v_order.payment_method,
    'paymentStatus', v_order.payment_status,
    'subtotal', v_order.subtotal,
    'tax', v_order.tax,
    'serviceFee', v_order.service_fee,
    'discount', v_order.discount,
    'promoCode', v_order.promo_code,
    'total', v_order.total,
    'estimatedPrepMinutes', v_order.estimated_prep_minutes,
    'timeline', v_order.timeline,
    'createdAt', v_order.created_at,
    'items', v_items
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.place_customer_order TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_order_tracking TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.onboard_new_restaurant TO authenticated;

-- 14. SUPABASE REALTIME PUBLICATION
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.orders; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.restaurant_tables; EXCEPTION WHEN duplicate_object THEN NULL; END;
  END IF;
END $$;
