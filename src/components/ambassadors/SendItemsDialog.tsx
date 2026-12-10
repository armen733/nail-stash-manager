import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Gift, Minus, Plus, Search, X } from "lucide-react";

interface Product { id: string; name: string; sku: string; cost_usd: number | null; price_usd: number; stock_on_hand: number | null; variant_name: string | null }

export function SendItemsDialog({ ambassadorId, defaultAddress, onSent }: { ambassadorId: string; defaultAddress: string | null; onSent: (shipmentId: string) => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: products = [] } = useQuery({
    queryKey: ["ambassador-products"],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.from("products")
        .select("id,name,sku,cost_usd,price_usd,stock_on_hand,variant_name").order("sku");
      if (error) throw error;
      return data as Product[];
    },
  });
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const results = search.trim()
    ? products.filter((p) => `${p.sku} ${p.name} ${p.variant_name || ""}`.toLowerCase().includes(search.toLowerCase())).slice(0, 20)
    : [];
  const lines = Object.entries(cart).map(([id, qty]) => ({ p: byId.get(id), qty })).filter((l) => l.p);
  const totalCost = lines.reduce((s, l) => s + l.qty * Number(l.p!.cost_usd || 0), 0);
  const totalRetail = lines.reduce((s, l) => s + l.qty * Number(l.p!.price_usd || 0), 0);

  const change = (id: string, d: number) => setCart((c) => {
    const n = (c[id] || 0) + d;
    const next = { ...c };
    if (n <= 0) delete next[id]; else next[id] = n;
    return next;
  });

  const submit = async () => {
    if (lines.length === 0) { toast({ title: "Choose at least one product", variant: "destructive" }); return; }
    setSaving(true);
    const { data, error } = await supabase.rpc("create_ambassador_shipment", {
      p_ambassador_id: ambassadorId,
      p_items: lines.map((l) => ({ product_id: l.p!.id, quantity: l.qty })),
      p_notes: notes,
      p_ship_to: address || defaultAddress || null,
    });
    setSaving(false);
    if (error) { toast({ title: "Could not save package", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Package saved", description: "Items were taken out of stock. You can buy the USPS label now." });
    setCart({}); setNotes(""); setSearch(""); setOpen(false);
    onSent(data as string);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setAddress(defaultAddress || ""); }}>
      <DialogTrigger asChild><Button><Gift className="mr-2 h-4 w-4" />Send Free Items</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Send Free Items</DialogTitle>
          <DialogDescription>Chosen items are deducted from main warehouse stock.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search product name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {results.length > 0 && (
            <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-1">
              {results.map((p) => (
                <button key={p.id} type="button" onClick={() => change(p.id, 1)}
                  className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent">
                  <span className="min-w-0 truncate"><b>{p.sku}</b> · {p.name}{p.variant_name ? ` (${p.variant_name})` : ""}</span>
                  <span className={`shrink-0 text-xs ${Number(p.stock_on_hand || 0) <= 0 ? "text-destructive" : "text-muted-foreground"}`}>Stock {p.stock_on_hand ?? 0}</span>
                </button>
              ))}
            </div>
          )}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">In this package</Label>
            {lines.length === 0 ? <p className="text-sm text-muted-foreground">No items yet — search and tap a product.</p> : lines.map(({ p, qty }) => (
              <div key={p!.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p!.sku} · {p!.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Cost ${Number(p!.cost_usd || 0).toFixed(2)} each · Stock {p!.stock_on_hand ?? 0}
                    {qty > Number(p!.stock_on_hand || 0) && <span className="text-destructive"> · more than in stock</span>}
                  </div>
                </div>
                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => change(p!.id, -1)} aria-label="Less"><Minus className="h-3 w-3" /></Button>
                <span className="w-6 text-center font-semibold">{qty}</span>
                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => change(p!.id, 1)} aria-label="More"><Plus className="h-3 w-3" /></Button>
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => change(p!.id, -qty)} aria-label="Remove"><X className="h-3 w-3" /></Button>
              </div>
            ))}
          </div>
          {lines.length > 0 && (
            <div className="rounded-md bg-muted p-3 text-sm">
              <div className="flex justify-between"><span>Our cost</span><b>${totalCost.toFixed(2)}</b></div>
              <div className="flex justify-between text-muted-foreground"><span>Retail value</span><span>${totalRetail.toFixed(2)}</span></div>
            </div>
          )}
          <div><Label>Ship to</Label><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, City, ST 12345" /></div>
          <div><Label>Notes</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Instagram collab, December" /></div>
          <Button className="w-full" onClick={submit} disabled={saving}>{saving ? "Saving…" : "Save package & deduct stock"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
