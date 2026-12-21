import { describe, expect, test } from "bun:test";
import { isUndiscountableProduct } from "./product-discounts";
import { isUndiscountableProduct as checkoutRule } from "../../supabase/functions/_shared/product-discounts";
import { getBulkDiscountTargets } from "./bulk-product-discount";

describe("protected product discounts", () => {
  for (const rule of [isUndiscountableProduct, checkoutRule]) {
    test(`${rule === checkoutRule ? "checkout" : "manager"} protects sets by name, without blocking regular products`, () => {
      expect(rule({ name: "NÉRA Set — Starter", category: "Nail Drill Bits" })).toBe(true);
      expect(rule({ name: "Professional néra set", category: "Brushes" })).toBe(true);
      expect(rule({ name: "NE\u0301RA Set — Pro" })).toBe(true);
      expect(rule({ name: "Oil", category: "NÉRA x OhLaLa" })).toBe(true);
      expect(rule({ name: "Regular drill bit", category: "Nail Drill Bits" })).toBe(false);
      expect(rule(null)).toBe(false);
    });
  }
  test("all-products and category sales both exclude named sets", () => {
    const products = [{ name: "NÉRA Set Pro", category: "Brushes" }, { name: "Oval Brush", category: "Brushes" }];
    expect(getBulkDiscountTargets(products, [])).toEqual([products[1]]);
    expect(getBulkDiscountTargets(products, ["Brushes"])).toEqual([products[1]]);
  });
  test("mixed manual order discount base excludes sets and OhLaLa", () => {
    const lines = [{ name: "NÉRA Set", category: "Brushes", total: 80 }, { name: "Oil", category: "NÉRA x OhLaLa", total: 20 }, { name: "Brush", category: "Brushes", total: 50 }];
    const base = lines.filter(p => !isUndiscountableProduct(p)).reduce((sum, p) => sum + p.total, 0);
    expect(base * 0.3).toBe(15);
    expect(Math.min(base, 100)).toBe(50);
  });
});