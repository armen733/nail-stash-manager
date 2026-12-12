import { test, expect } from 'bun:test';
import { checkoutReminderError, savedCheckoutItems } from './rules';
const now = Date.parse('2026-12-12T23:00:00Z');
const session = { mode: 'payment', payment_status: 'unpaid', status: 'expired', created: (now - 3600000) / 1000 };
test('manual reminders allow unpaid open and expired attempts after an hour', () => {
  expect(checkoutReminderError(session, now)).toBeNull();
  expect(checkoutReminderError({ ...session, status: 'open' }, now)).toBeNull();
});
test('paid or completed checkouts cannot be reminded', () => {
  expect(checkoutReminderError({ ...session, payment_status: 'paid' }, now)).not.toBeNull();
  expect(checkoutReminderError({ ...session, status: 'complete' }, now)).not.toBeNull();
});
test('fresh checkouts cannot be emailed yet', () => {
  expect(checkoutReminderError({ ...session, created: now / 1000 }, now)).not.toBeNull();
});
test('chunked metadata preserves exact product identities, quantities and unit prices', () => {
  const items = [{ id: '12345678-1234-1234-1234-123456789abc', q: 2, p: 7 }];
  const text = JSON.stringify(items);
  expect(savedCheckoutItems({ orderItems: text.slice(0, 30), orderItems_2: text.slice(30), orderItemsParts: '2' })).toEqual([{ id: items[0].id, quantity: 2, price: 7 }]);
});
test('incomplete metadata fails rather than sending incorrect products', () => {
  expect(() => savedCheckoutItems({ orderItems: '[', orderItemsParts: '2' })).toThrow();
});