import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { FileDown, CheckCircle2, Trash2 } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { fetchPartnerSaleLines, splitTotals, unpaidLines, type PartnerSaleLine } from "@/lib/partner-payouts";
import { todayLocalStr } from "@/lib/timezone";
import { fetchAllRows } from "@/lib/fetch-all-rows";

export const PARTNER_CATEGORY = "NÉRA x OhLaLa";
export const OUR_SHARE = 0.4;

interface Payout {
  id: string;
  period_start: string;
  period_end: string;
  total_sales: number;
  our_share: number;
  partner_share: number;
  paid_at: string;
  sale_lines: PartnerSaleLine[] | null;
}
const money = (n: number) => `$${Number(n).toFixed(2)}`;
const paidDate = (d: string) => new Date(d).toLocaleDateString("en-US", { timeZone: "America/Los_Angeles" });

export function PartnerSalesTab({ locationId, partnerName }: { locationId: string; partnerName: string }) {
  const [start, setStart] = useState(() => todayLocalStr().slice(0, 8) + "01");
  const [end, setEnd] = useState(todayLocalStr);
  const queryClient = useQueryClient();
  const salesQuery = useQuery({ queryKey: ["partner-sale-lines", locationId], queryFn: () => fetchPartnerSaleLines(locationId) });
  const payoutsQuery = useQuery({
    queryKey: ["partner-payouts", locationId],
    queryFn: async () => {
      const { data } = await fetchAllRows<any>((from, to) => supabase.from("partner_payouts")
        .select("id, period_start, period_end, total_sales, our_share, partner_share, paid_at, sale_lines")
        .eq("location_id", locationId).order("paid_at", { ascending: false }).order("id").range(from, to));
      return data as Payout[];
    },
  });
  const allLines = salesQuery.data ?? [];
  const validDates = !!start && !!end && start <= end;
  const lines = useMemo(() => validDates ? allLines.filter((l) => l.date >= start && l.date <= end).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)) : [], [allLines, start, end, validDates]);
  const totals = splitTotals(lines);
  const selectedUnpaid = splitTotals(unpaidLines(lines));
  const owed = splitTotals(unpaidLines(allLines));
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["partner-sale-lines", locationId] }),
      queryClient.invalidateQueries({ queryKey: ["partner-payouts", locationId] }),
    ]);
  };
  const payment = useMutation({
    mutationFn: async ({ range, expectedSales }: { range: boolean; expectedSales: number }) => {
      const { error } = await supabase.rpc("mark_partner_sales_paid", {
        p_location_id: locationId, p_start: range ? start : null, p_end: range ? end : null, p_expected_sales: expectedSales,
      });
      if (error) throw error;
    },
    onSuccess: async (_, { range }) => {
      toast.success(range ? "Selected dates marked paid — other unpaid sales are unchanged" : "All unpaid sales marked paid");
      await refresh();
    },
    onError: async (e: any) => { toast.error(e.message ?? "Could not save payout"); await refresh(); },
  });
  const settle = (range: boolean) => {
    const amount = range ? selectedUnpaid : owed;
    const scope = range ? `for ${start} to ${end}` : "for all unpaid sales";
    if (!confirm(`Mark ${money(amount.theirs)} paid to ${partnerName} ${scope}?${range ? " Sales outside these dates will stay unpaid." : ""} This records a payment; it does not transfer money.`)) return;
    payment.mutate({ range, expectedSales: amount.sales });
  };
  const removal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("partner_payouts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => { toast.success("Payment removed — its sales are unpaid again"); await refresh(); },
    onError: (e: any) => toast.error(e.message ?? "Could not remove payout"),
  });

  const downloadPdf = (payout?: Payout) => {
    const reportLines = payout ? (payout.sale_lines ?? allLines.filter((l) => l.payout_id === payout.id)) : lines;
    const reportTotals = payout ? { sales: Number(payout.total_sales), ours: Number(payout.our_share), theirs: Number(payout.partner_share), qty: reportLines.reduce((s, l) => s + l.qty, 0) } : totals;
    const from = payout?.period_start ?? start;
    const to = payout?.period_end ?? end;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`NÉRA x ${partnerName} — Sales Report`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Period: ${from} to ${to}`, 14, 26);
    doc.text(payout ? `PAID: ${money(reportTotals.theirs)} on ${paidDate(payout.paid_at)}` : `Unpaid in these dates: ${money(selectedUnpaid.theirs)}`, 14, 33);
    autoTable(doc, {
      startY: 39,
      head: [["Date", "Invoice", "Customer", "Product", "SKU", "Qty", "Price", "Total", "Payment"]],
      body: reportLines.map((l) => [l.date, l.invoice, l.customer, l.product, l.sku, String(l.qty), money(l.unit), money(l.total), payout || l.payout_id ? "PAID" : "Unpaid"]),
      foot: [["", "", "", "", "Total", String(reportTotals.qty), "", money(reportTotals.sales), ""]],
      styles: { fontSize: 8 }, headStyles: { fillColor: [40, 40, 40] }, footStyles: { fillColor: [240, 240, 240], textColor: 20 },
    });
    const y = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(11);
    doc.text(`Total sales: ${money(reportTotals.sales)}`, 14, y);
    doc.text(`NÉRA share (40%): ${money(reportTotals.ours)}`, 14, y + 7);
    doc.text(`${partnerName} share (60%): ${money(reportTotals.theirs)}${payout ? " — PAID" : ""}`, 14, y + 14);
    doc.save(`${partnerName}-${payout ? "paid" : "report"}-${from}-to-${to}.pdf`);
  };
  const unavailable = salesQuery.isPending || salesQuery.isError || payment.isPending || removal.isPending;

  return (
    <div className="space-y-3">
      {salesQuery.isError && <p role="alert" className="text-sm text-destructive">Could not load partner sales. <Button variant="outline" size="sm" onClick={() => salesQuery.refetch()}>Retry sales</Button></p>}
      <Card className="border-primary/40">
        <CardContent className="p-4 space-y-3">
          <div>
            <div className="text-xs text-muted-foreground">Owed to {partnerName} now · all unpaid sales</div>
            <div className="text-2xl font-semibold text-primary">{salesQuery.isPending ? "Loading…" : money(owed.theirs)}</div>
            <div className="text-xs text-muted-foreground">{owed.qty} units sold · {money(owed.sales)} sales · NÉRA {money(owed.ours)}</div>
          </div>
          <Button size="sm" onClick={() => settle(false)} disabled={unavailable || owed.sales <= 0}>
            <CheckCircle2 className="h-4 w-4 mr-1" /> Mark all unpaid sales paid
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div><Label htmlFor="partner-sales-from" className="text-xs">From</Label><Input id="partner-sales-from" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></div>
            <div><Label htmlFor="partner-sales-to" className="text-xs">To</Label><Input id="partner-sales-to" type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
          </div>
          {!validDates && <p role="alert" className="text-sm text-destructive">Choose a From date on or before the To date.</p>}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-muted p-2"><div className="text-xs text-muted-foreground">Sales</div><div className="font-semibold">{money(totals.sales)}</div></div>
            <div className="rounded-md bg-muted p-2"><div className="text-xs text-muted-foreground">NÉRA (40%)</div><div className="font-semibold">{money(totals.ours)}</div></div>
            <div className="rounded-md bg-primary/10 p-2"><div className="text-xs text-muted-foreground">Unpaid (60%)</div><div className="font-semibold text-primary">{money(selectedUnpaid.theirs)}</div></div>
          </div>
          <p className="text-xs text-muted-foreground">Only unpaid sales within these dates will be marked paid. Other dates stay owed; already-paid sales are excluded.</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => settle(true)} disabled={unavailable || !validDates || selectedUnpaid.sales <= 0}><CheckCircle2 className="h-4 w-4 mr-1" /> Mark selected dates paid</Button>
            <Button size="sm" variant="outline" onClick={() => downloadPdf()} disabled={!lines.length || unavailable}><FileDown className="h-4 w-4 mr-1" /> Download PDF report</Button>
          </div>
        </CardContent>
      </Card>
      <Card><CardContent className="p-0 divide-y">
        {salesQuery.isPending ? <p className="p-4 text-sm text-muted-foreground">Loading…</p> : !lines.length ? <p className="p-4 text-sm text-muted-foreground">No {PARTNER_CATEGORY} sales in this period.</p> : lines.map((l) => (
          <div key={l.id} className="p-3 flex justify-between gap-2 text-sm">
            <div className="min-w-0"><div className="font-medium break-words">{l.product}</div><div className="text-xs text-muted-foreground">{l.sku} · {l.date} · {l.invoice} {l.customer && `· ${l.customer}`}</div></div>
            <div className="text-right shrink-0"><div className="font-medium">{money(l.total)}</div><div className="text-xs text-muted-foreground">{l.qty} × {money(l.unit)}</div><div className="text-xs text-primary">{l.payout_id ? "PAID" : "Unpaid"}</div></div>
          </div>
        ))}
      </CardContent></Card>
      <Card><CardContent className="p-4">
        <h3 className="font-semibold text-sm mb-2">Payment history</h3>
        {payoutsQuery.isError ? <p role="alert">Could not load payment history.</p> : payoutsQuery.isPending ? <p className="text-sm text-muted-foreground">Loading payments…</p> : !payoutsQuery.data?.length ? <p className="text-sm text-muted-foreground">No payouts recorded yet.</p> : <div className="divide-y">{payoutsQuery.data.map((p) => (
          <div key={p.id} className="py-2 flex flex-wrap items-center justify-between text-sm gap-2">
            <div><div>{p.period_start} → {p.period_end}</div><div className="text-xs text-muted-foreground">Sales {money(p.total_sales)} · PAID {paidDate(p.paid_at)}</div></div>
            <div className="flex items-center gap-2"><span className="font-semibold">{money(p.partner_share)}</span><Button size="sm" variant="outline" onClick={() => downloadPdf(p)} disabled={unavailable}><FileDown className="h-4 w-4 mr-1" /> Paid PDF</Button><Button size="icon" variant="ghost" disabled={payment.isPending || removal.isPending} onClick={() => { if (confirm("Remove this payout record? Its sales will be unpaid again.")) removal.mutate(p.id); }} aria-label="Remove payout"><Trash2 className="h-4 w-4" /></Button></div>
          </div>
        ))}</div>}
      </CardContent></Card>
    </div>
  );
}
