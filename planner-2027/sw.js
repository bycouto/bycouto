// Guarda o app e todas as páginas para uso sem internet. Mude V ao atualizar.
const V = 'planner-2027-v12';
importScripts('stickers/lista.js');
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V), p = await (await fetch('planner.json', { cache: 'no-cache' })).json();
  await c.addAll(['./', 'app.css', 'store.js', 'conta.js', 'privacidade.html', 'stickers/lista.js', 'stickers-arte.js', 'stickers.js', 'fonts/architects-daughter.woff2', 'fonts/kalam.woff2', 'fonts/indie-flower.woff2', 'fonts/shadows-into-light-two.woff2', 'fonts/patrick-hand.woff2', 'fonts/coming-soon.woff2', 'fonts/caveat.woff2', 'fonts/yellowtail.woff2', 'fonts/caprasimo.woff2', 'fonts/dm-serif-display.woff2', 'fonts/poiret-one.woff2', 'fonts/montserrat.woff2', 'fflate.js', 'app.js', 'planner.json', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', ...STICKER_FILES.map(s => `stickers/${s[2]}.webp`), ...p.pages.flatMap(x => [x.img, x.thumb])].map(u => new Request(u, { cache: 'no-cache' })));   // confere com o site: nunca mistura arquivo velho na versão nova
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('planner-2027-') && k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
