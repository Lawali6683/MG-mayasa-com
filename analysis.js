import { supabase } from './supabase.js';
import { requireAdmin } from './auth.js';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const naira = v => '₦' + Number(v).toLocaleString('en-NG');

function chart(id, days, key, format) {
  const max = Math.max(1, ...days.map(d => Number(d[key])));
  $(id).replaceChildren(...days.map(d => {
    const bar = document.createElement('button');
    const text = `${d.day}: ${format(d[key])}`;
    bar.style.height = (d[key] / max) * 100 + '%';
    bar.title = text;
    bar.setAttribute('aria-label', text);
    bar.onclick = () => { $('pick').textContent = text; };
    return bar;
  }));
}

async function load() {
  const { data: s, error } = await supabase.rpc('admin_stats');
  if (error) { $('msg').textContent = 'Could not load. Run analysis.sql in Supabase and check your internet.'; return; }
  $('msg').textContent = '';
  $('cards').innerHTML = [
    ['Visitors, all time', s.visitors_total], ['Visitors today', s.visitors_today], ['Visitors yesterday', s.visitors_yesterday], ['People who bought', s.buyers],
    ['Sales today', naira(s.sales_today)], ['Sales yesterday', naira(s.sales_yesterday)], ['Sales this month', naira(s.sales_month)], ['Sales this year', naira(s.sales_year)],
    ['Total sales', naira(s.sales_total)], ['Items sold', s.items_sold]
  ].map(([label, value]) => `<div>${label}<b>${value}</b></div>`).join('');
  const week = from => s.days.slice(from, from + 7).reduce((sum, d) => sum + Number(d.sales), 0);
  const now = week(23), before = week(16);
  const [icon, color, text] = now > before ? ['arrow-trend-up', '#16803a', 'Sales are going up'] : now < before ? ['arrow-trend-down', '#c62828', 'Sales are going down'] : ['minus', '#063478', 'Sales are steady'];
  $('trend').innerHTML = `<b style="color:${color}"><i class="fa-solid fa-${icon}"></i> ${text}</b><br>Last 7 days: ${naira(now)}. The 7 days before: ${naira(before)}.`;
  chart('sales', s.days, 'sales', naira);
  chart('visitors', s.days, 'visitors', v => v + ' visitors');
  $('top').innerHTML = s.top.length ? s.top.map(t => `<p>${esc(t.name)}: <b>${t.sold}</b> sold</p>`).join('') : 'No sales yet.';
}

$('logout').onclick = async () => { await supabase.auth.signOut(); location.reload(); };
await requireAdmin();
load();
