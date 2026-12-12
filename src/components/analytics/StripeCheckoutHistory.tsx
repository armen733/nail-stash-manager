import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { filterUnrecovered, COMPLETED_ORDER_STATUSES } from '@/lib/abandoned-carts';
import { fetchAllRows } from '@/lib/fetch-all-rows';
import { formatLocalDate } from '@/lib/timezone';

interface Session { id: string; email: string | null; name: string | null; created_at: string; status: string; total: number; currency: string; items: { name: string; quantity: number; total: number }[] }
interface SessionPage { sessions: Session[]; cursor: string | null; hasMore: boolean }
export function StripeCheckoutHistory({ start, end }: { start: string; end: string }) {
  const navigate = useNavigate();
  const lookup = useQuery({ queryKey: ['stripe-checkout-customers'], queryFn: async () => {
    const [profiles, orders] = await Promise.all([
      fetchAllRows((from,to) => supabase.from('profiles').select('id,email,full_name').order('id').range(from,to)),
      fetchAllRows((from,to) => supabase.from('orders').select('profile_id,customer_email,created_at,status').in('status',[...COMPLETED_ORDER_STATUSES]).order('id').range(from,to)),
    ]);
    if (profiles.error) throw profiles.error;
    if (orders.error) throw orders.error;
    return { profiles: profiles.data || [], orders: orders.data || [] };
  }});
  const query = useInfiniteQuery({ queryKey: ['stripe-checkout-history',start,end], initialPageParam: null as string | null, queryFn: async ({pageParam}) => {
    const { data, error } = await supabase.functions.invoke('storefront-checkout-sessions', {body:{start,end,...(pageParam ? {cursor:pageParam} : {})}});
    if (error) throw error;
    if (data.error) throw new Error('Could not load Stripe checkout sessions');
    return data as SessionPage;
  }, getNextPageParam: last => last.hasMore ? last.cursor : undefined });
  const sessions = query.data?.pages.flatMap(page => page.sessions) || [];
  const pendingSessions = lookup.data ? filterUnrecovered(sessions.map(session => {
    const profile = lookup.data.profiles.find(p => !!session.email && p.email?.trim().toLowerCase() === session.email.trim().toLowerCase());
    return { session, profile, user_id: profile?.id || null, email: session.email, updated_at: session.created_at, converted_at: null };
  }), lookup.data.orders) : [];
  return <Card><CardHeader><CardTitle className="text-base">Stripe unpaid checkouts</CardTitle><p className="text-xs text-muted-foreground">Only customers with no completed purchase after this checkout. Actual open or expired payment sessions in the selected period; multiple attempts can belong to one customer.</p></CardHeader><CardContent className="space-y-3">
    <Button variant="outline" size="sm" disabled={query.isFetching || lookup.isFetching} onClick={() => {void query.refetch();void lookup.refetch();}}>Refresh checkouts</Button>
    {(query.isError || lookup.isError) && <p className="text-sm text-destructive">Could not load checkout history or customer matches. <Button variant="outline" size="sm" onClick={() => {void query.refetch();void lookup.refetch();}}>Retry</Button></p>}
    {(query.isFetching || lookup.isPending) && <p className="text-sm text-muted-foreground">Loading Stripe checkouts…</p>}
    {query.data && lookup.data && <p className="text-sm">{pendingSessions.length} checkouts need follow-up{query.hasNextPage ? ' · More pages available' : ' · All pages loaded'}.</p>}
    {query.data && lookup.data && !query.hasNextPage && pendingSessions.length === 0 && <p className="text-sm text-muted-foreground">No abandoned checkouts need follow-up in the selected period.</p>}
    {pendingSessions.map(({session, profile}) => {
      return <div key={session.id} className="rounded-lg border p-3 space-y-2">
        <div className="flex flex-wrap justify-between gap-2"><p className="font-medium break-all">{profile?.full_name || session.name || session.email || 'No customer email saved'}</p><Badge variant="outline">{session.status === 'expired' ? 'Expired' : 'Open'}</Badge></div>
        <p className="text-xs text-muted-foreground break-all">{session.email} · {formatLocalDate(new Date(session.created_at),{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})}</p>
        <p className="text-xs text-muted-foreground">{lookup.isPending ? 'Matching customer account…' : profile ? 'Customer account' : 'No matching customer account'}</p>
        <p className="text-sm font-medium">{new Intl.NumberFormat('en-US',{style:'currency',currency:session.currency.toUpperCase()}).format(session.total)}</p>
        {session.items.map((item,index) => <p key={index} className="text-xs">{item.name} × {item.quantity}</p>)}
        <div className="flex flex-wrap gap-2">{profile && <Button variant="outline" size="sm" onClick={() => navigate(`/users?userId=${profile.id}&from=/analytics`)}>View profile</Button>}{session.email && <Button variant="outline" size="sm" asChild><a href={`mailto:${encodeURIComponent(session.email)}`}>Email customer</a></Button>}</div>
      </div>;
    })}
    {query.hasNextPage && <Button variant="outline" disabled={query.isFetching} onClick={() => query.fetchNextPage()}>Load more checkouts</Button>}
    <p className="text-xs text-muted-foreground">Email customer opens your email app; no reminder is sent automatically. Customers without a saved email cannot be identified.</p>
  </CardContent></Card>;
}
