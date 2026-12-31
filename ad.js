import { supabase } from './supabase.js';
import { requireAdmin } from './auth.js';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const say = (text, ok) => { $('msg').textContent = text; $('msg').className = ok ? 'msg ok' : 'msg'; };

$('file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  $('post').disabled = true;
  say('Uploading picture...', true);
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const res = await fetch('https://api.imgur.com/3/image', {
      method: 'POST',
      headers: { Authorization: 'Client-ID 5acf7eff9c91660' },
      body: new URLSearchParams({ image: canvas.toDataURL('image/jpeg', 0.82).split(',')[1], type: 'base64' })
    });
    const out = await res.json();
    if (!out.success) throw new Error('upload');
    $('image').value = out.data.link;
    say('Picture ready. Now press Post advert.', true);
  } catch {
    say('Upload failed. Try again.');
  }
  $('post').disabled = false;
};

async function load() {
  const { data, error } = await supabase.from('ads').select('*').order('created_at', { ascending: false });
  if (error) return say('Could not load adverts. Run database.sql again.');
  $('list').innerHTML = data.length ? '' : 'No adverts yet.';
  for (const ad of data) {
    const card = document.createElement('article');
    card.className = 'item';
    card.innerHTML = `<img src="${esc(ad.image)}" alt="Advert" loading="lazy"><p><i class="fa-solid fa-hand-pointer"></i> ${ad.clicks} taps</p><h3>${esc(ad.link || 'No link')}</h3><div class="tools"><button aria-label="Delete"><i class="fa-solid fa-trash"></i></button></div>`;
    const button = card.querySelector('button');
    button.onclick = async () => {
      if (!button.dataset.sure) { button.dataset.sure = '1'; button.textContent = '?'; say('Tap ? again to delete.'); return; }
      const { error } = await supabase.from('ads').delete().eq('id', ad.id);
      say(error ? 'Could not delete.' : 'Advert deleted.', !error);
      load();
    };
    $('list').appendChild(card);
  }
}

$('form').onsubmit = async event => {
  event.preventDefault();
  $('post').disabled = true;
  const { error } = await supabase.from('ads').insert({ image: $('image').value.trim(), link: $('link').value.trim() || null });
  $('post').disabled = false;
  if (error) return say('Not saved. Both links must start with https://');
  event.target.reset();
  say('Advert posted.', true);
  load();
};
$('logout').onclick = async () => { await supabase.auth.signOut(); location.reload(); };

await requireAdmin();
load();
