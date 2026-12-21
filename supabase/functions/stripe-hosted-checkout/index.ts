import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?deno-std=0.190.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { isUndiscountableProduct } from "../_shared/product-discounts.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  const requestId = crypto.randomUUID().slice(0, 8);
  console.log(`[${requestId}] stripe-hosted-checkout: Request received`);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log(`[${requestId}] Step 1: Checking Stripe key`);
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      console.error(`[${requestId}] Stripe key not configured`);
      return new Response(JSON.stringify({ error: "Stripe not configured" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }

    console.log(`[${requestId}] Step 2: Initializing Stripe client`);
    const stripe = new Stripe(stripeKey, { 
      apiVersion: "2023-10-16",
      maxNetworkRetries: 2,
    });

    console.log(`[${requestId}] Step 3: Initializing Supabase client`);
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    console.log(`[${requestId}] Step 4: Parsing request body`);
    let { items, customerEmail, customerName, customerPhone, metadata, taxAmount, shippingAmount, shippingZone, discountAmount, discountCode, discountPercent } = await req.json();
    console.log(`[${requestId}] Tax: ${taxAmount}, Shipping: ${shippingAmount}, Zone: ${shippingZone}, Discount: ${discountAmount ?? 0} (${discountCode || 'none'}), Phone: ${customerPhone || 'none'}`);

    if (!items?.length) {
      console.error(`[${requestId}] No items in request`);
      return new Response(JSON.stringify({ error: "No items" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }
    console.log(`[${requestId}] Items count: ${items.length}, Customer: ${customerEmail || 'guest'}`);

    // Stock check: block checkout when a product is out of stock or the cart asks for more than is available.
    const wanted = new Map<string, number>();
    for (const it of items) {
      const pid = it.id || it.product_id;
      if (pid) wanted.set(pid, (wanted.get(pid) || 0) + Number(it.quantity || 0));
    }
    if (wanted.size) {
      const { data: stockRows } = await supabase
        .from("products")
        .select("id, name, sku, stock_on_hand, stock_reserved, hidden_from_store")
        .in("id", [...wanted.keys()]);
      const problems = (stockRows || [])
        .map((p: any) => ({ p, available: p.hidden_from_store ? 0 : Math.max(0, Number(p.stock_on_hand ?? 0) - Number(p.stock_reserved ?? 0)), qty: wanted.get(p.id) || 0 }))
        .filter((x) => x.qty > x.available)
        .map((x) => ({ id: x.p.id, sku: x.p.sku, name: x.p.name, requested: x.qty, available: x.available }));
      if (problems.length) {
        const msg = problems.map((x) => x.available === 0
          ? `${x.name} (${x.sku}) is out of stock`
          : `Only ${x.available} left of ${x.name} (${x.sku})`).join("; ");
        console.warn(`[${requestId}] Stock check failed: ${msg}`);
        return new Response(JSON.stringify({ error: msg, code: "insufficient_stock", items: problems }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 409,
        });
      }
    }

    // Undiscountable categories: partner products are never discounted, so any
    // promo code only applies to the other items in the cart. Tax is recomputed
    // on the corrected (smaller) discount.
    if (Number(discountAmount ?? 0) > 0 && wanted.size) {
      const { data: catRows, error: categoryError } = await supabase
        .from("products")
        .select("id, name, category")
        .in("id", [...wanted.keys()]);
      if (categoryError) throw categoryError;
      const blocked = new Set((catRows || []).filter(isUndiscountableProduct).map((r: any) => r.id));
      if (blocked.size) {
        let fullSubtotal = 0;
        let eligibleSubtotal = 0;
        for (const it of items) {
          const line = Number(it.price || 0) * Number(it.quantity || 0);
          fullSubtotal += line;
          if (!blocked.has(it.id || it.product_id)) eligibleSubtotal += line;
        }
        const requested = Number(discountAmount);
        const pct = Number(discountPercent) > 0 ? Number(discountPercent) : (fullSubtotal > 0 ? (requested / fullSubtotal) * 100 : 0);
        const allowed = Math.min(requested, Math.round(eligibleSubtotal * pct) / 100);
        if (allowed < requested - 0.005) {
          console.log(`[${requestId}] Undiscountable items in cart: discount ${requested} -> ${allowed}`);
          discountAmount = allowed;
          if (allowed <= 0) { discountCode = ""; discountPercent = 0; }
          taxAmount = Math.round((fullSubtotal - allowed) * 0.095 * 100) / 100;
        }
      }
    }

    console.log(`[${requestId}] Step 5: Checking auth`);
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const { data, error: authError } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
      if (authError) {
        console.warn(`[${requestId}] Auth error (non-fatal): ${authError.message}`);
      }
      userId = data.user?.id ?? null;
    }
    console.log(`[${requestId}] User ID: ${userId || 'anonymous'}`);

    console.log(`[${requestId}] Step 6: Finding or creating Stripe customer`);
    let customerId: string | undefined;
    if (customerEmail) {
      try {
        const customers = await stripe.customers.list({ email: customerEmail, limit: 1 });
        if (customers.data.length > 0) {
          customerId = customers.data[0].id;
          console.log(`[${requestId}] Found existing customer: ${customerId}`);
          // Update phone if provided and missing/different
          if (customerPhone && customers.data[0].phone !== customerPhone) {
            try {
              await stripe.customers.update(customerId, { phone: customerPhone });
              console.log(`[${requestId}] Updated customer phone`);
            } catch (e) {
              console.warn(`[${requestId}] Phone update failed (non-fatal)`);
            }
          }
        } else {
          const customer = await stripe.customers.create({ 
            email: customerEmail, 
            name: customerName,
            phone: customerPhone || undefined,
          });
          customerId = customer.id;
          console.log(`[${requestId}] Created new customer: ${customerId}`);
        }
      } catch (customerErr) {
        console.error(`[${requestId}] Customer lookup/create failed: ${customerErr instanceof Error ? customerErr.message : customerErr}`);
        // Continue without customer - not fatal
      }
    }

    console.log(`[${requestId}] Step 7: Building line items`);
    const lineItems = items.map((item: any) => ({
      price_data: {
        currency: "usd",
        product_data: { name: item.name, images: item.image ? [item.image] : [] },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    }));

    if (taxAmount && Number(taxAmount) > 0) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: { name: "Sales Tax (9.5%)" },
          unit_amount: Math.round(Number(taxAmount) * 100),
        },
        quantity: 1,
      });
    }

    if (shippingAmount && Number(shippingAmount) > 0) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: { name: `Shipping${shippingZone ? ` (${shippingZone})` : ""}` },
          unit_amount: Math.round(Number(shippingAmount) * 100),
        },
        quantity: 1,
      });
    }

    // Order items for stock reduction. Stripe limits each metadata value to 500
    // chars, so the JSON is split across orderItems, orderItems_2, orderItems_3...
    // (product names are looked up from the catalog when the order is created).
    const orderItems = items.map((item: any) => ({
      id: item.id,
      q: item.quantity,
      p: item.price,
    }));
    const orderItemsFull = JSON.stringify(orderItems);
    const CHUNK = 490;
    const itemChunks: Record<string, string> = {};
    const partCount = Math.max(1, Math.ceil(orderItemsFull.length / CHUNK));
    for (let i = 0; i < partCount; i++) {
      itemChunks[i === 0 ? "orderItems" : `orderItems_${i + 1}`] = orderItemsFull.slice(i * CHUNK, (i + 1) * CHUNK);
    }
    if (partCount > 1) itemChunks.orderItemsParts = String(partCount);
    if (partCount > 40) throw new Error("Too many items in cart");
    console.log(`[${requestId}] Order items JSON length: ${orderItemsFull.length}, parts: ${partCount}`);

    const origin = req.headers.get("origin") || "https://nail-boutique-shop.lovable.app";
    console.log(`[${requestId}] Origin: ${origin}`);

    // Step 7b: Turn the applied discount into a one-off Stripe coupon so the
    // amount charged matches the discounted total shown at checkout.
    let discounts: any[] | undefined;
    const discountValue = Number(discountAmount ?? 0);
    if (discountValue > 0) {
      try {
        const coupon = await stripe.coupons.create({
          amount_off: Math.round(discountValue * 100),
          currency: "usd",
          duration: "once",
          name: discountCode
            ? `${discountCode}${discountPercent ? ` (${discountPercent}% off)` : ""}`
            : "Discount",
        });
        discounts = [{ coupon: coupon.id }];
        console.log(`[${requestId}] Applied coupon ${coupon.id} for -$${discountValue}`);
      } catch (couponErr) {
        console.error(`[${requestId}] Coupon creation failed: ${couponErr instanceof Error ? couponErr.message : couponErr}`);
        throw couponErr;
      }
    }

    console.log(`[${requestId}] Step 8: Creating Stripe checkout session`);
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : customerEmail,
      line_items: lineItems,
      ...(discounts ? { discounts } : {}),
      mode: "payment",
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout`,
      billing_address_collection: "required",
      phone_number_collection: { enabled: true },
      // Shipping address NOT collected here — already provided & validated in customer app.
      // Prevents users from swapping to an international address after qualifying for local free shipping.
      metadata: { 
        ...(metadata || {}), 
        userId: userId || "",
        ...itemChunks,
        taxAmount: String(taxAmount ?? 0),
        shippingAmount: String(shippingAmount ?? 0),
        shippingZone: shippingZone || "",
        discountAmount: String(discountValue),
        discountCode: discountCode || "",
      },
    });

    console.log(`[${requestId}] Success: Session created ${session.id}`);
    return new Response(JSON.stringify({ url: session.url, sessionId: session.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    const errorStack = err instanceof Error ? err.stack : undefined;
    console.error(`[${requestId}] Fatal error: ${errorMessage}`);
    if (errorStack) {
      console.error(`[${requestId}] Stack: ${errorStack}`);
    }
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
