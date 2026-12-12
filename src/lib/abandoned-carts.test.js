import { expect, test } from "bun:test";
import { filterUnrecovered, findCartRecovery, isAbandonedCart } from "./abandoned-carts";

const now = new Date("2026-12-12T20:00:00.000Z");
const cart = {
  user_id: "customer-1",
  email: "Customer@Example.com",
  converted_at: null,
  items: [{ product_id: "product-1", quantity: 1 }],
  updated_at: "2026-12-12T18:00:00.000Z",
};
const laterOrder = {
  profile_id: "customer-1",
  customer_email: "different@example.com",
  created_at: "2026-12-12T19:00:00.000Z",
  status: "Confirmed",
};

test("a non-empty cart is not abandoned before one full hour without updates", () => {
  expect(isAbandonedCart({ ...cart, updated_at: "2026-12-12T19:00:00.001Z" }, now)).toBe(false);
});

test("a non-empty cart becomes abandoned exactly one hour after its last update", () => {
  expect(isAbandonedCart({ ...cart, updated_at: "2026-12-12T19:00:00.000Z" }, now)).toBe(true);
});

test("a checked-out cart is not abandoned even after one hour", () => {
  expect(isAbandonedCart({ ...cart, converted_at: "2026-12-12T19:30:00.000Z" }, now)).toBe(false);
});

test("an empty cart is not abandoned", () => {
  expect(isAbandonedCart({ ...cart, items: [] }, now)).toBe(false);
});

test("any later completed order from the same account marks the cart purchased", () => {
  expect(findCartRecovery(cart, [laterOrder])).toBe(laterOrder.created_at);
});

test("a later completed order matches the customer email without regard to capitalization", () => {
  const order = { ...laterOrder, profile_id: null, customer_email: "customer@example.com" };
  expect(findCartRecovery({ ...cart, user_id: null }, [order])).toBe(order.created_at);
});

test("an order before the latest cart update does not mark the newer cart purchased", () => {
  expect(findCartRecovery(cart, [{ ...laterOrder, created_at: "2026-12-12T17:00:00.000Z" }])).toBe(null);
});

test("a Draft order does not mark a cart purchased", () => {
  expect(findCartRecovery(cart, [{ ...laterOrder, status: "Draft" }])).toBe(null);
});

test("another customer's later order does not mark the cart purchased", () => {
  const order = { ...laterOrder, profile_id: "customer-2", customer_email: "other@example.com" };
  expect(findCartRecovery(cart, [order])).toBe(null);
});

test("an existing checkout timestamp is preserved", () => {
  expect(findCartRecovery({ ...cart, converted_at: "2026-12-12T18:30:00.000Z" }, [laterOrder])).toBe("2026-12-12T18:30:00.000Z");
});

test("follow-up hides every earlier abandonment after any later purchase, regardless of items", () => {
  const attempts = [cart, { ...cart, updated_at: "2026-12-12T17:00:00.000Z", items: [{ product_id: "other-product" }] }];
  expect(filterUnrecovered(attempts, [laterOrder])).toEqual([]);
});

test("follow-up keeps customers with no later purchase and new abandonments after a purchase", () => {
  const newCart = { ...cart, updated_at: "2026-12-12T19:30:00.000Z" };
  const otherCart = { ...cart, user_id: "customer-2", email: "other@example.com" };
  expect(filterUnrecovered([cart, newCart, otherCart], [laterOrder])).toEqual([newCart, otherCart]);
});
