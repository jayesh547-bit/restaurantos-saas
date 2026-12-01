-- =====================================================================
-- RestaurantOS Demo Storefront & Tenant Seed Script
-- Run AFTER 0001_initial_schema.sql, 0002_rls_and_security.sql, 0003_storage_buckets.sql
-- Safe & idempotent for seeding the default "aura-dining" storefront.
-- =====================================================================

DO $$
DECLARE
  v_rest_id UUID;
  v_cat_starters UUID;
  v_cat_pizzas UUID;
  v_cat_mains UUID;
  v_cat_pastas UUID;
  v_cat_desserts UUID;
  v_cat_beverages UUID;
BEGIN
  INSERT INTO public.restaurants (
    name, slug, tagline, description, cuisine, currency, currency_symbol,
    tax_percentage, service_charge_percentage, address, phone, email, wifi_name, is_active
  )
  VALUES (
    'AURA Dining & Lounge',
    'aura-dining',
    'Modern Gastronomy & Wood-Fired Culinary Craft',
    'Artisanal 48-hour fermented sourdough pizzas, dry-aged wagyu cuts, handcrafted pastas, and botanical zero-proof pairings crafted tableside.',
    'Modern European • Artisanal Grill',
    'USD', '$', 5.00, 5.00,
    '450 Grand Culinary Ave, Suite 100, San Francisco',
    '+1 (555) 880-9210',
    'concierge@auradining.com',
    'AURA_GUEST_5G',
    TRUE
  )
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_rest_id;

  INSERT INTO public.categories (restaurant_id, slug, name, sort_order) VALUES
    (v_rest_id, 'starters', 'Artisan Starters', 1),
    (v_rest_id, 'pizzas', 'Wood-Fired Pizzas', 2),
    (v_rest_id, 'mains', 'Signature Mains', 3),
    (v_rest_id, 'pastas', 'Handcrafted Pastas', 4),
    (v_rest_id, 'desserts', 'Patisserie & Desserts', 5),
    (v_rest_id, 'beverages', 'Botanical Mocktails', 6)
  ON CONFLICT (restaurant_id, slug) DO NOTHING;

  SELECT id INTO v_cat_starters FROM public.categories WHERE restaurant_id = v_rest_id AND slug = 'starters';
  SELECT id INTO v_cat_pizzas FROM public.categories WHERE restaurant_id = v_rest_id AND slug = 'pizzas';
  SELECT id INTO v_cat_mains FROM public.categories WHERE restaurant_id = v_rest_id AND slug = 'mains';
  SELECT id INTO v_cat_pastas FROM public.categories WHERE restaurant_id = v_rest_id AND slug = 'pastas';
  SELECT id INTO v_cat_desserts FROM public.categories WHERE restaurant_id = v_rest_id AND slug = 'desserts';
  SELECT id INTO v_cat_beverages FROM public.categories WHERE restaurant_id = v_rest_id AND slug = 'beverages';

  IF NOT EXISTS (SELECT 1 FROM public.menu_items WHERE restaurant_id = v_rest_id) THEN
    INSERT INTO public.menu_items (restaurant_id, category_id, category_slug, name, description, price, cost_price, image_url, dietary, preparation_time_minutes, is_featured, is_bestseller, stock_remaining)
    VALUES
      (v_rest_id, v_cat_starters, 'starters', 'Truffle & Wild Mushroom Arancini', 'Crispy saffron risotto spheres stuffed with Black Périgord truffle & aged parmigiano.', 14.50, 4.20, 'https://images.unsplash.com/photo-1541529086526-db283c563270?auto=format&fit=crop&w=800&q=80', 'veg', 12, TRUE, TRUE, 35),
      (v_rest_id, v_cat_pizzas, 'pizzas', 'Diavola 48h Fermented Sourdough Pizza', 'San Marzano D.O.P., spicy Calabrian soppressata, aged fior di latte, wildflower hot honey.', 21.00, 5.80, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80', 'non_veg', 15, TRUE, TRUE, 40),
      (v_rest_id, v_cat_mains, 'mains', 'Prime Wagyu Ribeye M9+ (250g)', 'Char-grilled dry-aged Wagyu ribeye finished with bone marrow jus & roasted garlic.', 48.00, 21.00, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80', 'non_veg', 22, TRUE, TRUE, 18),
      (v_rest_id, v_cat_pastas, 'pastas', 'Burgundy Braised Short Rib Tagliatelle', 'Hand-cut bronze-die tagliatelle tossed in 12-hour Pinot Noir braised ragu & herb gremolata.', 26.00, 7.90, 'https://images.unsplash.com/photo-1621996346565-e3d5d519909c?auto=format&fit=crop&w=800&q=80', 'non_veg', 18, TRUE, TRUE, 28),
      (v_rest_id, v_cat_desserts, 'desserts', 'Dark Chocolate & Hazelnut Fondant', 'Warm molten 72% Valrhona chocolate cake served with Piedmont hazelnut gelato.', 15.00, 3.90, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80', 'veg', 12, FALSE, TRUE, 20),
      (v_rest_id, v_cat_beverages, 'beverages', 'Smoked Hibiscus & Rosemary Botanist Mocktail', 'House-steeped organic hibiscus, pink grapefruit, torched rosemary sprig & sparkling tonic.', 9.50, 1.80, 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80', 'vegan', 5, FALSE, FALSE, 60);
  END IF;

  INSERT INTO public.restaurant_tables (restaurant_id, table_number, capacity, zone) VALUES
    (v_rest_id, '01', 2, 'Main Dining'),
    (v_rest_id, '02', 4, 'Main Dining'),
    (v_rest_id, '03', 4, 'Window Bay'),
    (v_rest_id, '04', 2, 'Window Bay'),
    (v_rest_id, '05', 6, 'Terrace Garden'),
    (v_rest_id, '06', 6, 'Terrace Garden')
  ON CONFLICT (restaurant_id, table_number) DO NOTHING;

  INSERT INTO public.inventory (restaurant_id, sku, ingredient_name, category, unit, current_stock, min_threshold, unit_cost, supplier_name) VALUES
    (v_rest_id, 'ING-WAGYU-M9', 'Wagyu Ribeye M9+ Subprimal', 'Proteins', 'kg', 14.50, 5.00, 82.00, 'Hokkaido Prime Imports'),
    (v_rest_id, 'ING-TRUFFLE-BLK', 'Black Winter Truffle', 'Specialty', 'g', 320.00, 100.00, 2.40, 'Perigord Farms'),
    (v_rest_id, 'ING-FLOUR-00', '00 Caputo Sourdough Flour', 'Dry Goods', 'kg', 42.00, 10.00, 3.10, 'Napoli Millers'),
    (v_rest_id, 'ING-HIBISCUS', 'Organic Dried Hibiscus Petals', 'Beverage', 'kg', 4.20, 1.50, 18.50, 'Botanica Supply')
  ON CONFLICT (restaurant_id, sku) DO NOTHING;
END $$;

-- =====================================================================
-- Optional: Assign your existing Auth user as Owner of AURA Dining:
-- Replace 'owner@your-email.com' below after signing up in Supabase Auth.
-- =====================================================================
/*
INSERT INTO public.restaurant_members (restaurant_id, user_id, role)
SELECT r.id, u.id, 'owner'
FROM public.restaurants r
CROSS JOIN auth.users u
WHERE r.slug = 'aura-dining' AND u.email = 'owner@your-email.com'
ON CONFLICT (restaurant_id, user_id) DO UPDATE SET role = 'owner';

UPDATE public.profiles p
SET default_restaurant_id = r.id, role = 'owner'
FROM public.restaurants r, auth.users u
WHERE p.id = u.id AND r.slug = 'aura-dining' AND u.email = 'owner@your-email.com';
*/
