import { supabase } from './supabase.js';
import { requireAdmin } from './auth.js';

const IMGUR_ID = '5acf7eff9c91660';
const PAGE = 12;
const $ = id => document.getElementById(id);
const form = $('form'), list = $('list'), msg = $('msg'), box = $('box');
let images = [], editing = null, page = 0, busy = false, request = 0, timer;

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const naira = value => '₦' + Number(value).toLocaleString('en-NG');
const say = (text, ok) => { msg.textContent = text; msg.className = ok ? 'msg ok' : 'msg'; };

async function compress(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
}

async function upload(file) {
  const res = await fetch('https://api.imgur.com/3/image', {
    method: 'POST',
    headers: { Authorization: 'Client-ID ' + IMGUR_ID },
    body: new URLSearchParams({ image: await compress(file), type: 'base64' })
  });
  const out = await res.json();
  if (!out.success) throw new Error('upload');
  return out.data.link;
}

function drawThumbs() {
  $('thumbs').innerHTML = images.map((url, i) => `<div class="thumb"><img src="${esc(url)}" alt="">
<button type="button" data-cover="${i}" aria-label="Make cover"><i class="fa-solid fa-star"></i></button>
<button type="button" data-remove="${i}" aria-label="Remove"><i class="fa-solid fa-xmark"></i></button></div>`).join('');
}

$('thumbs').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.cover) images.unshift(...images.splice(Number(button.dataset.cover), 1));
  else images.splice(Number(button.dataset.remove), 1);
  drawThumbs();
};

$('files').onchange = async event => {
  const files = [...event.target.files];
  event.target.value = '';
  busy = true;
  $('post').disabled = true;
  let failed = 0;
  for (const [i, file] of files.entries()) {
    say(`Uploading photo ${i + 1} of ${files.length}...`, true);
    try { images.push(await upload(file)); drawThumbs(); } catch { failed++; }
  }
  busy = false;
  $('post').disabled = false;
  say(failed ? `${failed} photo(s) failed to upload. Try them again.` : 'Photos uploaded.', !failed);
};

function reset() {
  form.reset();
  images = [];
  editing = null;
  drawThumbs();
  $('title').textContent = 'Post a product';
  $('post').textContent = 'Post';
  $('cancel').hidden = true;
}
$('cancel').onclick = () => { reset(); say(''); };

form.onsubmit = async event => {
  event.preventDefault();
  if (busy) return;
  if (!images.length) return say('Add at least one photo.');
  const field = form.elements;
  const row = {
    name: field.namedItem('name').value.trim(),
    category: field.namedItem('category').value,
    description: field.namedItem('description').value.trim(),
    options: field.namedItem('options').value.split(',').map(s => s.trim()).filter(Boolean),
    price: Number(field.namedItem('price').value),
    images
  };
  $('post').disabled = true;
  const table = supabase.from('products');
  const { error } = editing ? await table.update(row).eq('id', editing) : await table.insert(row);
  $('post').disabled = false;
  if (error) return say('Not saved. Check your internet and try again.');
  say(editing ? 'Changes saved.' : 'Product posted.', true);
  reset();
  load(true);
};

async function load(fresh) {
  if (fresh) page = 0;
  const current = ++request;
  let query = supabase.from('products').select('*').order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
  const term = $('search').value.trim().replace(/[%_\\]/g, '');
  if (term) query = query.ilike('name', `%${term}%`);
  const { data, error } = await query;
  if (current !== request) return;
  if (fresh) list.innerHTML = '';
  if (error) return say('Could not load products.');
  for (const p of data) {
    const card = document.createElement('article');
    card.className = p.is_available ? 'item' : 'item off';
    card.innerHTML = `<img src="${esc(p.images[0])}" alt="" loading="lazy"><h3>${esc(p.name)}</h3><p>${naira(p.price)}${p.is_available ? '' : ' (Not available)'}</p>
<div class="tools">
<button data-act="view" aria-label="View"><i class="fa-solid fa-eye"></i></button>
<button data-act="edit" aria-label="Edit"><i class="fa-solid fa-pen"></i></button>
<button data-act="lock" aria-label="${p.is_available ? 'Mark not available' : 'Make available'}"><i class="fa-solid fa-${p.is_available ? 'lock-open' : 'key'}"></i></button>
<button data-act="delete" aria-label="Delete"><i class="fa-solid fa-trash"></i></button></div>`;
    card.onclick = event => {
      const button = event.target.closest('button');
      if (button) actions[button.dataset.act](p);
      else if (event.target.tagName === 'IMG') actions.view(p);
    };
    list.appendChild(card);
  }
  if (fresh && !data.length) list.textContent = term ? 'No product matches your search.' : 'No products yet. Post your first one.';
  $('more').hidden = data.length < PAGE;
  page++;
}

function open(html) {
  box.innerHTML = `<button class="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>${html}`;
  box.querySelector('.close').onclick = () => box.close();
  box.showModal();
}

const actions = {
  view: p => open(`<h2>${esc(p.name)}</h2><p><b>${naira(p.price)}</b></p><p>${esc(p.description)}</p><p>${esc(p.options.join(', '))}</p>${p.images.map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join('')}`),
  edit: p => {
    reset();
    editing = p.id;
    images = [...p.images];
    for (const key of ['name', 'category', 'description', 'price']) form.elements.namedItem(key).value = p[key];
    form.elements.namedItem('options').value = p.options.join(', ');
    drawThumbs();
    $('title').textContent = 'Edit product';
    $('post').textContent = 'Save changes';
    $('cancel').hidden = false;
    form.scrollIntoView();
  },
  lock: async p => {
    const { error } = await supabase.from('products').update({ is_available: !p.is_available }).eq('id', p.id);
    if (error) return say('Could not change it. Try again.');
    load(true);
  },
  delete: p => {
    open(`<h2>Delete this product?</h2><p>${esc(p.name)} will be removed completely.</p><button class="primary">Delete</button>`);
    box.querySelector('.primary').onclick = async () => {
      const { error } = await supabase.from('products').delete().eq('id', p.id);
      box.close();
      if (error) return say('Could not delete it. Try again.');
      if (editing === p.id) reset();
      load(true);
    };
  }
};

$('search').oninput = () => { clearTimeout(timer); timer = setTimeout(() => load(true), 350); };
$('more').onclick = () => load(false);
$('logout').onclick = async () => { await supabase.auth.signOut(); location.reload(); };

await requireAdmin();
load(true);
