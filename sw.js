const CORE = 'mayasa-core-v2';
const IMAGES = 'mayasa-img-v2';
const MAX_IMAGES = 40;
const LOGO = 'https://i.imgur.com/SdGhnOm.png';
const STATIC = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CORE && k !== IMAGES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trim(cache) {
  const keys = (await cache.keys()).filter(k => k.url !== LOGO);
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_IMAGES)).map(k => cache.delete(k)));
}

async function cached(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  let response;
  try {
    response = await fetch(request.url, { mode: 'cors', credentials: 'omit' });
  } catch {
    return fetch(request);
  }
  if (response.ok) {
    try {
      await cache.put(request.url, response.clone());
      if (name === IMAGES) await trim(cache);
    } catch {}
  }
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const { hostname } = new URL(request.url);
  if (hostname === 'i.imgur.com') event.respondWith(cached(request, IMAGES));
  else if (STATIC.includes(hostname)) event.respondWith(cached(request, CORE));
});
