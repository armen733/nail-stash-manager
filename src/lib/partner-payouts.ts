import { supabase } from "@/integrations/supabase/client";

export interface PartnerSaleLine {
  id: string;
  product_id: string;
  date: string;
  created_at: string;
  invoice: string;
  customer: string;
  product: string;
  sku: string;
  qty: number;
  unit: number;
  total: number;
  payout_id: string | null;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Every partner sale line, each marked with the payout that settled it, if any. */
export async function fetchPartnerSaleLines(locationId: string): Promise<PartnerSaleLine[]> {
  const data = await readPartnerPages((from, to) =>
    supabase.rpc("get_partner_sale_lines", { p_location_id: locationId }).range(from, to),
  );
  return data.map((r) => ({ ...r, qty: Number(r.qty), unit: Number(r.unit), total: Number(r.total), payout_id: r.payout_id ?? null }));
}

/** Unpaid lines, optionally limited to order dates From–To inclusive. */
export function unpaidLines(lines: PartnerSaleLine[], start?: string, end?: string) {
  return lines.filter((l) => !l.payout_id && (!start || !end || (l.date >= start && l.date <= end)));
}

export function splitTotals(lines: PartnerSaleLine[], ourShare = 0.4) {
  const sales = cents(lines.reduce((s, l) => s + l.total, 0));
  const ours = cents(sales * ourShare);
  return { sales, ours, theirs: cents(sales - ours), qty: lines.reduce((s, l) => s + l.qty, 0) };
}

/** Advance by returned rows, not a presumed service response cap. */
export async function readPartnerPages(fetchPage: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: unknown }>) {
  const rows: any[] = [];
  for (;;) {
    const { data, error } = await fetchPage(rows.length, rows.length + 999);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
  }
}
