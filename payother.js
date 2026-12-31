const $ = id => document.getElementById(id);
const form = $('form'), done = $('done'), pay = $('pay'), msg = $('msg');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const naira = v => '₦' + Number(v).toLocaleString('en-NG');
let cart = [];
try { cart = JSON.parse(localStorage.getItem('mg_cart')) || []; } catch {}

async function check(reference) {
  form.hidden = true;
  done.hidden = false;
  done.innerHTML = '<h2>Checking your payment...</h2>';
  for (let i = 0; i < 6; i++) {
    try {
      const order = await (await fetch('/api/paystack?reference=' + encodeURIComponent(reference))).json();
      if (order.status && order.status !== 'unpaid') {
        try { localStorage.removeItem('mg_cart'); } catch {}
        try {
          const saved = JSON.parse(localStorage.getItem('mg_codes')) || [];
          localStorage.setItem('mg_codes', JSON.stringify([...new Set([order.code, ...saved])]));
        } catch {}
        done.innerHTML = `<i class="fa-solid fa-circle-check"></i><h2>Congratulations, payment received!</h2><p>Your order code is <b>${esc(order.code)}</b>. Please keep it.</p><p>Total: ${naira(order.total)}</p><p><a href="/myorder.html?code=${esc(order.code)}">View order and download slip</a></p>`;
        return;
      }
    } catch {}
    await new Promise(r => setTimeout(r, 4000));
  }
  done.innerHTML = '<h2>Payment not confirmed yet</h2><p>If you have paid, do not pay again. Call 08030501230.</p><button class="order">Check again</button>';
  done.querySelector('button').onclick = () => check(reference);
}

const reference = new URLSearchParams(location.search).get('reference');
if (reference) check(reference);
else {
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  $('items').innerHTML = cart.length
    ? cart.map(i => `<p><span>${i.qty} x ${esc(i.name)}</span><b>${naira(i.price * i.qty)}</b></p>`).join('') + `<p><b>Total</b><b>${naira(total)}</b></p>`
    : '<p>Your cart is empty.</p>';
  pay.disabled = !cart.length;
  if (cart.length) pay.textContent = 'Pay ' + naira(total);
  fetch('/api/paystack').then(r => r.json()).then(({ country }) => {
    const input = form.elements.namedItem('country');
    if (country && !input.value) input.value = new Intl.DisplayNames(['en'], { type: 'region' }).of(country);
  }).catch(() => {});
}

form.onsubmit = async event => {
  event.preventDefault();
  pay.disabled = true;
  msg.textContent = '';
  try {
    const body = { ...Object.fromEntries(new FormData(form)), items: cart.map(({ id, qty }) => ({ id, qty })) };
    const out = await (await fetch('/api/paystack', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
    if (out.url) { location.href = out.url; return; }
    msg.textContent = out.error;
  } catch {
    msg.textContent = 'No connection. Please try again.';
  }
  pay.disabled = false;
};
