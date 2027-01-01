# OhLaLa selected-date payments
- [x] Add selected-date payment with exact settled-sale snapshots and preserve other unpaid dates.
- [x] Align reports and exports with shared settled-sale lookup. Live December totals and rejection rules verified; simulated payment leaves other dates owed and disables duplicates. Phone layout and report picker checked; no real payment recorded.

# December 28 product corrections
- [x] Apply and verify 26 product copy/shape instructions plus BRDOT122 bristle clearing and three missing descriptions; 30 exact SKU matches, zero requested or unrelated-field mismatches. Shapes updated in both saved locations; Pear choice added.
- [ ] Hide empty Bristle Material rows on the separate customer website — requires a change in that project; this manager does not render a Bristle Material detail row.

# SKU shape corrections
- [x] Verified all 108 exact-SKU instructions: 103 shapes already matched, three shapes changed, and DDB078/DDB061 names/descriptions updated. Added Pointed Bullet choice; zero requested-field mismatches or unrelated product-field changes.

# SKU copy updates
- [x] Apply the two supplied files by exact SKU: 197 products updated, none skipped; preserve every dash-marked field, add missing Shape options, and set DDB122/DDB126 Material to Diamond. Verification found zero requested-field mismatches and zero unrelated product-field changes; DDB109 already contained the requested Fine Grit (Red) phrase.

# Product sets discount protection
- [x] Exclude names containing NÉRA Set from manual order discounts, website checkout discounts, and automatic bulk sales; preserve OhLaLa exclusions and regular-product eligibility. Nine rule tests passed; live sale functions and checkout protection deployed. No matching catalog products exist yet, so a real set purchase was not tested.

# Checkout reminder emails
- [x] Add direct manual product-template reminders to unpaid Stripe checkouts, with sent feedback and later-purchase protection.
- [x] Verify rules, deployment and the phone action without contacting real customers; browser send/success/error checks use mocked delivery, and unsigned endpoint access is rejected. Real email delivery was not exercised.

# Abandoned follow-up only
- [x] Hide customers who bought later from checkout and cart lists and remove Purchased views; 12 rule tests passed and browser verified 7 recovered attempts hidden, 10 waiting checkouts shown, carts retained and phone layout fitting.

# Customer checkout visibility
- [x] Automatically load unpaid checkouts when Customer Website opens; browser verified 17 sessions across all pages, matched customer names/profile links, current carts and phone layout without sending emails.

# Imported storefront analytics
- [x] Import and validate all daily CSV totals without inventing sessions.
- [x] Show selected-period historical visits separately from live visits and preserve source caveats; browser confirmed 2,097 visits and 4,881 views for Last 60 Days.
- [x] Verify read-only Stripe checkout history: all pages loaded 17 unpaid sessions, later-purchase badges and email links rendered; unsigned access rejected and phone layout checked.

# Customer profile return navigation
- [x] Keep a clear Back to Analytics action in the customer profile and on Customers after the profile closes; both browser flows passed.

# Analytics periods
- [x] Add Last 60 Days to Analytics with today plus the preceding 59 days, comparisons, and report labels; date test and browser selection passed.

# Customer website visits and abandoned carts
- [x] Collapse all Customer Website details behind an accessible dropdown while retaining a compact visits/carts summary.
- [x] Keep the customer website visit number visible; it currently reads 0 because the customer app has not sent visit reports.
- [x] Mark carts as purchased after any later completed order from the same customer, and stop counting them as waiting; verified 29 waiting and 1 purchased.
- [x] Link each account-backed cart directly to that customer's profile; verified the profile opens and purchased carts have no Send button.
- [x] Add selected-period customer website visit counts to Analytics without mixing in manager-app traffic.
- [x] Show carts inactive for one hour with customer account/contact details and cart contents.
- [x] Add manual abandoned-cart reminder emails and record when each reminder is sent.
- [x] Verify the analytics section and document the customer-app changes; one test visit appeared correctly and was removed, and 30 real carts totaling $1,501.90 rendered without phone overflow.
- [x] Customer app is sending live visits; historical daily aggregates supplied separately by the owner.

# Instagram product feed
- [x] Deploy the customer app's public catalog feed with signed-out access.
- [x] Test feed rules (9 passing tests) and verify the live CSV contains 247 unique products, prices, and availability without private fields; anonymous GET/HEAD return 200 and POST returns 405.

# Bulk product discounts
- [x] Add automatic percentage discounts for all products or selected categories, excluding NÉRA x OhLaLa.
- [x] Save original prices and restore them safely when a sale ends.
- [x] Verify category selection, price previews, sale history, and phone layout without changing live product prices; applying/ending a real sale remains untested.
- [x] Share active sale names and original/discounted prices with the customer app and document its crossed-out-price display; verified anonymously with no live sale, while the separate customer app's UI remains unchanged.

# Drill-bit measurements
- [x] Update field labels and add optional length fields.
- [x] Save numeric millimeter values and display product dimensions.
- [x] Verify fields and product details.
# OhLaLa partner logo
- [x] Add a partner location type and the OhLaLa location.
- [x] Store and display the partner logo on warehouse screens.
- [x] Verify the logo renders in the list and location detail.
# OhLaLa no-discount rule
- [x] Block promo discounts on the OhLaLa category at payment.
- [ ] Customer app note (hide/ignore discount on these items) — waits on user pasting it.
# OhLaLa print report
- [x] Diagnose and correct missing sales in partner reports.
- [x] Add a mobile-safe return action to the print window, hidden on paper.
- [x] Verify the report and return action with saved orders.

# Complete Dashboard statistics
- [x] Remove row-limit truncation from Dashboard statistics and related category drill-downs.
- [x] Test pagination and compare the OhLaLa totals with saved sales: 14 units, 8 products, $247.50 in October.
- [ ] Verify the Dashboard breakdown signed in as a manager — the requesting user's account redirects to Orders; waiting for the intended manager account.

# Category breakdown phone layout
- [x] Keep category totals and per-product sales/profit inside the phone screen without changing data or photos.
- [x] Verify isolated layout at 320px, 390px, and desktop widths with no clipped amounts; live manager-screen check remains blocked by the current account's access above.

# OhLaLa report Print button
- [x] Replace inline report handlers with directly attached Print and Back actions.
- [x] Verify both report options invoke printing and Back closes the report, using saved products in an isolated signed-in report; native iPhone print dialog remains unverified.

# OhLaLa document privacy
- [x] Replace browser-page printing with a generated PDF so browser footers cannot expose the app address.
- [x] Verify both PDF reports contain no app URLs and retain product information and totals; native iPhone printing remains unverified.
