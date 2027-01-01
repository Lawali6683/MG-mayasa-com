import { supabase } from './supabase.js';

const PAGE = 12;
const $ = id => document.getElementById(id);
const list = $('list'), box = $('box');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const thumb = (url, size) => String(url).replace(/(i\.imgur\.com\/\w{7})(\.\w+)$/, `$1${size}$2`);
const naira = v => '₦' + Number(v).toLocaleString('en-NG');
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

let cart = read('mg_cart', []), likes = read('mg_likes', {}), category = '', page = 0, request = 0, timer;

const CATS = [['', 'border-all', 'All'], ['Electrical Materials', 'lightbulb', 'Electrical'], ['Computers & Accessories', 'desktop', 'Computers'], ['Chargers & USB', 'plug', 'Chargers'], ['Networking Devices', 'network-wired', 'Networking'], ['Power Solutions', 'bolt', 'Power']];
$('cats').innerHTML = CATS.map(([value, icon, label]) => `<button data-cat="${esc(value)}" class="${value ? '' : 'on'}"><i class="fa-solid fa-${icon}"></i>${label}</button>`).join('');

let ads = [];
function placeAds() {
  const cards = [...list.querySelectorAll('.item:not(.sk)')];
  if (!cards.length) list.querySelectorAll('.ad').forEach(a => a.remove());
  else list.replaceChildren();
  const items = ads.length ? ads : [{ image: 'https://i.imgur.com/5kIjd6K.png', link: '#shop' }];
  let shown = 0;
  const advert = () => {
    const ad = items[shown % items.length];
    const a = document.createElement('a');
    a.className = 'ad';
    a.href = ad.link || '#shop';
    if (/^http/i.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener'; }
    a.innerHTML = `<img src="${esc(thumb(ad.image, 'h'))}" alt="Advert" loading="lazy">`;
    if (ad.id) a.onclick = () => supabase.rpc('ad_click', { p_id: ad.id }).then(() => {});
    list.appendChild(a);
    shown++;
  };
  const blocks = [['grid', 4], ['big', 1], ['swipe', 5]];
  for (let i = 0, turn = 0; i < cards.length; turn++) {
    const [type, size] = blocks[turn % blocks.length];
    const group = cards.slice(i, i + size);
    i += group.length;
    group.forEach(card => card.classList.toggle('big', type === 'big'));
    if (type === 'swipe') {
      const strip = document.createElement('div');
      strip.className = 'swipe';
      strip.append(...group);
      list.appendChild(strip);
      advert();
      if (turn === 2 && cards.length >= 10 && window.mgPromo) list.appendChild(window.mgPromo());
    } else list.append(...group);
  }
  if (!shown) advert();
}

async function load(fresh) {
  if (fresh) page = 0;
  const current = ++request;
  if (fresh) list.innerHTML = '<article class="item sk"></article>'.repeat(4);
  let query = supabase.from('products').select('id,name,price,images,description,options,category,created_at').eq('is_available', true)
    .order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
  const term = $('search').value.trim().replace(/[%_\\]/g, '');
  if (term) query = query.ilike('name', `%${term}%`);
  if (category) query = query.eq('category', category);
  const { data, error } = await query;
  if (current !== request) return;
  if (fresh) list.innerHTML = '';
  if (error) { list.textContent = 'Could not load products: ' + error.message; return; }
  if (!term && !category) data.sort((a, b) => (likes[b.category] || 0) - (likes[a.category] || 0));
  data.forEach((p, i) => {
    const card = document.createElement('article');
    card.className = `item c${(page * PAGE + i) % 4}`;
    card.style.setProperty('--i', i);
    const fresh14 = Date.now() - new Date(p.created_at) < 12096e5;
    card.innerHTML = `<div class="pic"><img class="shot" src="${esc(thumb(p.images[0], 'l'))}" alt="${esc(p.name)}" loading="lazy"><img class="brand" src="https://i.imgur.com/SdGhnOm.png" alt="">${fresh14 ? '<span class="tag">New</span>' : ''}<span class="ship"><i class="fa-solid fa-truck-fast"></i> Free delivery</span></div>
<h3>${esc(p.name)}</h3><p class="price">${naira(p.price)}</p><div class="chips">${p.options.slice(0, 3).map(o => `<span>${esc(o)}</span>`).join('')}</div><button class="add"><i class="fa-solid fa-cart-plus"></i> Add to cart</button>`;
    card.querySelector('.shot').onclick = () => view(p);
    card.querySelector('.add').onclick = () => add(p);
    list.appendChild(card);
  });
  if (fresh && !data.length) list.textContent = term || category ? 'No product found here.' : 'No products yet. Please check back soon.';
  placeAds();
  $('more').hidden = data.length < PAGE;
  page++;
}

function open(html) {
  box.innerHTML = `<button class="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>${html}`;
  box.querySelector('.close').onclick = () => box.close();
  if (!box.open) box.showModal();
}

function view(p) {
  likes[p.category] = (likes[p.category] || 0) + 1;
  write('mg_likes', likes);
  open(`<h2>${esc(p.name)}</h2><p class="price">${naira(p.price)}</p><p>${esc(p.description)}</p><p>${esc(p.options.join(', '))}</p>${p.images.map(u => `<img src="${esc(thumb(u, 'h'))}" alt="" loading="lazy">`).join('')}<button class="order">Add to cart</button>`);
  box.querySelector('.order').onclick = () => { add(p); box.close(); };
}

function add(p) {
  const found = cart.find(item => item.id === p.id);
  if (found) found.qty++;
  else cart.push({ id: p.id, name: p.name, price: Number(p.price), image: p.images[0], qty: 1 });
  update();
  const button = $('cartbtn');
  button.classList.remove('bump');
  void button.offsetWidth;
  button.classList.add('bump');
}

const total = () => cart.reduce((sum, item) => sum + item.price * item.qty, 0);
const count = () => cart.reduce((sum, item) => sum + item.qty, 0);

function update() {
  write('mg_cart', cart);
  $('count').textContent = count();
  $('bar').hidden = !cart.length;
  $('bar').textContent = `View cart (${count()}): ${naira(total())}`;
}

function showCart() {
  if (!cart.length) return open('<h2>Your cart is empty</h2><p>Add a product to see it here.</p>');
  open(`<h2>My cart</h2>${cart.map((item, i) => `<div class="row"><img src="${esc(thumb(item.image, 'm'))}" alt=""><span>${esc(item.name)}<br><b>${naira(item.price)}</b></span>
<button data-i="${i}" data-step="-1" aria-label="Less">−</button>${item.qty}<button data-i="${i}" data-step="1" aria-label="More">+</button><button data-i="${i}" data-step="0" aria-label="Remove"><i class="fa-solid fa-trash"></i></button></div>`).join('')}
<h3 class="row">Total: ${naira(total())}</h3><button class="order">Order now</button>`);
  box.querySelectorAll('[data-i]').forEach(button => button.onclick = () => {
    const i = Number(button.dataset.i), step = Number(button.dataset.step);
    cart[i].qty = step ? cart[i].qty + step : 0;
    cart = cart.filter(item => item.qty > 0);
    update();
    showCart();
  });
  box.querySelector('.order').onclick = () => { location.href = '/payother.html'; };
}

function visit() {
  let id = read('mg_visitor', null);
  if (!id && crypto.randomUUID) { id = crypto.randomUUID(); write('mg_visitor', id); }
  if (id) supabase.rpc('record_visit', { p_visitor: id }).then(() => {});
}

$('cats').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  category = button.dataset.cat;
  $('shop').textContent = category || 'Our products';
  $('cats').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === button));
  load(true);
};
$('search').oninput = () => { clearTimeout(timer); timer = setTimeout(() => { load(true); $('shop').scrollIntoView(); }, 450); };
$('more').onclick = () => load(false);
$('cartbtn').onclick = showCart;
$('bar').onclick = showCart;
$('up').onclick = () => scrollBy(0, -innerHeight * 0.8);
$('down').onclick = () => scrollBy(0, innerHeight * 0.8);

update();
load(true);
visit();
supabase.from('ads').select('id,image,link').order('created_at', { ascending: false }).then(({ data }) => {
  if (!data?.length) return;
  ads = data;
  if (list.querySelector('.ad')) placeAds();
});
