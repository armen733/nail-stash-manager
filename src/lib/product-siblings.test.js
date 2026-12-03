import { expect, test } from "bun:test";
import { preservedSiblingGroup } from "./product-siblings";

test("removing a sibling clears only that product's group membership", () => {
  const products = [
    { id: "wrong-bit", sibling_group_id: "bits-group", stock_on_hand: 5 },
    { id: "correct-bit", sibling_group_id: "bits-group", stock_on_hand: 8 },
  ];
  const updated = products.map(product => product.id === "wrong-bit"
    ? { ...product, sibling_group_id: preservedSiblingGroup("remove", product.sibling_group_id) }
    : product);
  expect(updated).toEqual([
    { id: "wrong-bit", sibling_group_id: null, stock_on_hand: 5 },
    { id: "correct-bit", sibling_group_id: "bits-group", stock_on_hand: 8 },
  ]);
});

test("ordinary edits preserve the saved sibling group", () => {
  expect(preservedSiblingGroup("none", "bits-group")).toBe("bits-group");
  expect(preservedSiblingGroup("none", null)).toBeNull();
});