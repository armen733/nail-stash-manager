import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import neraBeautyLogo from "@/assets/nera-beauty-logo.png";
import { downloadCSV } from "@/lib/csv-export";
import { OUR_SHARE, PARTNER_CATEGORY } from "@/components/warehouse/PartnerSalesTab";
import { fetchPartnerSaleLines, unpaidLines, type PartnerSaleLine } from "@/lib/partner-payouts";
import { fetchAllRows } from "@/lib/fetch-all-rows";
import { partnerReportPdfFromDocument } from "@/lib/partner-report-pdf";
import {
  PAID_TAG_HTML,
  paidBannerHtml,
  paidNoteHtml,
  type PartnerPaidInfo,
} from "@/lib/partner-paid";

type SalesPeriod = {
  payoutId?: string;
  snapshot?: PartnerSaleLine[];
  current?: boolean;
  label: string;
  paid?: boolean;
  paidOn?: string;
  paidAmount?: number;
  totalSales?: number;
  ourShare?: number;
};
const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", year: "numeric" });
const moneyShort = (n: number) => `$${n.toFixed(2)}`;
const r2 = (n: number) => Math.round(n * 100) / 100;

export function PartnerExportMenu({ locationId, partnerName }: { locationId: string; partnerName: string }) {
  const [busy, setBusy] = useState(false);
  const slug = partnerName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const exportStock = async () => {
    setBusy(true);
    try {
      const [stockRes, soldRes] = await Promise.all([
        supabase
          .from("products")
          .select("id, name, sku, variant_name, bit_type, price_usd, stock_on_hand")
          .eq("category", PARTNER_CATEGORY)
          .order("name"),
        fetchPartnerSaleLines(locationId),
      ]);
      if (stockRes.error) throw stockRes.error;
      const sold = new Map<string, { qty: number; total: number }>();
      soldRes.forEach((s) => {
        const cur = sold.get(s.product_id) ?? { qty: 0, total: 0 };
        cur.qty += s.qty;
        cur.total += s.total;
        sold.set(s.product_id, cur);
      });
      const rows = (stockRes.data ?? []).map((p: any) => {
        const r = { product: p, quantity: Number(p.stock_on_hand ?? 0) };
        const s = sold.get(r.product.id) ?? { qty: 0, total: 0 };
        return {
          sku: r.product.sku,
          product: r.product.name,
          type: r.product.variant_name ?? r.product.bit_type ?? "",
          price: Number(r.product.price_usd).toFixed(2),
          on_hand: r.quantity,
          units_sold: s.qty,
          total_sales: r2(s.total).toFixed(2),
          nera_share_40: r2(s.total * OUR_SHARE).toFixed(2),
          [`${partnerName}_share_60`]: r2(s.total - s.total * OUR_SHARE).toFixed(2),
        };
      });
      if (rows.length === 0) throw new Error("No products to export yet");
      downloadCSV(rows, `${slug}-products`);
      toast.success(`Exported ${rows.length} products`);
    } catch (e: any) {
      toast.error(e?.message ?? "Export failed");
    } finally {
      setBusy(false);
    }
  };

  const [pickerOpen, setPickerOpen] = useState(false);
  const [periods, setPeriods] = useState<SalesPeriod[]>([]);
  const openPicker = async () => {
    setPickerOpen(true);
    try {
    const { data } = await fetchAllRows<any>((from, to) => supabase
      .from("partner_payouts")
      .select("id, period_start, period_end, sale_lines, paid_at, partner_share, total_sales, our_share")
      .eq("location_id", locationId)
      .order("paid_at", { ascending: true }).order("id").range(from, to));
    const list: SalesPeriod[] = [];
    (data ?? []).forEach((p: any, i: number) => {
      list.push({
        payoutId: p.id,
        snapshot: p.sale_lines ?? undefined,
        label: `Payment #${i + 1} — ${p.period_start} to ${p.period_end} — paid ${fmtDate(p.paid_at)} (${moneyShort(Number(p.partner_share))})`,
        paid: true,
        paidOn: p.paid_at,
        paidAmount: Number(p.partner_share),
        totalSales: Number(p.total_sales),
        ourShare: Number(p.our_share),
      });
    });
    list.reverse();
    list.unshift({ current: true, label: "Current — all unpaid sales" });
    list.push({ label: "All time (every sale)" });
    setPeriods(list);
    } catch (e: any) { setPickerOpen(false); toast.error(e.message ?? "Could not load payment periods"); }
  };

  const printSheet = async (withSales: boolean, period?: SalesPeriod) => {
    setPickerOpen(false);
    const w = window.open("", "_blank");
    if (!w) { toast.error("Allow pop-ups to print"); return; }
    setBusy(true);
    try {
      const loadReportSales = async () => {
        if (!withSales) return [];
        const all = period?.snapshot ?? await fetchPartnerSaleLines(locationId);
        const selected = period?.snapshot ? all : period?.payoutId ? all.filter((l) => l.payout_id === period.payoutId) : (!period || period.current) ? unpaidLines(all) : all;
        return selected.map((l) => ({ product_id: l.product_id, quantity: l.qty, line_total: l.total }));
      };
      const [pRes, sRes, cRes] = await Promise.all([
        supabase
          .from("products")
          .select("id, name, sku, variant_name, bit_type, price_usd, stock_on_hand, product_images(image_url, display_order)")
          .eq("category", PARTNER_CATEGORY)
          .order("name"),
        loadReportSales(),
        supabase.from("company_settings").select("company_name, logo_url, contact_phone, contact_email").maybeSingle(),
      ]);
      if (pRes.error) throw pRes.error;

      const company: any = cRes.data ?? {};
      const logo = company.logo_url || new URL(neraBeautyLogo, window.location.origin).href;
      const email = company.contact_email || "info@nerabeautyus.com";
      const phones = company.contact_phone || "";
      const sold = new Map<string, { qty: number; total: number }>();
      sRes.forEach((s: any) => {
        const c = sold.get(s.product_id) ?? { qty: 0, total: 0 };
        c.qty += s.quantity; c.total += Number(s.line_total ?? 0);
        sold.set(s.product_id, c);
      });
      const esc = (t: any) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] ?? c));
      const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      const THEIR_SHARE = 1 - OUR_SHARE;
      const pct = (n: number) => `${Math.round(n * 100)}%`;
      let tUnits = 0, tValue = 0, tSold = 0, tSales = 0;
      const body = ((pRes.data ?? []) as any[]).map((p) => {
        const img = [...(p.product_images ?? [])].sort((a: any, b: any) => a.display_order - b.display_order)[0]?.image_url;
        const qty = Number(p.stock_on_hand ?? 0);
        const price = Number(p.price_usd ?? 0);
        const s = sold.get(p.id) ?? { qty: 0, total: 0 };
        tUnits += qty; tValue += qty * price; tSold += s.qty; tSales += s.total;
        const split = withSales
          ? `<td class="n">${s.qty}</td><td class="n">${money(s.total)}</td><td class="n">${money(s.total * OUR_SHARE)}</td><td class="n">${money(s.total * THEIR_SHARE)}</td>`
          : `<td class="n">${money(qty * price * OUR_SHARE)}</td><td class="n">${money(qty * price * THEIR_SHARE)}</td>`;
        return `<tr><td>${img ? `<img src="${esc(img)}">` : ""}</td><td>${esc(p.name)}</td><td>${esc(p.sku)}</td><td>${esc(p.variant_name ?? p.bit_type ?? "")}</td><td class="n">${money(price)}</td><td class="n">${qty}</td><td class="n">${money(qty * price)}</td>${split}</tr>`;
      }).join("");
      const head = `<th></th><th>Product</th><th>SKU</th><th>Type</th><th class="n">Price</th><th class="n">In stock</th><th class="n">Stock value</th>${
        withSales
          ? `<th class="n">Sold</th><th class="n">Sales</th><th class="n">NÉRA ${pct(OUR_SHARE)}</th><th class="n">${esc(partnerName)} ${pct(THEIR_SHARE)}</th>`
          : `<th class="n">NÉRA ${pct(OUR_SHARE)}</th><th class="n">${esc(partnerName)} ${pct(THEIR_SHARE)}</th>`
      }`;
      const foot = `<td></td><td colspan="4"><b>Total</b></td><td class="n"><b>${tUnits}</b></td><td class="n"><b>${money(tValue)}</b></td>${
        withSales
          ? `<td class="n"><b>${tSold}</b></td><td class="n"><b>${money(tSales)}</b></td><td class="n"><b>${money(tSales * OUR_SHARE)}</b></td><td class="n"><b>${money(tSales * THEIR_SHARE)}</b></td>`
          : `<td class="n"><b>${money(tValue * OUR_SHARE)}</b></td><td class="n"><b>${money(tValue * THEIR_SHARE)}</b></td>`
      }`;
      // A period covered by a recorded payout is stamped PAID everywhere on the sheet.
      const paid: PartnerPaidInfo | null =
        period?.paid && period.paidOn
          ? {
              partnerName,
              paidAmount: period.paidAmount ?? tSales * THEIR_SHARE,
              paidOn: period.paidOn,
              unitsSold: tSold,
              totalSales: period.totalSales ?? tSales,
              ourShare: period.ourShare ?? tSales * OUR_SHARE,
              ourPct: OUR_SHARE,
              theirPct: THEIR_SHARE,
            }
          : null;
      const row = (label: string, total: number, strong = false) =>
        `<tr${strong ? ' class="big"' : ""}><td>${label}</td><td class="n">${money(total)}</td><td class="n">${money(total * OUR_SHARE)}</td><td class="n">${money(total * THEIR_SHARE)}</td></tr>`;
      const soldLabel = `${period?.current || period?.payoutId ? "Sold in this period" : "Already sold"} (${tSold} units)`;
      const soldRow = !withSales
        ? ""
        : paid
          ? `<tr><td>${soldLabel} ${PAID_TAG_HTML}</td><td class="n">${money(paid.totalSales)}</td><td class="n">${money(paid.ourShare)}</td><td class="n"><b>${money(paid.paidAmount)}</b> ${PAID_TAG_HTML}</td></tr>`
          : row(soldLabel, tSales);
      const summary = `<table class="sum"><thead><tr><th></th><th class="n">Total</th><th class="n">NÉRA ${pct(OUR_SHARE)}</th><th class="n">${esc(partnerName)} ${pct(THEIR_SHARE)}</th></tr></thead><tbody>${
        soldRow
      }${row(`Stock left to sell (${tUnits} units)`, tValue)}${
        row(withSales ? "Overall possible (sold + stock left)" : "Possible if all stock sells at full price", tSales + tValue, true)
      }</tbody></table><p class="note">${esc(partnerName)} possible earnings: <b>${money((tSales + tValue) * THEIR_SHARE)}</b> &nbsp;·&nbsp; NÉRA possible profit: <b>${money((tSales + tValue) * OUR_SHARE)}</b>. Based on full selling price, before tax and shipping.${
        paid ? paidNoteHtml(paid) : ""
      }</p>`;
      const contact = `<div class="contact"><b>${esc(company.company_name || "NÉRA Beauty")}</b><br>${esc(email)}${phones ? `<br>${esc(phones).replace(/,\s*/g, "<br>")}` : ""}</div>`;
      const returnUrl = new URL(`/warehouse/${locationId}`, window.location.origin).href;
      const paidBanner = paid ? paidBannerHtml(paid) : "";
      w.document.write(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(partnerName)} stock</title><style>:root{--report-ink:#111;--report-paper:#fff;--report-border:#ddd}.print-actions{display:flex;gap:12px;align-items:center;margin-bottom:20px}.print-actions a,.print-actions button{font:600 14px system-ui,sans-serif;color:var(--report-ink);background:var(--report-paper);border:1px solid var(--report-border);border-radius:6px;padding:12px 16px;text-decoration:none;cursor:pointer;min-height:44px;box-sizing:border-box}.report{overflow-x:auto}@media print{.print-actions{display:none!important}.report{overflow:visible}html,body{margin:0!important}}@media screen and (max-width:600px){body{padding:16px!important}.report>table{min-width:760px}}@page{margin:0}body{font-family:system-ui,sans-serif;padding:14mm;font-size:11px;color:#111}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:10px}.top img{width:150px;height:auto;margin:-20px 0;border-radius:0;object-fit:contain}.contact{text-align:right;line-height:1.5}h1{font-size:18px;margin:0}p{color:#666;margin:2px 0 12px}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:5px;text-align:left;vertical-align:middle}th{background:#f4f4f4}.n{text-align:right}td img{width:34px;height:34px;object-fit:cover;border-radius:4px}tfoot td{border-top:2px solid #111}tr{page-break-inside:avoid}.sum{width:auto;min-width:60%;margin:18px 0 6px auto;page-break-inside:avoid}.sum .big td{border-top:2px solid #111;font-weight:700;font-size:12px}.note{color:#111;font-size:12px;text-align:right}.paid{display:flex;gap:12px;align-items:center;border:2px solid #166534;background:#eef7f0;border-radius:8px;padding:10px 14px;margin:0 0 12px;color:#14532d;-webkit-print-color-adjust:exact;print-color-adjust:exact}.paid .tick{font:700 13px system-ui,sans-serif;letter-spacing:.08em;border:2px solid #166534;border-radius:6px;padding:6px 10px;white-space:nowrap}.paid b{font-size:13px}.paidtag{display:inline-block;font:700 10px system-ui,sans-serif;letter-spacing:.06em;color:#14532d;border:1px solid #166534;border-radius:4px;padding:1px 5px;margin-left:6px;vertical-align:middle;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body><nav class="print-actions" aria-label="Print actions"><a href="${esc(returnUrl)}" id="back-to-partner">&#8592; Back to ${esc(partnerName)}</a><button type="button" id="print-partner-report">Print</button></nav><div class="report"><div class="top"><img src="${esc(logo)}">${contact}</div><h1>NÉRA x ${esc(partnerName)} — ${withSales ? "Stock & sales" : "Stock overview"}</h1><p>${new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "long" })}${period ? ` · Sales: ${esc(period.label)}${period.paid ? " · stock shown as of today" : ""}` : ""}</p>${paidBanner}<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody><tfoot><tr>${foot}</tr></tfoot></table>${summary}</div></body></html>`);
      // Bind from the app: inherited CSP can reject inline scripts/onclick in a
      // document-written window, leaving the visible Print button inert.
      let pdfUrl: string | undefined;
      const printButton = w.document.getElementById("print-partner-report") as HTMLButtonElement | null;
      if (printButton) { printButton.disabled = true; printButton.textContent = "Preparing PDF…"; }
      const printReport = () => {
        if (w.closed) return;
        if (!pdfUrl) return;
        w.focus();
        // Printing HTML on iOS can add the opener's private URL despite @page.
        // A real PDF has no browser-page headers or admin link annotations.
        w.location.replace(pdfUrl);
      };
      w.document.getElementById("print-partner-report")?.addEventListener("click", printReport);
      w.document.getElementById("back-to-partner")?.addEventListener("click", (event) => {
        if (!window.closed) {
          event.preventDefault();
          window.focus();
          w.close();
        }
      });
      w.document.close();
      const pdf = await partnerReportPdfFromDocument(w.document);
      pdfUrl = URL.createObjectURL(pdf.output("blob"));
      if (printButton) { printButton.disabled = false; printButton.textContent = "Print / PDF"; }
      // Phones open the PDF from the user's tap, then use the native PDF print action.
      if (!window.matchMedia("(pointer: coarse)").matches) printReport();
    } catch (e: any) {
      w.close();
      toast.error(e?.message ?? "Print failed");
    } finally {
      setBusy(false);
    }
  };

  const exportSales = async () => {
    setBusy(true);
    try {
      const data = await fetchPartnerSaleLines(locationId);
      const rows = data.map((l) => ({
        date: l.date, invoice: l.invoice, customer: l.customer, sku: l.sku, product: l.product,
        qty: l.qty, unit_price: l.unit.toFixed(2), total: l.total.toFixed(2),
        nera_share_40: r2(l.total * OUR_SHARE).toFixed(2),
        [`${partnerName}_share_60`]: r2(l.total * (1 - OUR_SHARE)).toFixed(2),
      })).sort((a, b) => a.date.localeCompare(b.date));
      if (rows.length === 0) throw new Error("No sales yet");
      downloadCSV(rows, `${slug}-sales`);
      toast.success(`Exported ${rows.length} sale lines`);
    } catch (e: any) {
      toast.error(e?.message ?? "Export failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Which sales to print?</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
          {periods.map((p, i) => (
            <Button key={i} variant={i === 0 ? "default" : "outline"} className="justify-start h-auto py-3 whitespace-normal text-left" onClick={() => printSheet(true, p)}>
              <span className="flex flex-wrap items-center gap-2">
                {p.label}
                {p.paid && <Badge variant="secondary" className="text-[10px] px-2 py-0">PAID</Badge>}
              </span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Download className="h-4 w-4 mr-1.5" />}
          Export / Print
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => printSheet(false)}>Print stock overview (no sales)</DropdownMenuItem>
        <DropdownMenuItem onClick={openPicker}>Print stock & sales…</DropdownMenuItem>
        <DropdownMenuItem onClick={exportStock}>Products & stock (CSV)</DropdownMenuItem>
        <DropdownMenuItem onClick={exportSales}>All sales with 40/60 split (CSV)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    </>
  );
}
