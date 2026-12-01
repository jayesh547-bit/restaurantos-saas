-- =====================================================================
-- Migration 0003: Supabase Storage Buckets & Tenant-Scoped Policies
-- Buckets: restaurant-logos, menu-images, restaurant-media
-- Path convention enforced by RLS: <restaurant_id>/<filename>
-- =====================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('restaurant-logos', 'restaurant-logos', TRUE, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('menu-images', 'menu-images', TRUE, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('restaurant-media', 'restaurant-media', TRUE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for published menu photos and restaurant branding assets
DROP POLICY IF EXISTS "Public read restaurant media buckets" ON storage.objects;
CREATE POLICY "Public read restaurant media buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('restaurant-logos', 'menu-images', 'restaurant-media'));

-- Tenant-isolated uploads: first path folder must match an authorized restaurant_id UUID
DROP POLICY IF EXISTS "Tenant owners and admins upload media" ON storage.objects;
CREATE POLICY "Tenant owners and admins upload media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('restaurant-logos', 'menu-images', 'restaurant-media')
    AND split_part(name, '/', 1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND public.has_restaurant_role(split_part(name, '/', 1)::uuid, ARRAY['owner', 'admin'])
  );

DROP POLICY IF EXISTS "Tenant owners and admins update media" ON storage.objects;
CREATE POLICY "Tenant owners and admins update media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('restaurant-logos', 'menu-images', 'restaurant-media')
    AND split_part(name, '/', 1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND public.has_restaurant_role(split_part(name, '/', 1)::uuid, ARRAY['owner', 'admin'])
  );

DROP POLICY IF EXISTS "Tenant owners and admins delete media" ON storage.objects;
CREATE POLICY "Tenant owners and admins delete media"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('restaurant-logos', 'menu-images', 'restaurant-media')
    AND split_part(name, '/', 1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND public.has_restaurant_role(split_part(name, '/', 1)::uuid, ARRAY['owner', 'admin'])
  );
