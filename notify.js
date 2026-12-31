const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const TEXT = { paid: 'Payment received. We are preparing your order.', sent: 'Your order is on the way.', received: 'Order received. Thank you!' };
const bell = document.getElementById('bell');
const badge = bell.querySelector('b');
const panel = document.createElement('dialog');
document.body.appendChild(panel);
let orders = [];

async function check() {
  const results = await Promise.all(read('mg_codes', []).slice(0, 5).map(code =>
    fetch('/api/myorder?code=' + encodeURIComponent(code)).then(r => r.json()).catch(() => ({}))));
  orders = results.map(r => r.order).filter(Boolean);
  const seen = read('mg_seen', {});
  const fresh = orders.filter(o => seen[o.code] !== o.status).length;
  badge.textContent = fresh;
  badge.hidden = !fresh;
}

bell.onclick = () => {
  panel.innerHTML = `<h2>Notifications</h2>${orders.map(o => `<p style="margin-top:12px"><a href="/myorder.html?code=${encodeURIComponent(o.code)}">${o.code}</a><br>${TEXT[o.status]}</p>`).join('') || '<p>No notifications yet.</p>'}<button class="order">Close</button>`;
  panel.querySelector('button').onclick = () => panel.close();
  panel.showModal();
  try { localStorage.setItem('mg_seen', JSON.stringify(Object.fromEntries(orders.map(o => [o.code, o.status])))); } catch {}
  badge.hidden = true;
};

check();
