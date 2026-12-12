export function isUnpaidPaymentSession(session: {mode: string | null; payment_status: string; status: string | null}): boolean {
  return session.mode === 'payment' && session.payment_status === 'unpaid' && (session.status === 'open' || session.status === 'expired');
}
