import { sendMail } from './mail.js';

export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

export async function db(env, path, method = 'GET', body) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/' + path, {
    method,
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: body && JSON.stringify(body)
  });
  if (!res.ok) throw new Error('Database ' + res.status);
  return res.json();
}

export async function paystack(env, path, body) {
  const res = await fetch('https://api.paystack.co' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + env.PAY_SECRET_KEY, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  return res.json();
}

export async function markPaid(env, payment, origin) {
  if (payment.status !== 'success' || payment.currency !== 'NGN') return;
  const ref = encodeURIComponent(payment.reference);
  const [order] = await db(env, `orders?reference=eq.${ref}&select=id,total,status`);
  if (!order || order.status !== 'unpaid' || payment.amount < Math.round(order.total * 100)) return;
  const [paid] = await db(env, `orders?id=eq.${order.id}&status=eq.unpaid`, 'PATCH', { status: 'paid', paid_at: new Date().toISOString() });
  if (!paid) return;
  const items = await db(env, `order_items?order_id=eq.${paid.id}&select=name,price,quantity`).catch(() => null);
  await sendMail(env, origin, paid, 'Payment received: ' + paid.code, 'We have received your payment. Your slip is attached.', items);
}
