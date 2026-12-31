import { json, db } from './_lib.js';
import { sendMail } from './mail.js';

const FIELDS = 'code,status,total,full_name,email,phone,state,lga,address,created_at,order_items(name,price,quantity)';
const valid = code => /^MG[A-F0-9]{12}$/.test(code);

export async function onRequestGet({ request, env }) {
  const code = (new URL(request.url).searchParams.get('code') || '').trim().toUpperCase();
  if (!valid(code)) return json({ error: 'That order code is not correct.' }, 400);
  try {
    const [order] = await db(env, `orders?code=eq.${code}&status=neq.unpaid&select=${FIELDS}`);
    return order ? json({ order }) : json({ error: 'No paid order found with that code.' }, 404);
  } catch {
    return json({ error: 'Server error. Please try again.' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    if (body.action === 'confirm') {
      const code = String(body.code || '').toUpperCase();
      if (!valid(code)) return json({ error: 'That order code is not correct.' }, 400);
      const rows = await db(env, `orders?code=eq.${code}&status=eq.sent`, 'PATCH', { status: 'received', received_at: new Date().toISOString() });
      if (rows.length) await sendMail(env, new URL(request.url).origin, rows[0], 'Order received: ' + code, 'You confirmed that you received your order. Thank you!');
      return rows.length ? json({ ok: true }) : json({ error: 'This order cannot be confirmed now.' }, 409);
    }
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(email) || !/^\+?\d{10,15}$/.test(phone)) return json({ error: 'Enter the email and phone you used to order.' }, 400);
    const orders = await db(env, `orders?email=eq.${encodeURIComponent(email)}&phone=eq.${encodeURIComponent(phone)}&status=neq.unpaid&select=code&order=created_at.desc&limit=30`);
    return orders.length ? json({ codes: orders.map(o => o.code) }) : json({ error: 'No paid order found.' }, 404);
  } catch {
    return json({ error: 'Server error. Please try again.' }, 500);
  }
}
