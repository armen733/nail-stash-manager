import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'https://esm.sh/zod@3.23.8'

const VisitSchema = z.object({
  sessionId: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
  path: z.string().min(1).max(200).startsWith('/').refine((value) => !value.startsWith('//'), 'Invalid path'),
  referrerHost: z.string().max(200).regex(/^[A-Za-z0-9.-]+$/).optional(),
  deviceType: z.enum(['mobile', 'tablet', 'desktop', 'other']).optional(),
})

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
    const parsed = VisitSchema.safeParse(await req.json())
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // A visit can be anonymous. When the shopper is signed in, derive the account
    // from their validated token instead of trusting a user ID sent by the browser.
    let userId: string | null = null
    const authHeader = req.headers.get('Authorization')
    if (authHeader) {
      const userClient = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_ANON_KEY')!,
        { global: { headers: { Authorization: authHeader } } },
      )
      const { data } = await userClient.auth.getUser()
      userId = data.user?.id || null
    }

    const { error } = await admin.from('storefront_page_views').insert({
      session_id: parsed.data.sessionId,
      user_id: userId,
      path: parsed.data.path.split(/[?#]/, 1)[0] || '/',
      referrer_host: parsed.data.referrerHost || null,
      device_type: parsed.data.deviceType || null,
    })
    if (error) throw error

    return json({ success: true })
  } catch (error) {
    console.error('track-storefront-visit failed:', error)
    return json({ error: 'Could not record visit' }, 500)
  }
})
