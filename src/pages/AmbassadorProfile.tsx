import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Mail, Phone, Instagram, MapPin, Truck } from "lucide-react";
import { AmbassadorFormDialog, type Ambassador } from "@/components/ambassadors/AmbassadorFormDialog";
import { SendItemsDialog } from "@/components/ambassadors/SendItemsDialog";
import { ShipLabelDialog, PrintLabelButton } from "@/components/orders/ShipLabelDialog";
import { formatLocalDate } from "@/lib/timezone";
import { toast } from "sonner";
import { AmbassadorCodeCard } from "@/components/ambassadors/AmbassadorCodeCard";

const money = (n: number) => `$${Number(n || 0).toFixed(2)}`;

export default function AmbassadorProfile() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [labelFor, setLabelFor] = useState<{ id: string; customer_name: string; customer_address: string | null } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["ambassador", id],
    enabled: !!id,
    queryFn: async () => {
      const [{ data: amb, error }, { data: ships, error: e2 }] = await Promise.all([
        supabase.from("ambassadors").select("*").eq("id", id!).maybeSingle(),
        supabase.from("ambassador_shipments")
          .select("*, ambassador_shipment_items(id,quantity,unit_cost,unit_retail,products(name,sku,variant_name))")
          .eq("ambassador_id", id!).order("created_at", { ascending: false }),
      ]);
      if (error) throw error;
      if (e2) throw e2;
      return { amb: amb as Ambassador | null, ships: ships || [] };
    },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["ambassador", id] }); qc.invalidateQueries({ queryKey: ["ambassadors"] }); };

  if (isLoading) return <p className="p-6 text-muted-foreground">Loading…</p>;
  if (!data?.amb) return <p className="p-6">Ambassador not found. <Link className="underline" to="/ambassadors">Back</Link></p>;
  const { amb, ships } = data;

  const productTotals = new Map<string, { label: string; qty: number; cost: number }>();
  let units = 0, cost = 0, retail = 0, shipping = 0;
  for (const s of ships as any[]) {
    cost += Number(s.total_cost || 0);
    retail += Number(s.total_retail || 0);
    shipping += Number(s.label_cost || 0);
    for (const i of s.ambassador_shipment_items || []) {
      units += i.quantity;
      const key = i.products?.sku || i.id;
      const cur = productTotals.get(key) || { label: `${i.products?.sku || ""} · ${i.products?.name || "Product"}${i.products?.variant_name ? ` (${i.products.variant_name})` : ""}`, qty: 0, cost: 0 };
      cur.qty += i.quantity; cur.cost += i.quantity * Number(i.unit_cost || 0);
      productTotals.set(key, cur);
    }
  }
  const products = [...productTotals.values()].sort((a, b) => b.qty - a.qty);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Link to="/ambassadors" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1 h-4 w-4" />Ambassadors</Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2"><h1 className="text-2xl font-bold">{amb.name}</h1><Badge variant={amb.status === "active" ? "default" : "secondary"}>{amb.status}</Badge></div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {amb.instagram && <a className="inline-flex items-center gap-1 hover:text-foreground" href={`https://instagram.com/${amb.instagram}`} target="_blank" rel="noreferrer"><Instagram className="h-4 w-4" />@{amb.instagram}</a>}
            {amb.phone && <a className="inline-flex items-center gap-1 hover:text-foreground" href={`tel:${amb.phone}`}><Phone className="h-4 w-4" />{amb.phone}</a>}
            {amb.email && <a className="inline-flex items-center gap-1 hover:text-foreground" href={`mailto:${amb.email}`}><Mail className="h-4 w-4" />{amb.email}</a>}
            {amb.address && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{amb.address}</span>}
          </div>
          {amb.notes && <p className="text-sm">{amb.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <AmbassadorFormDialog ambassador={amb} onSaved={refresh} />
          <Button variant="outline" onClick={async () => {
            const { data, error } = await (supabase as any).from("ambassador_shipments").insert({ ambassador_id: amb.id, ship_to_address: amb.address, notes: "Label only" }).select("id").single();
            if (error) { toast.error("Could not start label", { description: error.message }); return; }
            refresh();
            setLabelFor({ id: data.id, customer_name: amb.name, customer_address: amb.address });
          }}><Truck className="mr-2 h-4 w-4" />Buy USPS Label</Button>
          <SendItemsDialog ambassadorId={amb.id} defaultAddress={amb.address} onSent={(sid) => { refresh(); setLabelFor({ id: sid, customer_name: amb.name, customer_address: amb.address }); }} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Packages" value={String(ships.length)} />
        <Stat label="Units given" value={String(units)} />
        <Stat label="Product cost" value={money(cost)} />
        <Stat label="Shipping paid" value={money(shipping)} />
        <Stat label="Total cost to us" value={money(cost + shipping)} highlight />
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">Retail value of everything given: {money(retail)}</p>

      <AmbassadorCodeCard amb={amb as any} onChanged={refresh} />

      <Card>
        <CardHeader><CardTitle className="text-base">Products given</CardTitle></CardHeader>
        <CardContent className="space-y-1">
          {products.length === 0 ? <p className="text-sm text-muted-foreground">Nothing sent yet.</p> : products.map((p) => (
            <div key={p.label} className="flex justify-between gap-2 border-b py-1.5 text-sm last:border-0">
              <span className="min-w-0 break-words">{p.label}</span>
              <span className="shrink-0 text-right"><b>{p.qty}</b> · {money(p.cost)}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Packages</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {ships.length === 0 ? <p className="text-sm text-muted-foreground">No packages yet.</p> : (ships as any[]).map((s) => (
            <div key={s.id} className="space-y-2 rounded-md border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm">
                  <b>{formatLocalDate(new Date(s.created_at), { month: "short", day: "numeric", year: "numeric" })}</b>
                  <span className="text-muted-foreground"> · cost {money(s.total_cost)}{s.label_cost ? ` + shipping ${money(s.label_cost)}` : ""}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {s.shipping_label_url ? (
                    <PrintLabelButton orderId={s.id} idKey="ambassador_shipment_id" compactOnMobile />
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setLabelFor({ id: s.id, customer_name: amb.name, customer_address: s.ship_to_address || amb.address })}>
                      <Truck className="mr-2 h-4 w-4" />Buy USPS Label
                    </Button>
                  )}
                </div>
              </div>
              {s.tracking_number && (
                <a className="text-xs underline" target="_blank" rel="noreferrer" href={`https://tools.usps.com/go/TrackConfirmAction?tLabels=${s.tracking_number}`}>Tracking {s.tracking_number}</a>
              )}
              <ul className="text-sm text-muted-foreground">
                {(s.ambassador_shipment_items || []).map((i: any) => (
                  <li key={i.id}>{i.quantity} × {i.products?.sku} · {i.products?.name}</li>
                ))}
              </ul>
              {s.notes && <p className="text-xs italic">{s.notes}</p>}
            </div>
          ))}
        </CardContent>
      </Card>

      <ShipLabelDialog order={labelFor} idKey="ambassador_shipment_id" onClose={() => setLabelFor(null)} onLabelCreated={() => refresh()} />
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <Card className={highlight ? "border-primary" : undefined}>
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="mt-1 text-xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}
