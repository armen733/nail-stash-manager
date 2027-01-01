# Project Architecture Rules

- Shipping labels are fetched through the authenticated `shippo-label` function instead of opening Shippo URLs directly, because browser privacy tools can block Shippo-hosted label links.
- Shipping-label authorization uses `public.user_roles`; never authorize from browser state or the legacy profile role alone.
- Confirmation emails resolve photos and SKUs from saved order-item product IDs, with identity-preserving legacy fallbacks, because product names are shared across variants.
- Drill-bit dimensions use category_attributes with the existing diameter key and optional head_length/total_length keys; normalize legacy mm suffixes and decimal commas to preserve measurements when editing.
- Warehouse location logos live in `stock_locations.logo_url` (uploaded to the public `brand-assets` bucket) and render ahead of the type-specific fallback icons; when a new `location_type` value is added, update every location-type union and icon map so no screen renders an undefined icon.
- Discount protection uses saved catalog identity: OhLaLa category and names containing NÉRA Set are excluded in manual orders, hosted checkout, bulk sale preview/write, and report allocation; set protection never implies partner cost or payout rules.
- Partner sales reports share the inventory analytics status set, including saved manual Draft orders, because those orders already reduce stock on creation.
- Partner report windows bind Print and Back listeners from the opening app and open generated, image-embedded PDFs for printing; inherited CSP blocks inline handlers and iOS HTML printing can expose the opener URL despite zero page margins.
- Dashboard statistics and category drill-down sale queries use stable ID-ordered pagination through fetchAllRows, because the Data API caps each response at 1,000 rows and silently omits later sales otherwise.

- Manager-only data is gated by `public.is_manager()` (Owner in `user_roles`); customer-app users get only own-row policies, because customer accounts share this backend and some carry the legacy Sales Rep role.
- Automatic bulk sales update `products.price_usd` through the Owner-checked bulk-discount functions and save original prices in the bulk-sale tables, because the separate customer app reads product prices directly and ended sales must not overwrite later manual edits. Storefronts read active comparisons through `get_active_bulk_product_discounts`, which hides ended sales and manually changed prices without exposing manager history.
- The public `meta-product-feed` function uses the anonymous catalog role and an explicit product-field allowlist, with stable pagination and SKU IDs matching the customer checkout, so Meta can fetch catalog CSV without accessing private manager or customer records.
- Products can be hidden from the customer app via `products.hidden_from_store`; the Meta feed and website checkout enforce it server-side, because the storefront is a separate project.
- Product edits preserve saved sibling membership by default; explicit removal saves a null sibling_group_id on that product only, so other members and stock remain unchanged.
- Ambassador gift packages are created through `create_ambassador_shipment`, which snapshots cost/retail and deducts stock with 'adjustment' movements (not 'sale'), so free items never count as revenue; `shippo-label` accepts `ambassador_shipment_id` (Owner only) instead of `order_id`.
- Ambassador codes reuse the referrers system via `ambassadors.referrer_id` (10% commission, 10% shopper discount), so the existing order trigger records their commissions and Promotions can link codes to them.
- Customer website visits arrive through `track-storefront-visit` and are stored in `storefront_page_views`, because the manager project cannot read the separate customer project's built-in visitor analytics.

- Imported daily website totals stay in storefront_daily_history, separate from live sessions, because partial-day overlap cannot be deduplicated from aggregates.
- Stripe checkout history is read-only, Owner-authorized in storefront-checkout-sessions, loads when Customer Website opens with explicit cursor paging and customer recovery matched against completed orders; never send reminder emails on report load.

- Customer Website follow-up lists share filterUnrecovered and exclude any attempt followed by a completed purchase from that account or email; render Stripe rows only after customer/order lookup succeeds to avoid briefly showing recovered customers.
- Checkout reminders use the Owner-only send-checkout-reminder function with a Stripe session ID, server-resolved items and persisted Stripe reminder timestamps; both reminder senders recheck later purchases immediately before sending, because the visible list can become stale.

- Partner payments snapshot exact sale lines in partner_payouts.sale_lines through the Owner-checked mark_partner_sales_paid operation; unpaid reports use get_partner_sale_lines rather than the latest payment timestamp, so paying selected dates cannot clear other dates or duplicate a settlement.
