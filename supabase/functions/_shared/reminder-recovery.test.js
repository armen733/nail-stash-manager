import { test, expect } from 'bun:test';
import { hasLaterReminderPurchase } from './reminder-recovery';

function client({ emailMatch = false, accountMatch = false, fail = false } = {}) {
  const calls = [];
  const admin = { from(table) {
    const filters = [];
    const query = {
      select() { return query; },
      ilike(key, value) { filters.push(['ilike', key, value]); return query; },
      in(key, value) { filters.push(['in', key, value]); return query; },
      gt(key, value) { filters.push(['gt', key, value]); return query; },
      limit(value) { filters.push(['limit', value]); return query; },
      then(resolve) {
        calls.push({ table, filters });
        if (table === 'profiles') return Promise.resolve({ data: [{ id: 'matched-account' }], error: fail ? new Error('Lookup failed') : null }).then(resolve);
        const match = filters.some(f => f[1] === 'customer_email') ? emailMatch : accountMatch;
        return Promise.resolve({ data: match ? [{ id: 'purchase' }] : [], error: null }).then(resolve);
      },
    };
    return query;
  } };
  return { admin, calls };
}
test('later completed purchases matched by email block reminder sending', async () => {
  const { admin, calls } = client({ emailMatch: true });
  expect(await hasLaterReminderPurchase(admin, 'Buyer@Example.com', null, '2026-12-12T10:00:00Z')).toBe(true);
  for (const call of calls.filter(c => c.table === 'orders')) {
    expect(call.filters).toContainEqual(['gt', 'created_at', '2026-12-12T10:00:00Z']);
    expect(call.filters).toContainEqual(['in', 'status', ['Confirmed', 'Shipped', 'Delivered', 'Paid']]);
  }
});
test('a later purchase matched by account also blocks the reminder', async () => {
  const { admin, calls } = client({ accountMatch: true });
  expect(await hasLaterReminderPurchase(admin, 'buyer@example.com', 'checkout-account', '2026-12-12T10:00:00Z')).toBe(true);
  expect(calls.find(c => c.filters.some(f => f[1] === 'profile_id')).filters).toContainEqual(['in', 'profile_id', ['checkout-account', 'matched-account']]);
});
test('no later completed purchase allows manual follow-up', async () => {
  const { admin } = client();
  expect(await hasLaterReminderPurchase(admin, 'buyer@example.com', null, '2026-12-12T10:00:00Z')).toBe(false);
});
test('failed recovery lookup refuses to send instead of assuming no purchase', async () => {
  const { admin } = client({ fail: true });
  await expect(hasLaterReminderPurchase(admin, 'buyer@example.com', null, '2026-12-12T10:00:00Z')).rejects.toThrow('Lookup failed');
});