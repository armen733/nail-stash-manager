// Existence queries avoid truncating a customer's later purchases at the row cap.
export async function hasLaterReminderPurchase(admin: any, email: string, userId: string | null, createdAt: string): Promise<boolean> {
  const pattern = email.trim().replace(/[\\%_]/g, '\\$&');
  const { data: profiles, error: profileError } = await admin.from('profiles').select('id').ilike('email', pattern);
  if (profileError) throw profileError;
  const ids = [...new Set([userId, ...(profiles || []).map((p: any) => p.id)].filter(Boolean))];
  const base = () => admin.from('orders').select('id').in('status', ['Confirmed', 'Shipped', 'Delivered', 'Paid']).gt('created_at', createdAt).limit(1);
  const results = await Promise.all([
    base().ilike('customer_email', pattern),
    ...(ids.length ? [base().in('profile_id', ids)] : []),
  ]);
  for (const result of results) if (result.error) throw result.error;
  return results.some(result => result.data?.length > 0);
}