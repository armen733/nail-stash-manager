import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14.21.0?deno-std=0.190.0'
import { z } from 'https://esm.sh/zod@3.23.8'
import { isUnpaidPaymentSession } from './rules.ts'

const schema = z.object({ start: z.string().datetime(), end: z.string().datetime(), cursor: z.string().regex(/^cs_[a-zA-Z0-9_]+$/).optional() }).refine(v => Date.parse(v.end) >= Date.parse(v.start) && Date.parse(v.end) - Date.parse(v.start) <= 366 * 86400000, 'Choose a range of up to one year')
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } })
    const { data: { user } } = await client.auth.getUser()
    if (!user) return json({ error: 'Not signed in' }, 401)
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: owner, error: roleError } = await admin.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'Owner').limit(1).maybeSingle()
    if (roleError || !owner) return json({ error: 'Only the Owner can view checkout sessions' }, 403)
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400)
    const key = Deno.env.get('STRIPE_SECRET_KEY')
    if (!key) return json({ error: 'Stripe is not configured' }, 503)
    const stripe = new Stripe(key, { apiVersion: '2023-10-16', httpClient: Stripe.createFetchHttpClient() })
    const page = await stripe.checkout.sessions.list({ limit: 20, created: { gte: Math.floor(Date.parse(parsed.data.start) / 1000), lte: Math.floor(Date.parse(parsed.data.end) / 1000) }, ...(parsed.data.cursor ? { starting_after: parsed.data.cursor } : {}) })
    const unpaid = page.data.filter(isUnpaidPaymentSession)
    const sessions = await Promise.all(unpaid.map(async s => {
      const items: { name: string; quantity: number; total: number }[] = []
      for await (const item of stripe.checkout.sessions.listLineItems(s.id, { limit: 100 })) {
        items.push({ name: item.description || 'Product', quantity: item.quantity || 1, total: (item.amount_total || 0) / 100 })
      }
      return { id: s.id, email: s.customer_details?.email || s.customer_email || null, name: s.customer_details?.name || null, created_at: new Date(s.created * 1000).toISOString(), status: s.status, total: (s.amount_total || 0) / 100, currency: s.currency || 'usd', items, reminder_sent_at: s.metadata?.reminder_sent_at || null }
    }))
    return json({ sessions, hasMore: page.has_more, cursor: page.has_more ? page.data[page.data.length - 1]?.id : null })
  } catch {
    return json({ error: 'Could not load Stripe checkout sessions. Please try again.' }, 502)
  }
})
