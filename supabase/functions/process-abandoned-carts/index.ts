import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'https://esm.sh/zod@3.23.8'
import { hasLaterReminderPurchase } from '../_shared/reminder-recovery.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ONE_HOUR_MS = 60 * 60 * 1000
const RequestSchema = z.object({ cartId: z.string().uuid() })

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const authHeader = req.headers.get('Authorization') || ''
    const userClient = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData } = await userClient.auth.getUser()
    if (!userData.user) return json({ error: 'Not signed in' }, 401)

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    const { data: ownerRole } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', userData.user.id)
      .eq('role', 'Owner')
      .limit(1)
      .maybeSingle()
    if (!ownerRole) return json({ error: 'Only the Owner can send cart reminders' }, 403)

    const parsed = RequestSchema.safeParse(await req.json())
    if (!parsed.success) return json({ error: 'A valid cartId is required' }, 400)

    const { data: cart, error } = await admin
      .from('abandoned_carts')
      .select('id, user_id, email, name, items, total, updated_at, converted_at')
      .eq('id', parsed.data.cartId)
      .maybeSingle()
    if (error) throw error
    if (!cart) return json({ error: 'Cart not found' }, 404)
    if (cart.converted_at) return json({ error: 'This cart has already checked out' }, 400)
    if (!Array.isArray(cart.items) || cart.items.length === 0) return json({ error: 'This cart has no items' }, 400)
    if (new Date(cart.updated_at).getTime() > Date.now() - ONE_HOUR_MS) {
      return json({ error: 'A cart can be contacted after one hour without updates' }, 400)
    }
    if (!z.string().email().safeParse(cart.email).success) {
      return json({ error: 'This cart has no valid email address' }, 400)
    }
    if (await hasLaterReminderPurchase(admin, cart.email, cart.user_id, cart.updated_at)) {
      return json({ error: 'This customer already purchased after this cart. Refresh the list.' }, 409)
    }

    // Saved carts store image_url as null, so pull each product's own photo by ID (SKU as fallback).
    const productFields = 'id, sku, image_url, product_images(image_url, display_order)'
    const productImage = (product: any): string | undefined => {
      const gallery = Array.isArray(product?.product_images) ? product.product_images : []
      const first = [...gallery]
        .filter((image: any) => typeof image.image_url === 'string' && image.image_url.trim())
        .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))[0]
      return first?.image_url || product?.image_url || undefined
    }

    const ids = cart.items
      .map((item: any) => item.product_id)
      .filter((id: any) => typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id))
    const skus = cart.items
      .filter((item: any) => !item.product_id && typeof item.sku === 'string' && item.sku.trim())
      .map((item: any) => item.sku)

    const productsById = new Map<string, any>()
    const productsBySku = new Map<string, any>()
    try {
      const lookups = await Promise.all([
        ids.length ? admin.from('products').select(productFields).in('id', ids) : Promise.resolve({ data: [] as any[] }),
        skus.length ? admin.from('products').select(productFields).in('sku', skus) : Promise.resolve({ data: [] as any[] }),
      ])
      for (const result of lookups) if (result.error) throw result.error
      for (const product of lookups.flatMap((result: any) => result.data || [])) {
        productsById.set(String(product.id), product)
        if (typeof product.sku === 'string' && product.sku.trim()) productsBySku.set(product.sku, product)
      }
    } catch (e) {
      console.error('Abandoned-cart product photo lookup failed:', e)
    }

    const cartItems = cart.items.map((item: any) => {
      const product =
        (typeof item.product_id === 'string' ? productsById.get(item.product_id) : undefined) ||
        (typeof item.sku === 'string' ? productsBySku.get(item.sku) : undefined)
      return {
        name: item.product_name || item.name || 'Product',
        quantity: Number(item.quantity) || 1,
        price: Number(item.price) || 0,
        image_url:
          productImage(product) ||
          (typeof item.image_url === 'string' && item.image_url.trim() ? item.image_url : undefined),
      }
    })

    const emailResponse = await fetch(`${SUPABASE_URL}/functions/v1/send-transactional-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({
        type: 'abandoned_cart',
        email: cart.email,
        name: cart.name || 'there',
        cartItems,
        cartTotal: Number(cart.total) || 0,
        cartUrl: 'https://nerabeautyus.com/cart',
      }),
    })
    const emailResult = await emailResponse.json()
    if (!emailResponse.ok) {
      console.error('Abandoned-cart email failed:', emailResult)
      return json({ error: emailResult.error || 'The reminder email could not be sent' }, 502)
    }

    const sentAt = new Date().toISOString()
    const { error: updateError } = await admin
      .from('abandoned_carts')
      .update({ email_sent_at: sentAt })
      .eq('id', cart.id)
    if (updateError) throw updateError

    return json({ success: true, sentAt })
  } catch (error) {
    console.error('Manual abandoned-cart reminder failed:', error)
    return json({ error: 'The reminder email could not be sent' }, 500)
  }
})
