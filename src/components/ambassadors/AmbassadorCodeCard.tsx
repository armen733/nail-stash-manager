import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { formatLocalDate } from "@/lib/timezone";

const money = (n: number) => `$${Number(n || 0).toFixed(2)}`;
const COMMISSION = 10;

type Amb = { id: string; name: string; phone: string | null; email: string | null; instagram: string | null; referrer_id?: string | null };

export function AmbassadorCodeCard({ amb, onChanged }: { amb: Amb; onChanged: () => void }) {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [linkCode, setLinkCode] = useState("");
  const rid = amb.referrer_id || null;

  const { data } = useQuery({
    queryKey: ["ambassador-code", rid],
    enabled: !!rid,
    queryFn: async () => {
      const [r, c, d] = await Promise.all([
        supabase.from("referrers").select("*").eq("id", rid!).maybeSingle(),
        supabase.from("referral_commissions").select("*, profiles(full_name, email), orders(invoice_number, order_date)").eq("referrer_id", rid!).order("created_at", { ascending: false }),
        supabase.from("discount_codes").select("id, code, discount_percent, is_active, referrer_id").order("code"),
      ]);
      if (r.error) throw r.error; if (c.error) throw c.error;
      return { ref: r.data as any, comms: (c.data || []) as any[], codes: (d.data || []) as any[] };
    },
  });
  const reload = () => { qc.invalidateQueries({ queryKey: ["ambassador-code", rid] }); onChanged(); };

  const create = async () => {
    const c = code.trim().toUpperCase();
    if (!c) { toast.error("Enter a code"); return; }
    setBusy(true);
    const { data: ref, error } = await supabase.from("referrers").insert({
      name: amb.name, phone: amb.phone, email: amb.email, instagram: amb.instagram,
      referral_code: c, commission_rate: COMMISSION, status: "active",
    } as any).select("id").single();
    if (!error) {
      const { error: e2 } = await supabase.from("ambassadors").update({ referrer_id: ref.id } as any).eq("id", amb.id);
      if (e2) toast.error("Could not link code", { description: e2.message });
      else { toast.success(`Code ${c} created`); setCode(""); onChanged(); }
    } else toast.error("Could not create code", { description: error.message.includes("duplicate") ? "That code is already used" : error.message });
    setBusy(false);
  };

  const setCodeOwner = async (codeId: string, owner: string | null) => {
    const { error } = await supabase.from("discount_codes").update({ referrer_id: owner }).eq("id", codeId);
    if (error) toast.error("Could not update code", { description: error.message }); else { setLinkCode(""); reload(); }
  };
  const toggle = async () => {
    const next = data?.ref?.status === "active" ? "inactive" : "active";
    const { error } = await supabase.from("referrers").update({ status: next }).eq("id", rid!);
    if (error) toast.error(error.message); else reload();
  };
  const markPaid = async (cid: string) => {
    const { error } = await supabase.from("referral_commissions").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", cid);
    if (error) toast.error(error.message); else reload();
  };

  if (!rid) return (
    <Card>
      <CardHeader><CardTitle className="text-base">Ambassador code</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm text-muted-foreground">Shoppers using this code get 10% off; {amb.name} earns {COMMISSION}% commission on each purchase.</p>
        <div className="flex gap-2">
          <Input placeholder="e.g. NAILSBYANNA" value={code} onChange={(e) => setCode(e.target.value)} />
          <Button onClick={create} disabled={busy}>Create code</Button>
        </div>
      </CardContent>
    </Card>
  );

  const ref = data?.ref; const comms = data?.comms || [];
  const revenue = comms.reduce((s, c) => s + Number(c.order_subtotal || 0), 0);
  const earned = comms.reduce((s, c) => s + Number(c.commission_amount || 0), 0);
  const owed = comms.filter((c) => c.status !== "paid").reduce((s, c) => s + Number(c.commission_amount || 0), 0);
  const own = (data?.codes || []).filter((c) => c.referrer_id === rid);
  const free = (data?.codes || []).filter((c) => !c.referrer_id);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">Ambassador code: <span className="font-mono">{ref?.referral_code}</span></CardTitle>
        <div className="flex items-center gap-2">
          <Badge variant={ref?.status === "active" ? "default" : "secondary"}>{ref?.status}</Badge>
          <Button size="sm" variant="outline" onClick={toggle}>{ref?.status === "active" ? "Pause" : "Activate"}</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">Shoppers get 10% off · {amb.name} earns {Number(ref?.commission_rate ?? COMMISSION)}% commission</p>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 text-sm">
          <div className="rounded border p-2"><div className="text-muted-foreground">Purchases</div><b>{comms.length}</b></div>
          <div className="rounded border p-2"><div className="text-muted-foreground">Sales</div><b>{money(revenue)}</b></div>
          <div className="rounded border p-2"><div className="text-muted-foreground">Commission earned</div><b>{money(earned)}</b></div>
          <div className="rounded border p-2"><div className="text-muted-foreground">Still owed</div><b>{money(owed)}</b></div>
        </div>
        <div>
          <h4 className="mb-1 text-sm font-semibold">Purchases with this code</h4>
          {comms.length === 0 ? <p className="text-sm text-muted-foreground">No purchases yet.</p> : comms.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm last:border-0">
              <div className="min-w-0">
                <b>{c.profiles?.full_name || c.profiles?.email || "Customer"}</b>
                <div className="text-xs text-muted-foreground">{formatLocalDate(new Date(c.created_at), { month: "short", day: "numeric", year: "numeric" })}{c.orders?.invoice_number ? ` · ${c.orders.invoice_number}` : ""} · {money(c.order_subtotal)}</div>
              </div>
              <div className="flex items-center gap-2">
                <span>{money(c.commission_amount)}</span>
                {c.status === "paid" ? <Badge variant="secondary">Paid</Badge> : <Button size="sm" variant="outline" onClick={() => markPaid(c.id)}>Mark paid</Button>}
              </div>
            </div>
          ))}
        </div>
        <div>
          <h4 className="mb-1 text-sm font-semibold">Personal promo codes ({own.length})</h4>
          {own.map((c) => (
            <div key={c.id} className="flex items-center justify-between border-b py-1.5 text-sm last:border-0">
              <span className="font-mono">{c.code} · {c.discount_percent}%{c.is_active ? "" : " (inactive)"}</span>
              <Button size="sm" variant="ghost" onClick={() => setCodeOwner(c.id, null)}>Unlink</Button>
            </div>
          ))}
          <div className="mt-2 flex gap-2">
            <Select value={linkCode} onValueChange={setLinkCode}>
              <SelectTrigger><SelectValue placeholder="Link a promotion code…" /></SelectTrigger>
              <SelectContent>{free.map((c) => <SelectItem key={c.id} value={c.id}>{c.code} · {c.discount_percent}%</SelectItem>)}</SelectContent>
            </Select>
            <Button variant="outline" disabled={!linkCode} onClick={() => setCodeOwner(linkCode, rid)}>Link</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
