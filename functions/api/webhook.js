import { json, markPaid } from './_lib.js';

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  const encoder = new TextEncoder();
  if (!env.PAY_SECRET_KEY) return json({ ok: false }, 500);
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.PAY_SECRET_KEY), { name: 'HMAC', hash: 'SHA-512' }, false, ['verify']);
  const given = request.headers.get('x-paystack-signature') || '';
  const bytes = new Uint8Array((given.match(/[0-9a-f]{2}/gi) || []).map(h => parseInt(h, 16)));
  if (!await crypto.subtle.verify('HMAC', key, bytes, encoder.encode(raw))) return json({ ok: false }, 401);
  try {
    const event = JSON.parse(raw);
    if (event.event === 'charge.success') await markPaid(env, event.data, new URL(request.url).origin);
    return json({ ok: true });
  } catch {
    return json({ ok: false }, 500);
  }
}
