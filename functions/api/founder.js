import { json, db } from './_lib.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const save = data => db(env, 'subscription?id=eq.1', 'PATCH', data);
    let [sub] = await db(env, 'subscription?id=eq.1&select=*');
    if (new Date(sub.locked_until) > new Date()) return json({ error: 'Too many wrong tries. Wait 15 minutes.' }, 429);
    if (!env.FOUNDER_PIN || body.pin !== env.FOUNDER_PIN) {
      const fails = sub.fails + 1;
      await save(fails >= 5 ? { fails: 0, locked_until: new Date(Date.now() + 9e5).toISOString() } : { fails });
      return json({ error: 'Wrong PIN.' }, 401);
    }
    if (sub.fails) await save({ fails: 0 });
    const test = String(env.PAY_SECRET_KEY || '').startsWith('sk_test_');

    if (body.action === 'fee' && Number(body.fee) >= 0) await save({ monthly_fee: Number(body.fee) });
    if (body.action === 'enforce') await save({ enforce: !sub.enforce });
    if (body.action === 'unlimited') await save({ unlimited: true, enforce: false });
    if (body.action === 'pay') {
      const months = Number(body.months);
      if (!Number.isInteger(months) || months < 1 || months > 60) return json({ error: 'Months must be 1 to 60.' }, 400);
      const today = new Date(Date.now() + 36e5).toISOString().slice(0, 10);
      const date = new Date(sub.paid_until > today ? sub.paid_until : today);
      const day = date.getUTCDate();
      date.setUTCMonth(date.getUTCMonth() + months);
      if (date.getUTCDate() !== day) date.setUTCDate(0);
      await save({ paid_until: date.toISOString().slice(0, 10) });
      await db(env, 'founder_payments', 'POST', { months, amount: months * sub.monthly_fee });
    }
    if (body.action === 'activate' && test && /^MG[A-F0-9]{12}$/.test(body.code))
      await db(env, `orders?code=eq.${body.code}&status=eq.unpaid`, 'PATCH', { status: 'paid', paid_at: new Date().toISOString() });

    [sub] = await db(env, 'subscription?id=eq.1&select=monthly_fee,paid_until,enforce,unlimited');
    const payments = await db(env, 'founder_payments?select=amount,created_at&order=created_at.desc&limit=1000');
    const since = prefix => payments.filter(p => p.created_at.startsWith(prefix)).reduce((sum, p) => sum + Number(p.amount), 0);
    const now = new Date().toISOString();
    const visits = await db(env, 'visits?select=visitor_id&order=day.desc&limit=1000');
    const orders = await db(env, 'orders?select=code,full_name,total,status&order=created_at.desc&limit=20');
    return json({ sub, month: since(now.slice(0, 7)), year: since(now.slice(0, 4)), visitors: new Set(visits.map(v => v.visitor_id)).size, orders, test });
  } catch {
    return json({ error: 'Server error. Run founder.sql and check the settings.' }, 500);
  }
}
