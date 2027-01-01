import { json, db, paystack, markPaid } from './_lib.js';

export async function onRequestGet({ request, env }) {
  const reference = new URL(request.url).searchParams.get('reference');
  if (!reference) return json({ country: request.cf?.country || '' });
  if (!/^[A-Za-z0-9-]{10,60}$/.test(reference)) return json({ error: 'Invalid reference' }, 400);
  try {
    const path = `orders?reference=eq.${reference}&select=code,status,total`;
    let [order] = await db(env, path);
    if (!order) return json({ error: 'Order not found' }, 404);
    if (order.status === 'unpaid') {
      const check = await paystack(env, '/transaction/verify/' + reference);
      if (check.data) await markPaid(env, check.data, new URL(request.url).origin);
      [order] = await db(env, path);
    }
    return json(order);
  } catch {
    return json({ error: 'Could not check the payment' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const text = (key, max = 200) => String(body[key] || '').trim().slice(0, max);
    const customer = {
      full_name: text('full_name', 80), email: text('email', 120).toLowerCase(), phone: text('phone', 20),
      phone2: text('phone2', 20), country: text('country', 60), state: text('state', 60), lga: text('lga', 60), address: text('address', 300)
    };
    if (!customer.full_name || !customer.state || !customer.lga || !customer.address || !/^\S+@\S+\.\S+$/.test(customer.email) || !/^\+?\d{10,15}$/.test(customer.phone))
      return json({ error: 'Please check your name, email, phone and address.' }, 400);

    const wanted = new Map();
    for (const item of Array.isArray(body.items) ? body.items.slice(0, 50) : []) {
      const qty = Number(item.qty);
      if (/^[0-9a-f-]{36}$/i.test(item.id) && Number.isInteger(qty) && qty > 0 && qty <= 1000) wanted.set(item.id, qty);
    }
    if (!wanted.size) return json({ error: 'Your cart is empty.' }, 400);

    const products = await db(env, `products?id=in.(${[...wanted.keys()].join(',')})&is_available=eq.true&select=id,name,price,images`);
    if (products.length !== wanted.size) return json({ error: 'Some items are no longer available. Remove them from your cart.' }, 409);

    const total = products.reduce((sum, p) => sum + Math.round(p.price * 100) * wanted.get(p.id), 0) / 100;
    const reference = 'MG-' + crypto.randomUUID();
    const [order] = await db(env, 'orders', 'POST', { ...customer, total, reference });
    await db(env, 'order_items', 'POST', products.map(p => ({
      order_id: order.id, product_id: p.id, name: p.name, image: p.images[0], price: p.price, quantity: wanted.get(p.id)
    })));

    const started = await paystack(env, '/transaction/initialize', {
      email: customer.email, amount: Math.round(total * 100), currency: 'NGN', reference,
      callback_url: new URL(request.url).origin + '/payother.html', metadata: { order_code: order.code }
    });
    if (!started.status) return json({ error: 'Could not start the payment. Try again.' }, 502);
    return json({ url: started.data.authorization_url, reference });
  } catch {
    return json({ error: 'Server error. Please try again.' }, 500);
  }
}
