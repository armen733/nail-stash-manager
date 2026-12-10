CREATE TABLE public.ambassadors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  email text,
  instagram text,
  address text,
  status text NOT NULL DEFAULT 'active',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.ambassador_shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ambassador_id uuid NOT NULL REFERENCES public.ambassadors(id) ON DELETE CASCADE,
  ship_to_address text,
  notes text,
  total_cost numeric NOT NULL DEFAULT 0,
  total_retail numeric NOT NULL DEFAULT 0,
  tracking_number text,
  shipping_label_url text,
  label_cost numeric,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ambassador_shipments_ambassador_idx ON public.ambassador_shipments (ambassador_id, created_at DESC);
CREATE TABLE public.ambassador_shipment_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES public.ambassador_shipments(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_cost numeric NOT NULL DEFAULT 0,
  unit_retail numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ambassador_shipment_items_shipment_idx ON public.ambassador_shipment_items (shipment_id);
CREATE INDEX ambassador_shipment_items_product_idx ON public.ambassador_shipment_items (product_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ambassadors, public.ambassador_shipments, public.ambassador_shipment_items TO authenticated;
GRANT ALL ON public.ambassadors, public.ambassador_shipments, public.ambassador_shipment_items TO service_role;
ALTER TABLE public.ambassadors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ambassador_shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ambassador_shipment_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages ambassadors" ON public.ambassadors FOR ALL TO authenticated USING ((select public.is_manager())) WITH CHECK ((select public.is_manager()));
CREATE POLICY "Owner manages ambassador shipments" ON public.ambassador_shipments FOR ALL TO authenticated USING ((select public.is_manager())) WITH CHECK ((select public.is_manager()));
CREATE POLICY "Owner manages ambassador shipment items" ON public.ambassador_shipment_items FOR ALL TO authenticated USING ((select public.is_manager())) WITH CHECK ((select public.is_manager()));

CREATE TRIGGER update_ambassadors_updated_at BEFORE UPDATE ON public.ambassadors FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE OR REPLACE FUNCTION public.create_ambassador_shipment(p_ambassador_id uuid, p_items jsonb, p_notes text DEFAULT NULL, p_ship_to text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_id uuid;
  v_loc uuid;
  v_item jsonb;
  v_pid uuid;
  v_qty integer;
  v_cost numeric;
  v_retail numeric;
BEGIN
  IF NOT public.is_manager() THEN RAISE EXCEPTION 'Only the Owner can send ambassador shipments'; END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'Choose at least one product'; END IF;
  SELECT id INTO v_loc FROM public.stock_locations WHERE is_default = true ORDER BY created_at LIMIT 1;

  INSERT INTO public.ambassador_shipments (ambassador_id, notes, ship_to_address, created_by)
  VALUES (p_ambassador_id, NULLIF(trim(p_notes), ''), NULLIF(trim(p_ship_to), ''), auth.uid())
  RETURNING id INTO v_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_pid := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty IS NULL OR v_qty <= 0 THEN RAISE EXCEPTION 'Quantity must be at least 1'; END IF;
    SELECT COALESCE(cost_usd, 0), COALESCE(price_usd, 0) INTO v_cost, v_retail FROM public.products WHERE id = v_pid;
    IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
    INSERT INTO public.ambassador_shipment_items (shipment_id, product_id, quantity, unit_cost, unit_retail)
    VALUES (v_id, v_pid, v_qty, v_cost, v_retail);
    IF v_loc IS NOT NULL THEN
      INSERT INTO public.stock_movements (product_id, movement_type, quantity, from_location_id, unit_cost, reason, reference_type, reference_id, created_by)
      VALUES (v_pid, 'adjustment', v_qty, v_loc, v_cost, 'Free items sent to ambassador', 'ambassador_shipment', v_id, auth.uid());
    ELSE
      UPDATE public.products SET stock_on_hand = COALESCE(stock_on_hand, 0) - v_qty WHERE id = v_pid;
    END IF;
  END LOOP;

  UPDATE public.ambassador_shipments s SET
    total_cost = (SELECT COALESCE(SUM(quantity * unit_cost), 0) FROM public.ambassador_shipment_items WHERE shipment_id = v_id),
    total_retail = (SELECT COALESCE(SUM(quantity * unit_retail), 0) FROM public.ambassador_shipment_items WHERE shipment_id = v_id)
  WHERE s.id = v_id;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_ambassador_shipment(uuid, jsonb, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_ambassador_shipment(uuid, jsonb, text, text) TO authenticated, service_role;