import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Gift, Package, DollarSign, Users } from "lucide-react";
import { AmbassadorFormDialog } from "@/components/ambassadors/AmbassadorFormDialog";

const money = (n: number) => `$${Number(n || 0).toFixed(2)}`;

export default function Ambassadors() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["ambassadors"],
    queryFn: async () => {
      const [{ data: amb, error }, { data: ships, error: e2 }] = await Promise.all([
        supabase.from("ambassadors").select("*").order("created_at", { ascending: false }),
        supabase.from("ambassador_shipments").select("ambassador_id,total_cost,total_retail,label_cost,ambassador_shipment_items(quantity)"),
      ]);
      if (error) throw error;
      if (e2) throw e2;
      const stats = new Map<string, { packages: number; units: number; cost: number; shipping: number }>();
      for (const s of ships || []) {
        const cur = stats.get(s.ambassador_id) || { packages: 0, units: 0, cost: 0, shipping: 0 };
        cur.packages += 1;
        cur.cost += Number(s.total_cost || 0);
        cur.shipping += Number(s.label_cost || 0);
        cur.units += ((s as any).ambassador_shipment_items || []).reduce((a: number, i: any) => a + i.quantity, 0);
        stats.set(s.ambassador_id, cur);
      }
      return (amb || []).map((a) => ({ ...a, stats: stats.get(a.id) || { packages: 0, units: 0, cost: 0, shipping: 0 } }));
    },
  });

  const list = (data || []).filter((a) =>
    [a.name, a.email, a.instagram, a.phone].some((v) => (v || "").toLowerCase().includes(search.toLowerCase())),
  );
  const totals = (data || []).reduce(
    (t, a) => ({ units: t.units + a.stats.units, cost: t.cost + a.stats.cost, shipping: t.shipping + a.stats.shipping }),
    { units: 0, cost: 0, shipping: 0 },
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Ambassadors</h1>
          <p className="text-sm text-muted-foreground">People we send free products to</p>
        </div>
        <AmbassadorFormDialog onSaved={() => qc.invalidateQueries({ queryKey: ["ambassadors"] })} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={Users} label="Ambassadors" value={String(data?.length || 0)} />
        <Stat icon={Package} label="Units given" value={String(totals.units)} />
        <Stat icon={DollarSign} label="Product cost" value={money(totals.cost)} />
        <Stat icon={Gift} label="Shipping paid" value={money(totals.shipping)} />
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search ambassadors" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : list.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">No ambassadors yet. Add your first one.</CardContent></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((a) => (
            <Link key={a.id} to={`/ambassadors/${a.id}`}>
              <Card className="transition-colors hover:bg-accent/40">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{a.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{a.instagram ? `@${a.instagram.replace(/^@/, "")}` : a.email || a.phone || ""}</div>
                    </div>
                    <Badge variant={a.status === "active" ? "default" : "secondary"}>{a.status}</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div><div className="font-semibold text-sm">{a.stats.packages}</div>packages</div>
                    <div><div className="font-semibold text-sm">{a.stats.units}</div>units</div>
                    <div><div className="font-semibold text-sm">{money(a.stats.cost + a.stats.shipping)}</div>total cost</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="h-4 w-4" />{label}</div>
        <div className="mt-1 text-xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}
