# Customer app: website visits for manager Analytics

The manager app cannot read the customer project's built-in Lovable visitor analytics. It counts only page visits sent to the shared `track-storefront-visit` function. Historical built-in analytics cannot be backfilled through this connection.

Add this to the customer app's existing router/navigation handling so it runs once on the initial page load and once after every route change. Do not send manager-app visits.

```ts
import { supabase } from "@/integrations/supabase/client";

const visitSessionKey = "nera_visit_session";
let visitSessionId = sessionStorage.getItem(visitSessionKey);
if (!visitSessionId) {
  visitSessionId = crypto.randomUUID();
  sessionStorage.setItem(visitSessionKey, visitSessionId);
}

// Call this from the existing navigation effect, including the initial page load.
async function reportPageVisit(pathname: string) {
  const width = window.innerWidth;
  await supabase.functions.invoke("track-storefront-visit", {
    body: {
      sessionId: visitSessionId,
      path: pathname,
      referrerHost: document.referrer ? new URL(document.referrer).hostname : undefined,
      deviceType: width < 768 ? "mobile" : width < 1024 ? "tablet" : "desktop",
    },
  });
}
```

Use `location.pathname`, not the full URL, so search terms and checkout details are not collected. The session ID lives only in `sessionStorage`; no cookie is needed. Signed-in accounts are linked from the validated session automatically. Never send a user ID in the request body.

The manager Analytics page counts unique session IDs as visits and rows as page views for the selected period. Abandoned carts already synchronize through `abandoned_carts`; no cart-schema change is needed. Carts become eligible for follow-up after one hour without updates, and emails are sent only when the Owner clicks **Send reminder**.
