export const ABANDONED_AFTER_MS = 60 * 60 * 1000;
export const COMPLETED_ORDER_STATUSES = ["Confirmed", "Shipped", "Delivered", "Paid"] as const;

export interface AbandonmentCartState {
  updated_at: string;
  converted_at: string | null;
  items: unknown;
}

export interface RecoveryCartState {
  user_id: string | null;
  email: string | null;
  updated_at: string;
  converted_at: string | null;
}

export interface RecoveryOrder {
  profile_id: string | null;
  customer_email: string | null;
  created_at: string;
  status: string;
}

export function isAbandonedCart(cart: AbandonmentCartState, now = new Date()): boolean {
  if (cart.converted_at || !Array.isArray(cart.items) || cart.items.length === 0) return false;
  const updatedAt = new Date(cart.updated_at).getTime();
  return Number.isFinite(updatedAt) && updatedAt <= now.getTime() - ABANDONED_AFTER_MS;
}

export function findCartRecovery(cart: RecoveryCartState, orders: RecoveryOrder[]): string | null {
  if (cart.converted_at) return cart.converted_at;
  const updatedAt = new Date(cart.updated_at).getTime();
  if (!Number.isFinite(updatedAt)) return null;
  const email = cart.email?.trim().toLowerCase() || null;

  return orders
    .filter((order) => {
      if (!(COMPLETED_ORDER_STATUSES as readonly string[]).includes(order.status)) return false;
      if (new Date(order.created_at).getTime() <= updatedAt) return false;
      const sameAccount = !!cart.user_id && order.profile_id === cart.user_id;
      const sameEmail = !!email && order.customer_email?.trim().toLowerCase() === email;
      return sameAccount || sameEmail;
    })
    .map((order) => order.created_at)
    .sort()[0] || null;
}

export function filterUnrecovered<T extends RecoveryCartState>(attempts: T[], orders: RecoveryOrder[]): T[] {
  return attempts.filter((attempt) => !findCartRecovery(attempt, orders));
}
