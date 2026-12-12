import { expect, test } from "bun:test";
import { isAbandonedCart } from "./abandoned-carts";

const now = new Date("2026-12-12T20:00:00.000Z");
const cart = {
  converted_at: null,
  items: [{ product_id: "product-1", quantity: 1 }],
};

test("a non-empty cart is not abandoned before one full hour without updates", () => {
  expect(isAbandonedCart({ ...cart, updated_at: "2026-12-12T19:00:00.001Z" }, now)).toBe(false);
});

test("a non-empty cart becomes abandoned exactly one hour after its last update", () => {
  expect(isAbandonedCart({ ...cart, updated_at: "2026-12-12T19:00:00.000Z" }, now)).toBe(true);
});

test("a checked-out cart is not abandoned even after one hour", () => {
  expect(isAbandonedCart({ ...cart, updated_at: "2026-12-12T18:00:00.000Z", converted_at: "2026-12-12T19:30:00.000Z" }, now)).toBe(false);
});

test("an empty cart is not abandoned", () => {
  expect(isAbandonedCart({ ...cart, items: [], updated_at: "2026-12-12T18:00:00.000Z" }, now)).toBe(false);
});
