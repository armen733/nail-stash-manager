import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { COMPLETED_ORDER_STATUSES, findCartRecovery, isAbandonedCart } from "@/lib/abandoned-carts";
import { fetchAllRows } from "@/lib/fetch-all-rows";
import { formatLocalDate, toLocalDateStr } from "@/lib/timezone";
import { CheckCircle2, ChevronDown, Clock, Eye, Mail, MousePointerClick, Send, ShoppingBag, User } from "lucide-react";

import { summarizeWebsiteHistory } from "@/lib/storefront-history";
import { StripeCheckoutHistory } from "./StripeCheckoutHistory";

interface Props {
  periodStart: Date;
  periodEnd: Date;
}

interface CartItem {
  product_name?: string;
  name?: string;
  quantity?: number;
  price?: number;
}

interface AbandonedCart {
  id: string;
  user_id: string | null;
  email: string | null;
  name: string | null;
  items: CartItem[];
  total: number;
  updated_at: string;
  converted_at: string | null;
  email_sent_at: string | null;
}

interface CartRecord extends AbandonedCart {
  recoveredAt: string | null;
}

type CartView = "abandoned" | "purchased";

const money = (value: number) => `$${Number(value || 0).toFixed(2)}`;
const dateTime = (value: string) => formatLocalDate(new Date(value), {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function StorefrontInsights({ periodStart, periodEnd }: Props) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [cartView, setCartView] = useState<CartView>("abandoned");
  const start = periodStart.toISOString();
  const end = periodEnd.toISOString();

  const { data, isLoading, error } = useQuery({
    queryKey: ["storefront-insights", start, end],
    queryFn: async () => {
      const [historyResult, viewsResult, cartsResult, ordersResult] = await Promise.all([
        supabase.from("storefront_daily_history").select("date, visits, page_views").gte("date", toLocalDateStr(start)).lte("date", toLocalDateStr(end)).order("date"),
        fetchAllRows((from, to) => supabase
          .from("storefront_page_views")
          .select("id, session_id, created_at")
          .gte("created_at", start)
          .lte("created_at", end)
          .order("id")
          .range(from, to)),
        fetchAllRows((from, to) => supabase
          .from("abandoned_carts")
          .select("id, user_id, email, name, items, total, updated_at, converted_at, email_sent_at")
          .order("id")
          .range(from, to)),
        fetchAllRows((from, to) => supabase
          .from("orders")
          .select("id, profile_id, customer_email, created_at, status")
          .in("status", [...COMPLETED_ORDER_STATUSES])
          .order("id")
          .range(from, to)),
      ]);
      if (historyResult.error) throw historyResult.error;
      if (viewsResult.error) throw viewsResult.error;
      if (cartsResult.error) throw cartsResult.error;
      if (ordersResult.error) throw ordersResult.error;

      const views = viewsResult.data || [];
      const orders = ordersResult.data || [];
      const enrichedCarts = ((cartsResult.data || []) as AbandonedCart[]).map((cart) => ({
        ...cart,
        recoveredAt: findCartRecovery(cart, orders),
      })) as CartRecord[];
      const abandoned = enrichedCarts
        .filter((cart) => !cart.recoveredAt && isAbandonedCart(cart))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      const purchased = enrichedCarts
        .filter((cart) => !!cart.recoveredAt)
        .sort((a, b) => (b.recoveredAt || "").localeCompare(a.recoveredAt || ""));

      return {
        history: summarizeWebsiteHistory(historyResult.data || [], toLocalDateStr(start), toLocalDateStr(end)),
        visits: new Set(views.map((view) => view.session_id)).size,
        pageViews: views.length,
        abandoned,
        purchased,
      };
    },
  });

  const sendReminder = async (cart: AbandonedCart) => {
    setSendingId(cart.id);
    try {
      const { data: result, error: invokeError } = await supabase.functions.invoke("process-abandoned-carts", {
        body: { cartId: cart.id },
      });
      if (invokeError) throw invokeError;
      if (!result?.success) throw new Error(result?.error || "The reminder could not be sent");
      toast({ title: "Reminder sent", description: `Cart reminder emailed to ${cart.email}.` });
      await queryClient.invalidateQueries({ queryKey: ["storefront-insights"] });
    } catch (sendError: any) {
      toast({ title: "Reminder not sent", description: sendError.message, variant: "destructive" });
    } finally {
      setSendingId(null);
    }
  };

  const abandoned = data?.abandoned || [];
  const purchased = data?.purchased || [];
  const carts = cartView === "abandoned" ? abandoned : purchased;
  const cartValue = abandoned.reduce((sum, cart) => sum + Number(cart.total || 0), 0);
  const visibleCarts = showAll ? carts : carts.slice(0, 5);
  const changeView = (view: CartView) => {
    setCartView(view);
    setShowAll(false);
  };

  return (
    <section className="space-y-3 sm:space-y-4" aria-labelledby="customer-website-heading">
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="p-0">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-4 rounded-lg p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
            aria-expanded={isOpen}
            aria-controls="customer-website-content"
            onClick={() => setIsOpen((open) => !open)}
          >
            <div className="min-w-0">
              <CardTitle id="customer-website-heading" className="flex items-center gap-2 text-lg sm:text-xl">
                <MousePointerClick className="h-5 w-5 text-primary" />
                Customer Website
              </CardTitle>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                {isLoading
                  ? "Loading website activity…"
                  : `${data?.history.visits || 0} historical visits · ${data?.visits || 0} live visits · ${abandoned.length} carts need follow-up · ${purchased.length} purchased`}
              </p>
            </div>
            <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>
        </CardHeader>
      </Card>

      {isOpen && (
        <div id="customer-website-content" className="space-y-3 sm:space-y-4">
      <Card><CardHeader><CardTitle className="text-base">Historical website visits</CardTitle></CardHeader><CardContent className="space-y-2">
        <p className="text-2xl font-bold">{isLoading ? "—" : (data?.history.visits || 0).toLocaleString()} visits · {isLoading ? "—" : (data?.history.pageViews || 0).toLocaleString()} page views</p>
        <p className="text-xs text-muted-foreground">{data?.history.days || 0} imported daily rows within the selected period. Full export: Oct 13–Dec 12, 2026 · 2,111 visits · 4,912 page views (61 inclusive dates).</p>
        <p className="text-xs text-muted-foreground">Historical totals and live tracking are separate to avoid overlap. Dec 12 is a partial day. Definitions changed Oct 26; dates across that change are not directly comparable.</p>
        <p className="text-xs text-muted-foreground">Export-wide page visits: Cart 117 · Checkout 86 · Success 32. These are separate page counts, not identified abandoned customers or a matched purchase funnel.</p>
      </CardContent></Card>
      <StripeCheckoutHistory start={start} end={end} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="shadow-[var(--shadow-card)]">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm text-muted-foreground">Live website visits</p>
              <p className="text-2xl font-bold mt-1">{isLoading ? "—" : data?.visits || 0}</p>
              <p className="text-[11px] text-muted-foreground mt-1">Live visit sessions since tracking began</p>
            </div>
            <div className="p-2.5 rounded-full bg-primary/10"><MousePointerClick className="h-4 w-4 text-primary" /></div>
          </CardContent>
        </Card>
        <Card className="shadow-[var(--shadow-card)]">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm text-muted-foreground">Live page views</p>
              <p className="text-2xl font-bold mt-1">{isLoading ? "—" : data?.pageViews || 0}</p>
              <p className="text-[11px] text-muted-foreground mt-1">Customer app only</p>
            </div>
            <div className="p-2.5 rounded-full bg-primary/10"><Eye className="h-4 w-4 text-primary" /></div>
          </CardContent>
        </Card>
        <Card className="shadow-[var(--shadow-card)]">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm text-muted-foreground">Abandoned carts</p>
              <p className="text-2xl font-bold mt-1">{isLoading ? "—" : abandoned.length}</p>
              <p className="text-[11px] text-muted-foreground mt-1">{money(cartValue)} waiting in carts</p>
            </div>
            <div className="p-2.5 rounded-full bg-primary/10"><ShoppingBag className="h-4 w-4 text-primary" /></div>
          </CardContent>
        </Card>
        <Card className="shadow-[var(--shadow-card)]">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm text-muted-foreground">Purchased later</p>
              <p className="text-2xl font-bold mt-1">{isLoading ? "—" : purchased.length}</p>
              <p className="text-[11px] text-muted-foreground mt-1">Any later completed order</p>
            </div>
            <div className="p-2.5 rounded-full bg-primary/10"><CheckCircle2 className="h-4 w-4 text-primary" /></div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-[var(--shadow-card)]">
        <CardHeader className="p-4 sm:p-6 pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" /> Current saved carts
            </CardTitle>
            <Badge variant="outline" className="gap-1">
              {cartView === "abandoned" ? <><Clock className="h-3 w-3" /> 1+ hour inactive</> : <><CheckCircle2 className="h-3 w-3" /> Later completed order</>}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">Current saved carts across all dates, not historical checkout attempts. Carts may be replaced or deleted after purchase.</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button size="sm" variant={cartView === "abandoned" ? "default" : "outline"} onClick={() => changeView("abandoned")}>
              Needs follow-up ({abandoned.length})
            </Button>
            <Button size="sm" variant={cartView === "purchased" ? "default" : "outline"} onClick={() => changeView("purchased")}>
              Purchased ({purchased.length})
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0 space-y-3">
          {error && <p className="text-sm text-destructive">Could not load customer website activity.</p>}
          {!isLoading && !error && carts.length === 0 && (
            <p className="text-sm text-muted-foreground py-4">
              {cartView === "abandoned" ? "No abandoned carts need follow-up right now." : "No abandoned carts have a later completed order yet."}
            </p>
          )}
          {visibleCarts.map((cart) => {
            const items = Array.isArray(cart.items) ? cart.items : [];
            const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
            return (
              <div key={cart.id} className="rounded-lg border bg-card p-3 sm:p-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium">{cart.name || "Customer"}</p>
                      <Badge variant="secondary" className="text-[10px] gap-1">
                        <User className="h-3 w-3" /> {cart.user_id ? "Customer account" : "Guest cart"}
                      </Badge>
                      {cart.recoveredAt && <Badge className="text-[10px] gap-1"><CheckCircle2 className="h-3 w-3" /> Purchased</Badge>}
                      {cart.email_sent_at && <Badge variant="outline" className="text-[10px]">Last emailed {dateTime(cart.email_sent_at)}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground break-all">{cart.email || "No email address"}</p>
                    <p className="text-xs text-muted-foreground">Last cart update: {dateTime(cart.updated_at)}</p>
                    {cart.recoveredAt && <p className="text-xs font-medium">Purchased: {dateTime(cart.recoveredAt)}</p>}
                  </div>
                  <div className="flex flex-wrap items-center md:justify-end gap-2 shrink-0">
                    <p className="font-semibold w-full md:text-right">{money(Number(cart.total))} <span className="text-xs font-normal text-muted-foreground">· {itemCount} items</span></p>
                    {cart.user_id && (
                      <Button size="sm" variant="outline" onClick={() => navigate(`/users?userId=${cart.user_id}&from=/analytics`)}>
                        <User className="h-3.5 w-3.5 mr-1.5" /> View profile
                      </Button>
                    )}
                    {!cart.recoveredAt && (
                      <Button
                        size="sm"
                        variant={cart.email_sent_at ? "outline" : "default"}
                        disabled={!cart.email || sendingId === cart.id}
                        onClick={() => sendReminder(cart)}
                        className="gap-2"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {sendingId === cart.id ? "Sending…" : cart.email_sent_at ? "Send again" : "Send reminder"}
                      </Button>
                    )}
                  </div>
                </div>
                <ul className="text-xs text-muted-foreground space-y-1 border-t pt-2">
                  {items.slice(0, 4).map((item, index) => (
                    <li key={`${cart.id}-${index}`} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">{item.product_name || item.name || "Product"} × {item.quantity || 1}</span>
                      <span className="shrink-0">{money(Number(item.price || 0) * Number(item.quantity || 1))}</span>
                    </li>
                  ))}
                  {items.length > 4 && <li>+ {items.length - 4} more products</li>}
                </ul>
              </div>
            );
          })}
          {carts.length > 5 && (
            <Button variant="ghost" size="sm" className="w-full" onClick={() => setShowAll((value) => !value)}>
              {showAll ? "Show fewer carts" : `Show all ${carts.length} carts`}
            </Button>
          )}
          {!isLoading && data?.visits === 0 && (
            <p className="text-[11px] text-muted-foreground border-t pt-3 flex items-start gap-2">
              <Mail className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              Visit totals begin when the customer app starts reporting page loads. Existing abandoned carts are already shown above.
            </p>
          )}
        </CardContent>
      </Card>
        </div>
      )}
    </section>
  );
}
