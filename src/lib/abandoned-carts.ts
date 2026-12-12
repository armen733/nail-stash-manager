export const ABANDONED_AFTER_MS = 60 * 60 * 1000;

export interface AbandonmentCartState {
  updated_at: string;
  converted_at: string | null;
  items: unknown;
}

export function isAbandonedCart(cart: AbandonmentCartState, now = new Date()): boolean {
  if (cart.converted_at || !Array.isArray(cart.items) || cart.items.length === 0) return false;
  const updatedAt = new Date(cart.updated_at).getTime();
  return Number.isFinite(updatedAt) && updatedAt <= now.getTime() - ABANDONED_AFTER_MS;
}
