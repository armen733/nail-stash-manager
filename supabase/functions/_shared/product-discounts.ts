/** Resolve this rule from saved catalog products, never client-supplied names. */
export function isUndiscountableProduct(product?: { name?: string | null; category?: string | null } | null): boolean {
  return product?.category === "NÉRA x OhLaLa" || (product?.name ?? "").normalize("NFC").toLowerCase().includes("néra set");
}