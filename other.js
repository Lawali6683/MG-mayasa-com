import { supabase } from './supabase.js';
import { requireAdmin } from './auth.js';

const $ = id => document.getElementById(id);
const box = $('box'), list = $('orders'), msg = $('msg');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const naira = v => '₦' + Number(v).toLocaleString('en-NG');
const time = v => v ? new Date(v).toLocaleString('en-NG') : '';
let tab = 'paid', request = 0;

async function load() {
  const current = ++request;
  const counts = await Promise.all(['paid', 'sent', 'received'].map(s => supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', s)));
  let query = supabase.from('orders').select('*,order_items(*)').eq('status', tab)
    .order('paid_at', { ascending: tab === 'paid' }).limit(200);
  if (tab === 'received') query = query.gte('received_at', new Date(Date.now() - 30 * 864e5).toISOString());
  const { data, error } = await query;
  if (current !== request) return;
  if (error || counts.some(c => c.error)) { msg.textContent = 'Could not load orders. Check your internet.'; return; }
  msg.textContent = '';
  ['paid', 'sent', 'received'].forEach((id, i) => $(id).textContent = counts[i].count);
  $('all').textContent = counts.reduce((sum, c) => sum + c.count, 0);
  document.title = `(${counts[0].count}) Orders | Mayasa Communication`;
  list.innerHTML = data.length ? '' : 'No orders here.';
  for (const order of data) {
    const late = order.status === 'paid' && Date.now() - new Date(order.paid_at) > 864e5;
    const card = document.createElement('article');
    card.className = late ? 'order late' : 'order';
    card.innerHTML = `<div><b>${esc(order.full_name)}</b><br>${naira(order.total)}<br><small>${time(order.paid_at)}</small>${late ? '<br><strong><i class="fa-solid fa-triangle-exclamation"></i> Over 24 hours, send it now</strong>' : ''}</div><button><i class="fa-solid fa-eye"></i> View</button>`;
    card.querySelector('button').onclick = () => view(order);
    list.appendChild(card);
  }
}

function view(o) {
  box.innerHTML = `<button class="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
<h2>${esc(o.code)}</h2><p><b>${esc(o.full_name)}</b></p><p>${esc(o.email)}</p>
<p>${esc(o.address)}, ${esc(o.lga)}, ${esc(o.state)}, ${esc(o.country)}</p>
<p>${[o.phone, o.phone2].filter(Boolean).map(n => `<a class="call" href="tel:${esc(n.replace(/[^\d+]/g, ''))}"><i class="fa-solid fa-phone"></i> ${esc(n)}</a>`).join(' ')}</p>
<div class="items">${o.order_items.map(i => `<p><img src="${esc(i.image)}" alt="" loading="lazy">${i.quantity} x ${esc(i.name)} (${naira(i.price)})</p>`).join('')}</div>
<p><b>Paid: ${naira(o.total)}</b></p><p>Paid on ${time(o.paid_at)}</p>${o.sent_at ? `<p>Sent on ${time(o.sent_at)}</p>` : ''}${o.received_at ? `<p>Received on ${time(o.received_at)}</p>` : ''}
${o.status === 'paid' ? '<button class="primary">Completely checked, send</button>' : ''}`;
  box.querySelector('.close').onclick = () => box.close();
  const send = box.querySelector('.primary');
  if (send) send.onclick = async () => {
    if (!send.dataset.sure) { send.dataset.sure = '1'; send.textContent = 'Tap again to confirm'; return; }
    send.disabled = true;
    const { error } = await supabase.from('orders').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', o.id).eq('status', 'paid');
    box.close();
    await load();
    if (error) msg.textContent = 'Not saved. Try again.';
  };
  box.showModal();
}

$('tabs').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  tab = button.dataset.tab;
  $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === button));
  load();
};
$('logout').onclick = async () => { await supabase.auth.signOut(); location.reload(); };

await requireAdmin();
load();
setInterval(() => { if (!document.hidden && !box.open) load(); }, 60000);
