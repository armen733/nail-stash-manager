ALTER TABLE public.partner_payouts ADD COLUMN IF NOT EXISTS sale_lines jsonb;
COMMENT ON COLUMN public.partner_payouts.sale_lines IS 'Snapshot of sale lines settled by this payment; NULL denotes legacy paid-at cutoff payments.';

CREATE OR REPLACE FUNCTION public.get_partner_sale_lines(p_location_id uuid)
RETURNS SETOF jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT jsonb_build_object('id', i.id, 'product_id', i.product_id, 'date', o.order_date, 'created_at', o.created_at, 'invoice', COALESCE(o.invoice_number, ''), 'customer', COALESCE(o.customer_name, ''), 'product', p.name, 'sku', p.sku, 'qty', i.quantity, 'unit', i.unit_price, 'total', COALESCE(i.line_total, i.unit_price * i.quantity), 'payout_id', paid.id)
 FROM public.order_items i JOIN public.orders o ON o.id = i.order_id JOIN public.products p ON p.id = i.product_id
 LEFT JOIN LATERAL (
   SELECT pay.id FROM public.partner_payouts pay WHERE pay.location_id = p_location_id AND
   ((pay.sale_lines IS NULL AND o.created_at <= pay.paid_at) OR
    (pay.sale_lines IS NOT NULL AND EXISTS (SELECT 1 FROM jsonb_array_elements(pay.sale_lines) line WHERE line->>'id' = i.id::text)))
   ORDER BY pay.paid_at, pay.id LIMIT 1
 ) paid ON true
 WHERE (SELECT public.is_manager()) AND EXISTS (SELECT 1 FROM public.stock_locations loc WHERE loc.id = p_location_id AND loc.type = 'partner')
 AND p.category = 'NÉRA x OhLaLa' AND o.status IN ('Draft', 'Confirmed', 'Shipped', 'Delivered', 'Paid') ORDER BY i.id;
$$;
REVOKE ALL ON FUNCTION public.get_partner_sale_lines(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_partner_sale_lines(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.mark_partner_sales_paid(p_location_id uuid, p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_expected_sales numeric DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE v_lines jsonb; v_total numeric; v_ours numeric; v_id uuid; v_start date; v_end date;
BEGIN
 IF NOT public.is_manager() THEN RAISE EXCEPTION 'Only the Owner can record partner payments'; END IF;
 IF (p_start IS NULL) <> (p_end IS NULL) OR p_start > p_end THEN RAISE EXCEPTION 'Choose a valid From and To date'; END IF;
 PERFORM id FROM public.stock_locations WHERE id = p_location_id AND type = 'partner' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Partner location not found'; END IF;
 SELECT jsonb_agg(line ORDER BY line->>'id'), sum((line->>'total')::numeric), min((line->>'date')::date), max((line->>'date')::date)
 INTO v_lines, v_total, v_start, v_end FROM public.get_partner_sale_lines(p_location_id) line
 WHERE line->>'payout_id' IS NULL AND (p_start IS NULL OR (line->>'date')::date BETWEEN p_start AND p_end);
 IF COALESCE(v_total, 0) <= 0 THEN RAISE EXCEPTION 'No unpaid sales in these dates'; END IF;
 IF p_expected_sales IS NULL OR round(p_expected_sales, 2) <> round(v_total, 2) THEN RAISE EXCEPTION 'Sales changed. Refresh and confirm the updated amount'; END IF;
 v_ours := round(v_total * 0.4, 2);
 INSERT INTO public.partner_payouts(location_id, period_start, period_end, total_sales, our_share, partner_share, paid_at, created_by, sale_lines)
 VALUES (p_location_id, COALESCE(p_start, v_start), COALESCE(p_end, v_end), v_total, v_ours, round(v_total - v_ours, 2), now(), auth.uid(), v_lines)
 RETURNING id INTO v_id;
 RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.mark_partner_sales_paid(uuid, date, date, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_partner_sales_paid(uuid, date, date, numeric) TO authenticated, service_role;