DO $$
DECLARE fn text;
BEGIN
  SELECT pg_get_functiondef('public.apply_bulk_product_discount(text,numeric,text[])'::regprocedure) INTO fn;
  IF strpos(fn, 'p.category <> ''NÉRA x OhLaLa''') = 0 THEN RAISE EXCEPTION 'Expected bulk discount category rule not found'; END IF;
  fn := replace(fn, 'p.category <> ''NÉRA x OhLaLa''', 'p.category <> ''NÉRA x OhLaLa'' AND p.name NOT ILIKE ''%NÉRA Set%''');
  EXECUTE fn;
  SELECT pg_get_functiondef('public.get_active_bulk_product_discounts()'::regprocedure) INTO fn;
  IF strpos(fn, 'p.category <> ''NÉRA x OhLaLa''') = 0 THEN RAISE EXCEPTION 'Expected active discount category rule not found'; END IF;
  fn := replace(fn, 'p.category <> ''NÉRA x OhLaLa''', 'p.category <> ''NÉRA x OhLaLa'' AND p.name NOT ILIKE ''%NÉRA Set%''');
  EXECUTE fn;
END $$;