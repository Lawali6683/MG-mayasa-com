const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const naira = v => '₦' + Number(v).toLocaleString('en-NG');
let pin = '';

async function send(action, extra = {}) {
  $('msg').textContent = 'Please wait...';
  try {
    const res = await fetch('/api/founder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin, action, ...extra }) });
    const out = await res.json();
    if (out.error) { $('msg').textContent = out.error; return; }
    $('msg').textContent = '';
    $('login').hidden = true;
    $('panel').hidden = false;
    const s = out.sub;
    $('info').innerHTML = `Status: <b>${s.unlimited ? 'Unlocked forever' : s.enforce ? 'Billing on' : 'Billing off'}</b><br>Paid until: ${s.paid_until || 'not paid'}<br>Received this month: ${naira(out.month)}<br>This year: ${naira(out.year)}<br>Recent visitors: ${out.visitors}`;
    $('fee').value = s.monthly_fee;
    $('enforce').textContent = s.enforce ? 'Turn billing off' : 'Turn billing on (test now)';
    $('enforce').hidden = s.unlimited;
    $('orders').innerHTML = '<label>Recent orders</label>' + out.orders.map(o => `<p>${esc(o.code)} | ${esc(o.full_name)} | ${naira(o.total)} | ${o.status}${out.test && o.status === 'unpaid' ? ` <button data-code="${esc(o.code)}">Mark paid (test)</button>` : ''}</p>`).join('');
  } catch {
    $('msg').textContent = 'No connection.';
  }
}

$('login').onsubmit = event => { event.preventDefault(); pin = $('pin').value; send(); };
$('panel').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.code) return send('activate', { code: button.dataset.code });
  const action = button.dataset.act;
  if (['pay', 'unlimited'].includes(action) && !confirm('Are you sure?')) return;
  send(action, { fee: $('fee').value, months: Number($('months').value) });
};
