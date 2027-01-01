const $ = id => document.getElementById(id);
const form = $('form'), done = $('done'), pay = $('pay'), msg = $('msg');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const naira = v => '₦' + Number(v).toLocaleString('en-NG');
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
const cart = read('mg_cart', []);
let timer;

function celebrate(order) {
  write('mg_codes', [...new Set([order.code, ...read('mg_codes', [])])]);
  write('mg_pending', null);
  write('mg_cart', []);
  done.innerHTML = `<i class="fa-solid fa-circle-check"></i><h2>Congratulations, payment received!</h2><p>Your order code is <b>${esc(order.code)}</b>.</p><p>Total: ${naira(order.total)}</p><p>Free delivery: 24 to 48 hours.</p><p><a href="/myorder.html?code=${esc(order.code)}">View order and download slip</a></p>`;
  const colors = ['#ff7a00', '#0a55b8', '#1faa53', '#ffd23f', '#dd2a7b'];
  for (let i = 0; i < 60; i++) {
    const bit = document.createElement('span');
    bit.className = 'confetti';
    bit.style.cssText = `left:${Math.random() * 100}vw;background:${colors[i % 5]};animation-delay:${Math.random()}s`;
    bit.onanimationend = () => bit.remove();
    document.body.appendChild(bit);
  }
}

async function wait(reference) {
  clearTimeout(timer);
  try {
    const order = await (await fetch('/api/paystack?reference=' + encodeURIComponent(reference), { cache: 'no-store' })).json();
    if (order.status && order.status !== 'unpaid') return celebrate(order);
  } catch {}
  timer = setTimeout(() => wait(reference), 5000);
}

function waiting(reference, url) {
  form.hidden = true;
  done.hidden = false;
  done.innerHTML = `<div class="spinner"></div><h2>Waiting for your payment</h2><p>Keep this page open. It updates by itself. If you have already paid, do not pay again.</p>${url ? `<p><a href="${esc(url)}">Continue to payment</a></p>` : ''}<p>Need help? <a href="tel:08030501230">08030501230</a></p><button class="order">Start a new order</button>`;
  done.querySelector('button').onclick = () => { write('mg_pending', null); location.href = '/payother.html'; };
  wait(reference);
}

const returned = new URLSearchParams(location.search).get('reference');
const pending = read('mg_pending', null);
if (returned) waiting(returned, pending?.reference === returned ? pending.url : '');
else if (pending) waiting(pending.reference, pending.url);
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
addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

form.onsubmit = async event => {
  event.preventDefault();
  pay.disabled = true;
  msg.textContent = '';
  try {
    const body = { ...Object.fromEntries(new FormData(form)), items: cart.map(({ id, qty }) => ({ id, qty })) };
    const out = await (await fetch('/api/paystack', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
    if (out.url) {
      write('mg_pending', { reference: out.reference, url: out.url });
      location.href = out.url;
      return;
    }
    msg.textContent = out.error;
  } catch {
    msg.textContent = 'No connection. Please try again.';
  }
  pay.disabled = false;
};
