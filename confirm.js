import { json, db, markPaid } from './_lib.js';

export async function onRequestPost({ request, env }) {
  try {
    if (env.TEMP_CONFIRM !== 'on') return json({ error: 'This tool is turned off.' }, 403);
    const body = await request.json().catch(() => ({}));
    const save = data => db(env, 'subscription?id=eq.1', 'PATCH', data);
    const [sub] = await db(env, 'subscription?id=eq.1&select=fails,locked_until');
    if (new Date(sub.locked_until) > new Date()) return json({ error: 'Too many wrong tries. Wait 15 minutes.' }, 429);
    if (!env.FOUNDER_PIN || body.pin !== env.FOUNDER_PIN) {
      const fails = sub.fails + 1;
      await save(fails >= 5 ? { fails: 0, locked_until: new Date(Date.now() + 9e5).toISOString() } : { fails });
      return json({ error: 'Wrong PIN.' }, 401);
    }
    if (sub.fails) await save({ fails: 0 });
    if (body.reference) {
      const [order] = await db(env, `orders?reference=eq.${encodeURIComponent(body.reference)}&status=eq.unpaid&select=reference,total`);
      if (!order) return json({ error: 'This order is not waiting for payment.' }, 409);
      await markPaid(env, { status: 'success', currency: 'NGN', reference: order.reference, amount: Math.round(order.total * 100) }, new URL(request.url).origin);
    }
    const orders = await db(env, 'orders?status=eq.unpaid&select=reference,code,full_name,phone,total,created_at&order=created_at.desc&limit=30');
    return json({ orders });
  } catch {
    return json({ error: 'Server error. Check database.sql and the settings.' }, 500);
  }
}
