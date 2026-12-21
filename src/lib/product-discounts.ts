/** Name-based set protection is independent of the partner profit split. */
export function isUndiscountableProduct(product?: { name?: string | null; category?: string | null } | null): boolean {
  return product?.category === "NÉRA x OhLaLa" || (product?.name ?? "").normalize("NFC").toLowerCase().includes("néra set");
}