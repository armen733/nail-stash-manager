export function checkoutReminderError(session: { mode: string | null; payment_status: string; status: string | null; created: number }, now = Date.now()): string | null {
  if (session.mode !== 'payment' || session.payment_status !== 'unpaid' || !['open', 'expired'].includes(session.status || '')) return 'This checkout is no longer an unpaid purchase';
  if (session.created * 1000 > now - 3600000) return 'A checkout can be contacted after one hour';
  return null;
}

export function savedCheckoutItems(metadata: Record<string, string>): { id: string; quantity: number; price: number }[] {
  if (!metadata.orderItems) return [];
  const count = Number(metadata.orderItemsParts || 1);
  if (!Number.isInteger(count) || count < 1 || count > 40) throw new Error('Invalid saved checkout items');
  let text = metadata.orderItems;
  for (let i = 2; i <= count; i++) {
    if (!metadata[`orderItems_${i}`]) throw new Error('Missing saved checkout items');
    text += metadata[`orderItems_${i}`];
  }
  const items = JSON.parse(text);
  if (!Array.isArray(items) || !items.length) throw new Error('No saved products in this checkout');
  return items.map(item => {
    const id = item.product_id || item.id;
    const quantity = Number(item.quantity ?? item.q);
    const price = Number(item.price ?? item.p);
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id) || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(price) || price < 0) throw new Error('Invalid saved checkout product');
    return { id, quantity, price };
  });
}