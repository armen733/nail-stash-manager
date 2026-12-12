import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import Stripe from 'https://esm.sh/stripe@14.21.0?deno-std=0.190.0';
import { z } from 'https://esm.sh/zod@3.23.8';
import { checkoutReminderError, savedCheckoutItems } from './rules.ts';
import { hasLaterReminderPurchase } from '../_shared/reminder-recovery.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const schema = z.object({ sessionId: z.string().regex(/^cs_[a-zA-Z0-9_]+$/) }).strict();
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const imageUrl = (value: unknown) => typeof value === 'string' && /^https:\/\//i.test(value) ? escapeHtml(value) : undefined;

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const auth = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } });
    const { data: { user } } = await auth.auth.getUser();
    if (!user) return json({ error: 'Not signed in' }, 401);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: owner, error: roleError } = await admin.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'Owner').limit(1).maybeSingle();
    if (roleError || !owner) return json({ error: 'Only the Owner can send reminders' }, 403);
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
    const key = Deno.env.get('STRIPE_SECRET_KEY');
    if (!key) return json({ error: 'Stripe is not configured' }, 503);
    const stripe = new Stripe(key, { apiVersion: '2023-10-16', httpClient: Stripe.createFetchHttpClient() });
    const session = await stripe.checkout.sessions.retrieve(parsed.data.sessionId);
    const blocked = checkoutReminderError(session);
    if (blocked) return json({ error: blocked }, 400);
    const email = session.customer_details?.email || session.customer_email;
    if (!z.string().email().safeParse(email).success) return json({ error: 'This checkout has no valid email address' }, 400);
    if (session.currency !== 'usd') return json({ error: 'This reminder template supports USD checkouts only' }, 400);
    if (await hasLaterReminderPurchase(admin, email!, session.metadata?.userId || null, new Date(session.created * 1000).toISOString())) return json({ error: 'This customer already purchased after this checkout. Refresh the list.' }, 409);

    const saved = savedCheckoutItems(session.metadata || {});
    let cartItems: { name: string; quantity: number; price: number; image_url?: string }[];
    if (saved.length) {
      const { data: products, error } = await admin.from('products').select('id,name,sku,image_url,product_images(image_url,display_order)').in('id', saved.map(i => i.id));
      if (error) throw error;
      cartItems = saved.map(item => {
        const product = products?.find(p => p.id === item.id);
        if (!product) throw new Error('A saved checkout product is no longer in the catalog');
        const gallery = [...(product.product_images || [])].filter(i => i.image_url).sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
        return { name: escapeHtml(`${product.name || 'Product'}${product.sku ? ` (${product.sku})` : ''}`), quantity: item.quantity, price: item.price, image_url: imageUrl(gallery[0]?.image_url || product.image_url) };
      });
    } else {
      // Legacy checkouts lack saved catalog IDs; use Stripe's own product, never a shared-name match.
      cartItems = [];
      for await (const item of stripe.checkout.sessions.listLineItems(session.id, { limit: 100, expand: ['data.price.product'] })) {
        if (/^(Shipping|Sales Tax|Tax)(\s|\(|$)/i.test(item.description || '')) continue;
        const product = typeof item.price?.product === 'object' && !('deleted' in item.price.product) ? item.price.product : null;
        const quantity = item.quantity || 1;
        cartItems.push({ name: escapeHtml(item.description || 'Product'), quantity, price: (item.amount_subtotal || 0) / 100 / quantity, image_url: imageUrl(product?.images?.[0]) });
      }
    }
    if (!cartItems.length) return json({ error: 'This checkout contains no product items to remind about' }, 400);
    const response = await fetch(`${url}/functions/v1/send-transactional-email`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}` },
      body: JSON.stringify({ type: 'abandoned_cart', email, name: escapeHtml(session.customer_details?.name || session.metadata?.customerName || 'there'), cartItems, cartTotal: (session.amount_total || 0) / 100, cartUrl: session.status === 'open' && session.url ? session.url : 'https://nerabeautyus.com/cart' }),
    });
    if (!response.ok) return json({ error: 'The reminder email could not be sent. Please try again.' }, 502);
    const sentAt = new Date().toISOString();
    try { await stripe.checkout.sessions.update(session.id, { metadata: { reminder_sent_at: sentAt } }); }
    catch { console.error('Checkout reminder sent but timestamp could not be saved'); }
    return json({ success: true, sentAt });
  } catch {
    return json({ error: 'The reminder could not be sent. Please refresh and try again.' }, 502);
  }
});