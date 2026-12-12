CREATE TABLE public.storefront_page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  user_id uuid,
  path text NOT NULL,
  referrer_host text,
  device_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX storefront_page_views_created_at_idx ON public.storefront_page_views (created_at DESC);
CREATE INDEX storefront_page_views_session_id_idx ON public.storefront_page_views (session_id);

GRANT SELECT ON public.storefront_page_views TO authenticated;
GRANT ALL ON public.storefront_page_views TO service_role;

ALTER TABLE public.storefront_page_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can view customer website visits"
ON public.storefront_page_views
FOR SELECT
TO authenticated
USING ((SELECT public.is_manager()));

DROP POLICY IF EXISTS "Users can view own carts" ON public.abandoned_carts;
CREATE POLICY "Users and Owner can view carts"
ON public.abandoned_carts
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_manager()));

DROP POLICY IF EXISTS "Users can insert own carts" ON public.abandoned_carts;
CREATE POLICY "Users and Owner can insert carts"
ON public.abandoned_carts
FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id OR (SELECT public.is_manager()));

DROP POLICY IF EXISTS "Users can update own carts" ON public.abandoned_carts;
CREATE POLICY "Users and Owner can update carts"
ON public.abandoned_carts
FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_manager()))
WITH CHECK ((SELECT auth.uid()) = user_id OR (SELECT public.is_manager()));

DROP POLICY IF EXISTS "Users can delete own carts" ON public.abandoned_carts;
CREATE POLICY "Users and Owner can delete carts"
ON public.abandoned_carts
FOR DELETE
TO authenticated
USING ((SELECT auth.uid()) = user_id OR (SELECT public.is_manager()));